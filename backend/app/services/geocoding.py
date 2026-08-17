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


class Geocoder(ABC):
    @abstractmethod
    async def reverse_geocode(self, *, latitude: Decimal, longitude: Decimal) -> GeocodeResult:
        ...


class NullGeocoder(Geocoder):
    async def reverse_geocode(self, *, latitude: Decimal, longitude: Decimal) -> GeocodeResult:
        return GeocodeResult(address=None, ward=None, district=None)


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
            return GeocodeResult(address=None, ward=None, district=None)

        first_result = results[0]
        if not isinstance(first_result, dict):
            return GeocodeResult(address=None, ward=None, district=None)

        address = first_result.get("formatted_address")

        ward = None
        district = None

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

                # District extraction (administrative_area_level_2 or locality)
                if not district and any(t in types for t in ("administrative_area_level_2", "locality")):
                    district = str(long_name)

            # Secondary fallback for ward if not matched above
            if not ward:
                for component in address_components:
                    if isinstance(component, dict) and "sublocality_level_2" in component.get("types", []):
                        val = component.get("long_name")
                        if val:
                            ward = str(val)
                            break

        return GeocodeResult(address=str(address) if address else None, ward=ward, district=district)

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


def get_geocoder() -> Geocoder:
    if settings.geocoding_provider == "google" or bool(settings.geocoding_api_key):
        return GoogleMapsGeocoder(
            api_key=settings.geocoding_api_key,
            api_url=settings.geocoding_api_url,
            timeout_seconds=settings.geocoding_timeout_seconds,
        )
    return NullGeocoder()
