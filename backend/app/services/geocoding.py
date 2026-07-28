"""Reverse-geocoding interface for `POST /locations/reverse-geocode`. No
Google Maps API key is available to this build, so `NullGeocoder` is the
active implementation — it returns the documented response shape with empty
fields rather than omitting the endpoint. Swapping in a real Google
Maps-backed implementation later means implementing `Geocoder`, not touching
`locations.py`. See misc/gaps/assumption_tobe_takecared.md.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import Decimal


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


def get_geocoder() -> Geocoder:
    return NullGeocoder()
