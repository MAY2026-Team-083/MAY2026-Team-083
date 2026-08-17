from collections.abc import Callable, Sequence
from dataclasses import dataclass

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.pagination import PageParams, page_params
from app.core.security import decode_access_token
from app.db.enums import AccountStatus, UserRole
from app.db.models.user import User
from app.db.session import get_db

__all__ = [
    "get_db",
    "page_params",
    "PageParams",
    "CurrentUser",
    "get_current_user",
    "get_current_user_unrestricted",
    "require_roles",
]

_bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentUser:
    user_id: int
    role: UserRole
    status: AccountStatus
    session_id: str | None
    must_change_password: bool = False


async def get_current_user_unrestricted(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    if credentials is None:
        raise UnauthorizedError("Missing bearer token.")

    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedError("Access token expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedError("Invalid access token.") from exc

    try:
        user_id = int(payload["sub"])
    except (KeyError, ValueError) as exc:
        raise UnauthorizedError("Invalid access token.") from exc

    user = await db.scalar(select(User).where(User.user_id == user_id))
    if user is None:
        raise UnauthorizedError("User no longer exists.")
    if user.status != AccountStatus.ACTIVE:
        raise ForbiddenError("Account is not active.")

    return CurrentUser(
        user_id=user.user_id,
        role=UserRole(user.role),
        status=AccountStatus(user.status),
        session_id=payload.get("sid"),
        must_change_password=user.must_change_password,
    )


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    current_user = await get_current_user_unrestricted(credentials, db)
    if current_user.must_change_password:
        raise ForbiddenError("Password change required before accessing protected resources.")
    return current_user


def require_roles(*roles: UserRole) -> Callable[[CurrentUser], CurrentUser]:
    allowed: Sequence[UserRole] = roles

    def _checker(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if current_user.role not in allowed:
            raise ForbiddenError(f"Requires one of roles: {[r.value for r in allowed]}.")
        return current_user

    return _checker
