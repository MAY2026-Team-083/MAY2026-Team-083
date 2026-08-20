from datetime import datetime

from pydantic import EmailStr, Field, field_validator

from app.core.schemas import CamelModel
from app.db.enums import AccountStatus, UserRole


class RegisterRequest(CamelModel):
    full_name: str
    email: EmailStr
    phone_number: str
    password: str = Field(min_length=8)
    address: str | None = None
    ward: str | None = None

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
    designation: str | None = None
    status: AccountStatus | None = None


class ChangePasswordRequest(CamelModel):
    current_password: str
    new_password: str = Field(min_length=8)
