from pydantic import EmailStr, Field

from app.core.schemas import CamelModel


class DepartmentCreateRequest(CamelModel):
    department_name: str = Field(min_length=1)
    description: str | None = None
    email: EmailStr | None = None
    contact_number: str | None = None


class DepartmentUpdateRequest(CamelModel):
    department_name: str | None = None
    description: str | None = None
    email: EmailStr | None = None
    contact_number: str | None = None


class DepartmentResponse(CamelModel):
    department_id: int
    department_name: str
    description: str | None
    email: str | None
    contact_number: str | None


class OfficerCreateRequest(CamelModel):
    full_name: str = Field(min_length=1)
    email: EmailStr
    phone_number: str
    employee_id: str = Field(min_length=1)
    designation: str | None = None
    # See misc/gaps/assumption_tobe_takecared.md: "must change on first login" is
    # a documented business rule with no supporting DB flag anywhere in the
    # schema — accepted and hashed like any other password, but not enforced.
    temporary_password: str = Field(min_length=8)


class OfficerCreateResponseData(CamelModel):
    user_id: int
    employee_id: str
    department_id: int
    email: EmailStr


class OfficerSummary(CamelModel):
    user_id: int
    full_name: str | None
    employee_id: str
    designation: str | None
