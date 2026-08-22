"""Reverse-geocoding service for `POST /locations/reverse-geocode`.

Integrates real reverse geocoding via Google Maps Geocoding API when
`geocoding_api_key` or `geocoding_provider` is configured. Gracefully falls back
to `NullGeocoder` if provider configuration or credentials are absent or if HTTP
failures / rate limits occur.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import Decimal
import logging
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)


@dataclass
class GeocodeResult:
    address: str | None
    ward: str | None
    district: str | None
    city: str | None = None
    state: str | None = None


class Geocoder(ABC):
    @abstractmethod
    async def reverse_geocode(self, *, latitude: Decimal, longitude: Decimal) -> GeocodeResult:
        ...


class NullGeocoder(Geocoder):
    async def reverse_geocode(self, *, latitude: Decimal, longitude: Decimal) -> GeocodeResult:
        return GeocodeResult(address=None, ward=None, district=None, city=None, state=None)


class GoogleMapsGeocoder(Geocoder):
    """Google Maps Reverse Geocoding implementation."""

    def __init__(
        self,
        api_key: str,
        api_url: str = "https://maps.googleapis.com/maps/api/geocode/json",
        timeout_seconds: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        self.api_key = api_key
        self.api_url = api_url
        self.timeout_seconds = timeout_seconds
        self._client = client

    def _parse_google_response(self, data: dict[str, Any]) -> GeocodeResult:
        results = data.get("results", [])
        if not results or not isinstance(results, list):
            return GeocodeResult(address=None, ward=None, district=None, city=None, state=None)

        first_result = results[0]
        if not isinstance(first_result, dict):
            return GeocodeResult(address=None, ward=None, district=None, city=None, state=None)

        address = first_result.get("formatted_address")

        ward = None
        district = None
        city = None
        state = None

        address_components = first_result.get("address_components", [])
        if isinstance(address_components, list):
            for component in address_components:
                if not isinstance(component, dict):
                    continue
                types = component.get("types", [])
                long_name = component.get("long_name")

                if not long_name or not isinstance(types, list):
                    continue

                # Ward / Locality extraction (sublocality_level_1, sublocality, neighborhood, or administrative_area_level_3)
                if not ward and any(t in types for t in ("sublocality_level_1", "sublocality", "neighborhood", "administrative_area_level_3")):
                    ward = str(long_name)

                # District extraction (administrative_area_level_2)
                if not district and "administrative_area_level_2" in types:
                    district = str(long_name)

                # City extraction (locality, postal_town)
                if not city and any(t in types for t in ("locality", "postal_town")):
                    city = str(long_name)

                # State extraction (administrative_area_level_1)
                if not state and "administrative_area_level_1" in types:
                    state = str(long_name)

            # Secondary fallback for ward if not matched above
            if not ward:
                for component in address_components:
                    if isinstance(component, dict) and "sublocality_level_2" in component.get("types", []):
                        val = component.get("long_name")
                        if val:
                            ward = str(val)
                            break

            # Fallbacks for city/district alignment
            if not city and district:
                city = district

        return GeocodeResult(
            address=str(address) if address else None,
            ward=ward,
            district=district,
            city=city,
            state=state,
        )

    async def reverse_geocode(self, *, latitude: Decimal, longitude: Decimal) -> GeocodeResult:
        # Validate latitude/longitude coordinate range bounds
        try:
            lat_f = float(latitude)
            lng_f = float(longitude)
        except (ValueError, TypeError):
            return GeocodeResult(address=None, ward=None, district=None)

        if not (-90.0 <= lat_f <= 90.0) or not (-180.0 <= lng_f <= 180.0):
            return GeocodeResult(address=None, ward=None, district=None)

        if not self.api_key:
            return GeocodeResult(address=None, ward=None, district=None)

        params = {
            "latlng": f"{latitude},{longitude}",
            "key": self.api_key,
        }

        try:
            if self._client is not None:
                response = await self._client.get(self.api_url, params=params, timeout=self.timeout_seconds)
            else:
                async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                    response = await client.get(self.api_url, params=params)

            if response.status_code == 429:
                logger.warning("Geocoding API rate limited (HTTP 429)")
                return GeocodeResult(address=None, ward=None, district=None)

            if response.status_code != 200:
                logger.warning(f"Geocoding API returned status code {response.status_code}")
                return GeocodeResult(address=None, ward=None, district=None)

            try:
                data = response.json()
            except Exception:
                logger.warning("Geocoding API returned malformed JSON response")
                return GeocodeResult(address=None, ward=None, district=None)

            if not isinstance(data, dict):
                return GeocodeResult(address=None, ward=None, district=None)

            status = data.get("status")

            if status in ("OVER_QUERY_LIMIT", "REQUEST_DENIED"):
                logger.warning(f"Geocoding API status error: {status}")
                return GeocodeResult(address=None, ward=None, district=None)

            if status != "OK" and status != "ZERO_RESULTS":
                logger.warning(f"Geocoding API unexpected status: {status}")
                return GeocodeResult(address=None, ward=None, district=None)

            return self._parse_google_response(data)

        except (httpx.TimeoutException, httpx.RequestError) as e:
            logger.warning(f"Geocoding API request failed: {type(e).__name__}")
            return GeocodeResult(address=None, ward=None, district=None)
        except Exception as e:
            logger.warning(f"Unexpected error in reverse geocoding: {type(e).__name__}")
            return GeocodeResult(address=None, ward=None, district=None)


class NominatimGeocoder(Geocoder):
    """OpenStreetMap Nominatim Reverse Geocoding implementation ($0 / 100% Free)."""

    def __init__(
        self,
        api_url: str = "https://nominatim.openstreetmap.org/reverse",
        user_agent: str = "CivicSaathi/1.0 (civicsaathi@civicsaathi.gov.in)",
        timeout_seconds: float = 5.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        self.api_url = api_url
        self.user_agent = user_agent
        self.timeout_seconds = timeout_seconds
        self._client = client

    def _parse_nominatim_response(self, data: dict[str, Any]) -> GeocodeResult:
        if not isinstance(data, dict):
            return GeocodeResult(address=None, ward=None, district=None, city=None, state=None)

        address_str = data.get("display_name")
        address_dict = data.get("address", {})

        ward = None
        district = None
        city = None
        state = None

        if isinstance(address_dict, dict):
            ward = (
                address_dict.get("suburb")
                or address_dict.get("quarter")
                or address_dict.get("neighbourhood")
                or address_dict.get("sublocality")
            )
            district = (
                address_dict.get("state_district")
                or address_dict.get("county")
                or address_dict.get("city_district")
            )
            city = (
                address_dict.get("city")
                or address_dict.get("town")
                or address_dict.get("municipality")
                or address_dict.get("village")
                or district
            )
            state = address_dict.get("state")
            if not district and city:
                district = city

        return GeocodeResult(
            address=str(address_str) if address_str else None,
            ward=str(ward) if ward else None,
            district=str(district) if district else None,
            city=str(city) if city else None,
            state=str(state) if state else None,
        )

    async def reverse_geocode(self, *, latitude: Decimal, longitude: Decimal) -> GeocodeResult:
        try:
            lat_f = float(latitude)
            lng_f = float(longitude)
        except (ValueError, TypeError):
            return GeocodeResult(address=None, ward=None, district=None)

        if not (-90.0 <= lat_f <= 90.0) or not (-180.0 <= lng_f <= 180.0):
            return GeocodeResult(address=None, ward=None, district=None)

        params = {
            "lat": str(latitude),
            "lon": str(longitude),
            "format": "jsonv2",
        }
        headers = {
            "User-Agent": self.user_agent,
        }

        try:
            if self._client is not None:
                response = await self._client.get(self.api_url, params=params, headers=headers, timeout=self.timeout_seconds)
            else:
                async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                    response = await client.get(self.api_url, params=params, headers=headers)

            if response.status_code != 200:
                logger.warning(f"Nominatim Geocoding API returned status code {response.status_code}")
                return GeocodeResult(address=None, ward=None, district=None)

            data = response.json()
            return self._parse_nominatim_response(data)

        except Exception as e:
            logger.warning(f"Unexpected error in Nominatim reverse geocoding: {type(e).__name__}")
            return GeocodeResult(address=None, ward=None, district=None)


def get_geocoder() -> Geocoder:
    provider = settings.geocoding_provider.lower()
    if provider == "nominatim":
        return NominatimGeocoder(
            api_url=settings.geocoding_api_url if "nominatim" in settings.geocoding_api_url else "https://nominatim.openstreetmap.org/reverse",
            timeout_seconds=settings.geocoding_timeout_seconds,
        )
    if provider == "google" or (provider == "null" and bool(settings.geocoding_api_key)):
        return GoogleMapsGeocoder(
            api_key=settings.geocoding_api_key,
            api_url=settings.geocoding_api_url if "googleapis" in settings.geocoding_api_url else "https://maps.googleapis.com/maps/api/geocode/json",
            timeout_seconds=settings.geocoding_timeout_seconds,
        )
    return NullGeocoder()
