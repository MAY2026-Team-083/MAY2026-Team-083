from datetime import datetime, timezone
from cachetools import TTLCache
from sqlalchemy import select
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
from app.db.enums import AccountStatus, UserRole
from app.db.models.department import Department
from app.db.models.user import User, UserSession, UserActivityLog
from app.repositories.user_repo import UserRepository
from app.schemas.auth import AuthUser, TokenPairData
from app.services.notification_gateway import get_notification_gateway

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

        # Update Last Login Semantics: preserve previous login before updating
        now_ts = datetime.now(timezone.utc).replace(tzinfo=None)
        if user.last_login_at is not None:
            user.previous_login_at = user.last_login_at
        user.last_login_at = now_ts

        # Record activity event
        activity = UserActivityLog(
            user_id=user.user_id,
            action="USER_LOGIN",
            details="Successful authentication to CivicSaathi platform",
        )
        self.db.add(activity)

        return await self._issue_tokens(user)

    async def to_auth_user(self, user: User) -> AuthUser:
        dept_id = None
        dept_name = None
        if user.role == UserRole.DEPARTMENT_OFFICER:
            officer = await self.users.get_officer(user.user_id)
            if officer and officer.department_id:
                dept_id = officer.department_id
                dept = await self.db.scalar(select(Department).where(Department.department_id == dept_id))
                if dept:
                    dept_name = dept.department_name
        return AuthUser(
            user_id=user.user_id,
            full_name=user.full_name,
            email=user.email,
            role=user.role,
            status=user.status,
            must_change_password=user.must_change_password,
            department_id=dept_id,
            department_name=dept_name,
        )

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
            user=await self.to_auth_user(user),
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
            user=await self.to_auth_user(user),
        )

    async def me(self, *, user_id: int) -> AuthUser:
        user = await self.users.get_by_id(user_id)
        if user is None:
            raise UnauthorizedError("User no longer exists.")
        return await self.to_auth_user(user)

    async def forgot_password(self, *, email: str) -> None:
        # No user-enumeration: always behave the same regardless of match.
        user = await self.users.get_by_email(email)
        if user is not None:
            raw_token = generate_reset_token()
            _reset_tokens[hash_refresh_token(raw_token)] = user.user_id

            try:
                gw = get_notification_gateway()
                reset_link = f"http://localhost:5173/reset-password?token={raw_token}"
                subject = "CivicSaathi — Password Reset Instructions"
                body = (
                    f"Hello {user.full_name},\n\n"
                    f"We received a request to reset the password for your CivicSaathi account ({user.email}).\n\n"
                    f"Click the link below or copy it into your browser to reset your password:\n"
                    f"{reset_link}\n\n"
                    f"This link will expire in 30 minutes.\n\n"
                    f"If you did not request a password reset, please ignore this email or contact support.\n\n"
                    f"Regards,\n"
                    f"CivicSaathi Municipal Governance Team"
                )
                await gw.send_email(to_email=user.email, subject=subject, body=body)
            except Exception:
                pass

    async def reset_password(self, *, reset_token: str, new_password: str) -> None:
        token_hash = hash_refresh_token(reset_token)
        user_id = _reset_tokens.pop(token_hash, None)
        if user_id is None:
            raise BadRequestError("Reset token is invalid, expired, or already used.")

        user = await self.users.get_by_id(user_id)
        if user is None:
            raise BadRequestError("Reset token is invalid, expired, or already used.")

        if user.password_hash is not None and verify_password(new_password, user.password_hash):
            raise BadRequestError("Your new password must be different from your previous password.")

        if len(new_password) < 8:
            raise BadRequestError("Password must be at least 8 characters long.")

        if not (any(c.isupper() for c in new_password) and any(c.islower() for c in new_password) and any(c.isdigit() for c in new_password)):
            raise BadRequestError("Password must contain uppercase, lowercase, and numeric characters.")

        # Email-derived password validation
        norm_new = new_password.lower()
        norm_email = user.email.lower()
        local_part = norm_email.split("@")[0]

        if norm_email in norm_new:
            raise BadRequestError("New password must not contain your email address.")
        if local_part and len(local_part) >= 3 and local_part in norm_new:
            raise BadRequestError("New password must not contain your email username or local-part.")

        tokens = [t for t in local_part.replace(".", " ").replace("_", " ").replace("-", " ").split() if len(t) >= 3]
        for token in tokens:
            if token in norm_new:
                raise BadRequestError(f"New password must not contain words derived from your email address ('{token}').")

        user.password_hash = hash_password(new_password)
        user.must_change_password = False
        await self.users.delete_all_sessions_for_user(user.user_id)
        await self.db.commit()

        try:
            gw = get_notification_gateway()
            subject = "CivicSaathi — Password Changed"
            body = (
                f"Hello {user.full_name},\n\n"
                f"Your CivicSaathi account password was changed successfully.\n\n"
                f"If you made this change, no further action is required.\n"
                f"If you did not authorize this change, please contact municipal support immediately.\n\n"
                f"Regards,\n"
                f"CivicSaathi Municipal Governance Team"
            )
            await gw.send_email(to_email=user.email, subject=subject, body=body)
        except Exception:
            pass
