from datetime import datetime

from pydantic import EmailStr, Field

from app.core.schemas import CamelModel
from app.db.enums import AccountStatus, UserRole


class LoginRequest(CamelModel):
    email: EmailStr
    password: str


class AuthUser(CamelModel):
    user_id: int
    full_name: str | None
    email: EmailStr
    role: UserRole
    status: AccountStatus
    must_change_password: bool = False
    department_id: int | None = None
    department_name: str | None = None


class TokenPairData(CamelModel):
    access_token: str
    refresh_token: str
    expires_at: datetime
    user: AuthUser


class RefreshRequest(CamelModel):
    refresh_token: str


class ForgotPasswordRequest(CamelModel):
    email: EmailStr


class ResetPasswordRequest(CamelModel):
    reset_token: str
    new_password: str = Field(min_length=8)
