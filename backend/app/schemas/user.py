from datetime import datetime
from decimal import Decimal

from pydantic import EmailStr, Field, field_validator

from app.core.schemas import CamelModel
from app.db.enums import AccountStatus, UserRole


class RegisterRequest(CamelModel):
    full_name: str
    email: EmailStr
    phone_number: str
    password: str = Field(min_length=8)
    address: str | None = None
    city: str | None = None
    state: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not v or len(v) < 8:
            raise ValueError("Password must be at least 8 characters.")
        return v

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed or len(trimmed) < 2:
            raise ValueError("Full name must be at least 2 non-whitespace characters long.")
        if not any(c.isalpha() for c in trimmed):
            raise ValueError("Full name must contain at least one valid name letter.")
        return trimmed

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        digits = "".join(c for c in trimmed if c.isdigit())
        if not digits or len(digits) < 10 or len(digits) > 15:
            raise ValueError("Phone number must contain between 10 and 15 digits.")
        return trimmed


class ExecutionProviderRegisterRequest(CamelModel):
    company_name: str
    license_number: str
    contact_person: str
    email: EmailStr
    phone_number: str
    service_category: str
    operating_wards: str | None = None
    password: str = Field(min_length=8)

    @field_validator("service_category")
    @classmethod
    def validate_service_category(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed:
            raise ValueError("Service category is required and cannot be empty or whitespace.")
        return trimmed

    @field_validator("company_name")
    @classmethod
    def validate_company_name(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed or len(trimmed) < 2:
            raise ValueError("Company name must be at least 2 non-whitespace characters.")
        if not any(c.isalpha() for c in trimmed):
            raise ValueError("Company name must contain at least one valid letter.")
        return trimmed

    @field_validator("license_number")
    @classmethod
    def validate_license_number(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed or len(trimmed) < 2:
            raise ValueError("Registration / license number is required.")
        if not any(c.isalnum() for c in trimmed):
            raise ValueError("Registration / license number must contain valid alphanumeric characters.")
        return trimmed

    @field_validator("contact_person")
    @classmethod
    def validate_contact_person(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed or len(trimmed) < 2:
            raise ValueError("Contact person name must be at least 2 non-whitespace characters.")
        if not any(c.isalpha() for c in trimmed):
            raise ValueError("Contact person name must contain at least one valid letter.")
        return trimmed

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        digits = "".join(c for c in trimmed if c.isdigit())
        if not digits or len(digits) < 10 or len(digits) > 15:
            raise ValueError("Phone number must contain between 10 and 15 digits.")
        return trimmed


class RegisterResponseData(CamelModel):
    user_id: int
    customer_ref: str
    email: EmailStr
    role: UserRole


class UserProfile(CamelModel):
    user_id: int
    full_name: str | None
    email: EmailStr
    phone_number: str | None
    role: UserRole
    status: AccountStatus
    created_at: datetime

    # Citizen-only
    address: str | None = None
    ward: str | None = None
    city: str | None = None
    state: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    customer_ref: str | None = None

    # DepartmentOfficer / GovernmentAnalyst-only
    employee_id: str | None = None
    designation: str | None = None
    department_id: int | None = None
    jurisdiction: str | None = None

    # ExecutionProvider-only
    provider_id: str | None = None
    provider_type: str | None = None
    organization_name: str | None = None
    specialization: str | None = None


class UserUpdateRequest(CamelModel):
    full_name: str | None = None
    phone_number: str | None = None
    address: str | None = None
    ward: str | None = None
    city: str | None = None
    state: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    designation: str | None = None
    status: AccountStatus | None = None


class ChangePasswordRequest(CamelModel):
    current_password: str
    new_password: str = Field(min_length=8)
