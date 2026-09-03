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
    city: str | None = None
    state: str | None = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed or len(trimmed) < 2:
            raise ValueError("Full name must be at least 2 non-whitespace characters long.")
        if any(c.isdigit() for c in trimmed):
            raise ValueError("Full name cannot contain numbers.")
        if not any(c.isalpha() for c in trimmed):
            raise ValueError("Full name must contain valid name letters.")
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
    service_category: str | None = None
    city: str | None = None
    state: str | None = None
    password: str = Field(min_length=8)

    @field_validator("company_name")
    @classmethod
    def validate_company_name(cls, v: str) -> str:
        trimmed = v.strip() if v else ""
        if not trimmed or len(trimmed) < 2:
            raise ValueError("Company name must be at least 2 characters long.")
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
    is_verified: bool = False
    last_login_at: datetime | None = None
    previous_login_at: datetime | None = None
    email_notifications: bool = True
    push_notifications: bool = True
    sla_warnings: bool = True
    created_at: datetime

    # Citizen-only
    address: str | None = None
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


class ChangePasswordRequest(CamelModel):
    current_password: str
    new_password: str = Field(min_length=8)


class UserUpdateRequest(CamelModel):
    full_name: str | None = None
    phone_number: str | None = None
    address: str | None = None
    designation: str | None = None
    status: AccountStatus | None = None
    email_notifications: bool | None = None
    push_notifications: bool | None = None
    sla_warnings: bool | None = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        trimmed = v.strip()
        if not trimmed or len(trimmed) < 2:
            raise ValueError("Full name must be at least 2 non-whitespace characters long.")
        if any(c.isdigit() for c in trimmed):
            raise ValueError("Full name cannot contain numbers.")
        if not any(c.isalpha() for c in trimmed):
            raise ValueError("Full name must contain valid name letters.")
        return trimmed

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, v: str | None) -> str | None:
        if v is None:
            return None
        trimmed = v.strip()
        if not trimmed:
            return None
        digits = "".join(c for c in trimmed if c.isdigit())
        if not digits or len(digits) < 10 or len(digits) > 15:
            raise ValueError("Phone number must contain between 10 and 15 digits.")
        return trimmed

    @field_validator("address")
    @classmethod
    def validate_address(cls, v: str | None) -> str | None:
        if v is None:
            return None
        trimmed = v.strip()
        if not trimmed:
            return None
        if len(trimmed) < 5:
            raise ValueError("Address must be at least 5 characters long.")
        if not any(c.isalnum() for c in trimmed):
            raise ValueError("Address must contain valid text.")
        return trimmed


class QuickStatsResponse(CamelModel):
    submitted: int
    resolved: int
    pending: int
    avg_days: str


class UserActivityLogResponse(CamelModel):
    log_id: int
    action: str
    details: str | None = None
    created_at: datetime


class SystemFeedbackRequest(CamelModel):
    category: str = Field(min_length=2)
    message: str = Field(min_length=5)

    @field_validator("message")
    @classmethod
    def validate_message(cls, v: str) -> str:
        trimmed = v.strip()
        if len(trimmed) < 5:
            raise ValueError("Feedback message must be at least 5 characters long.")
        return trimmed


class SystemFeedbackResponse(CamelModel):
    feedback_id: int
    category: str
    message: str
    created_at: datetime


class RolePermissionItem(CamelModel):
    permission_id: str
    name: str
    description: str
    granted: bool


class RolePermissionsResponse(CamelModel):
    role: UserRole
    role_name: str
    permissions: list[RolePermissionItem]
