from decimal import Decimal
from pydantic import field_validator

from app.core.schemas import CamelModel


class LocationInput(CamelModel):
    latitude: Decimal
    longitude: Decimal
    address: str | None = None
    ward: str | None = None
    district: str | None = None
    city: str | None = None
    state: str | None = None
    is_gps_captured: bool

    @field_validator("latitude")
    @classmethod
    def validate_latitude(cls, v: Decimal) -> Decimal:
        if not (-90 <= float(v) <= 90):
            raise ValueError("Latitude must be between -90 and 90 degrees.")
        return v

    @field_validator("longitude")
    @classmethod
    def validate_longitude(cls, v: Decimal) -> Decimal:
        if not (-180 <= float(v) <= 180):
            raise ValueError("Longitude must be between -180 and 180 degrees.")
        return v


class LocationResponse(CamelModel):
    location_id: int
    complaint_id: int
    latitude: Decimal | None
    longitude: Decimal | None
    address: str | None
    ward: str | None
    district: str | None
    city: str | None = None
    state: str | None = None
    is_gps_captured: bool


class ReverseGeocodeRequest(CamelModel):
    latitude: Decimal
    longitude: Decimal

    @field_validator("latitude")
    @classmethod
    def validate_latitude(cls, v: Decimal) -> Decimal:
        if not (-90 <= float(v) <= 90):
            raise ValueError("Latitude must be between -90 and 90 degrees.")
        return v

    @field_validator("longitude")
    @classmethod
    def validate_longitude(cls, v: Decimal) -> Decimal:
        if not (-180 <= float(v) <= 180):
            raise ValueError("Longitude must be between -180 and 180 degrees.")
        return v


class ReverseGeocodeResponseData(CamelModel):
    address: str | None
    ward: str | None
    district: str | None
    city: str | None = None
    state: str | None = None


class ValidateLocationRequest(CamelModel):
    ward: str
    district: str


class ValidateLocationResponseData(CamelModel):
    valid: bool
    reason: str | None = None


class WeatherResponse(CamelModel):
    temperature: float
    unit: str = "°C"
    condition: str
    icon: str = "🌤️"
    weather_code: int
    observed_at: str | None = None
    source: str = "open-meteo"


class DashboardLocationResponse(CamelModel):
    city: str | None = None
    state: str | None = None
    ward: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
