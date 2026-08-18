from cachetools import TTLCache
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import BadRequestError, ForbiddenError, UnauthorizedError
from app.core.security import (
    create_access_token,
    generate_refresh_token,
    generate_reset_token,
    generate_session_id,
    hash_password,
    hash_refresh_token,
    refresh_token_expiry,
    utc_now_naive,
    verify_password,
)
from app.db.enums import AccountStatus
from app.db.models.user import User, UserSession
from app.repositories.user_repo import UserRepository
from app.schemas.auth import AuthUser, TokenPairData

# Password-reset tokens: no ERD table backs this (short-lived, single-use,
# unlike user_sessions' refresh tokens) — an in-process TTL store behind a
# stable interface, swappable for a DB-backed one later without touching the
# router. See misc/gaps/assumption_tobe_takecared.md.
_RESET_TOKEN_TTL_SECONDS = 30 * 60
_reset_tokens: TTLCache = TTLCache(maxsize=1000, ttl=_RESET_TOKEN_TTL_SECONDS)


def _to_auth_user(user: User) -> AuthUser:
    return AuthUser(
        user_id=user.user_id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        status=user.status,
        must_change_password=user.must_change_password,
    )


class AuthService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.users = UserRepository(db)

    async def login(self, *, email: str, password: str) -> TokenPairData:
        user = await self.users.get_by_email(email)
        if user is None or user.password_hash is None or not verify_password(password, user.password_hash):
            raise UnauthorizedError("Invalid email or password.")
        if user.status != AccountStatus.ACTIVE:
            raise ForbiddenError(f"Account is {user.status.value.lower()}.")

        return await self._issue_tokens(user)

    async def _issue_tokens(self, user: User) -> TokenPairData:
        raw_refresh_token = generate_refresh_token()
        session = UserSession(
            session_id=generate_session_id(),
            user_id=user.user_id,
            token=hash_refresh_token(raw_refresh_token),
            expiry_time=refresh_token_expiry(),
        )
        await self.users.create_session(session)
        await self.db.commit()

        access_token, expires_at = create_access_token(
            user_id=user.user_id, role=user.role.value, session_id=session.session_id
        )
        return TokenPairData(
            access_token=access_token,
            refresh_token=raw_refresh_token,
            expires_at=expires_at,
            user=_to_auth_user(user),
        )

    async def logout(self, *, session_id: str | None) -> None:
        if session_id:
            await self.users.delete_session(session_id)
            await self.db.commit()

    async def refresh(self, *, raw_refresh_token: str) -> TokenPairData:
        token_hash = hash_refresh_token(raw_refresh_token)
        session = await self.users.get_session_by_token_hash(token_hash)
        if session is None:
            raise UnauthorizedError("Refresh token is invalid.")
        if session.expiry_time is not None and session.expiry_time < utc_now_naive():
            await self.users.delete_session(session.session_id)
            await self.db.commit()
            raise UnauthorizedError("Refresh token has expired.")

        user = await self.users.get_by_id(session.user_id)
        if user is None or user.status != AccountStatus.ACTIVE:
            raise UnauthorizedError("Account is no longer active.")

        access_token, expires_at = create_access_token(
            user_id=user.user_id, role=user.role.value, session_id=session.session_id
        )
        return TokenPairData(
            access_token=access_token,
            refresh_token=raw_refresh_token,
            expires_at=expires_at,
            user=_to_auth_user(user),
        )

    async def me(self, *, user_id: int) -> AuthUser:
        user = await self.users.get_by_id(user_id)
        if user is None:
            raise UnauthorizedError("User no longer exists.")
        return _to_auth_user(user)

    async def forgot_password(self, *, email: str) -> None:
        # No user-enumeration: always behave the same regardless of match.
        user = await self.users.get_by_email(email)
        if user is not None:
            raw_token = generate_reset_token()
            _reset_tokens[hash_refresh_token(raw_token)] = user.user_id
            # Actually dispatching the email is the Notification & Communication
            # component's job (file 10) — out of scope for this service; the
            # token is issued and ready to be delivered by whatever channel.

    async def reset_password(self, *, reset_token: str, new_password: str) -> None:
        token_hash = hash_refresh_token(reset_token)
        user_id = _reset_tokens.pop(token_hash, None)
        if user_id is None:
            raise BadRequestError("Reset token is invalid, expired, or already used.")

        user = await self.users.get_by_id(user_id)
        if user is None:
            raise BadRequestError("Reset token is invalid, expired, or already used.")

        user.password_hash = hash_password(new_password)
        user.must_change_password = False
        await self.users.delete_all_sessions_for_user(user.user_id)
        await self.db.commit()
