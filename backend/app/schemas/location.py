from decimal import Decimal
from pydantic import Field

from app.core.schemas import CamelModel


class LocationInput(CamelModel):
    latitude: Decimal = Field(ge=-90, le=90)
    longitude: Decimal = Field(ge=-180, le=180)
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
    latitude: Decimal = Field(ge=-90, le=90)
    longitude: Decimal = Field(ge=-180, le=180)


class ReverseGeocodeResponseData(CamelModel):
    address: str | None
    ward: str | None
    district: str | None


class ValidateLocationRequest(CamelModel):
    ward: str | None = None
    district: str | None = None


class ValidateLocationResponseData(CamelModel):
    valid: bool
    reason: str | None = None


class WardResponse(CamelModel):
    ward_id: int
    ward_name: str
    ward_code: str
    district: str
    is_active: bool
    display_order: int
