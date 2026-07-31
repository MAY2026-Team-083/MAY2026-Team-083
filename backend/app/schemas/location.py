from decimal import Decimal

from app.core.schemas import CamelModel


class LocationInput(CamelModel):
    latitude: Decimal
    longitude: Decimal
    address: str | None = None
    ward: str | None = None
    district: str | None = None
    is_gps_captured: bool
    # `landmark` appears in the API doc's example but has no backing column in
    # the live `complaint_locations` table (verified by introspection) —
    # dropped rather than silently discarded on write. See
    # misc/gaps/assumption_tobe_takecared.md.


class LocationResponse(CamelModel):
    location_id: int
    complaint_id: int
    latitude: Decimal | None
    longitude: Decimal | None
    address: str | None
    ward: str | None
    district: str | None
    is_gps_captured: bool


class ReverseGeocodeRequest(CamelModel):
    latitude: Decimal
    longitude: Decimal


class ReverseGeocodeResponseData(CamelModel):
    address: str | None
    ward: str | None
    district: str | None


class ValidateLocationRequest(CamelModel):
    ward: str
    district: str


class ValidateLocationResponseData(CamelModel):
    valid: bool
    reason: str | None = None
