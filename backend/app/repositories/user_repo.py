from datetime import datetime

from sqlalchemy import delete, select

from app.db.enums import AccountStatus
from app.db.models.user import (
    Citizen,
    DepartmentOfficer,
    ExecutionProvider,
    GovernmentAnalyst,
    User,
    UserSession,
)
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository):
    async def get_by_id(self, user_id: int) -> User | None:
        return await self.db.scalar(select(User).where(User.user_id == user_id))

    async def get_by_email(self, email: str) -> User | None:
        return await self.db.scalar(select(User).where(User.email == email))

    async def get_citizen(self, user_id: int) -> Citizen | None:
        return await self.db.scalar(select(Citizen).where(Citizen.user_id == user_id))

    async def get_officer(self, user_id: int) -> DepartmentOfficer | None:
        return await self.db.scalar(select(DepartmentOfficer).where(DepartmentOfficer.user_id == user_id))

    async def get_officers_by_department(self, department_id: int) -> list[DepartmentOfficer]:
        result = await self.db.scalars(
            select(DepartmentOfficer).where(DepartmentOfficer.department_id == department_id)
        )
        return list(result.all())

    async def get_provider(self, user_id: int) -> ExecutionProvider | None:
        return await self.db.scalar(select(ExecutionProvider).where(ExecutionProvider.user_id == user_id))

    async def get_analyst(self, user_id: int) -> GovernmentAnalyst | None:
        return await self.db.scalar(select(GovernmentAnalyst).where(GovernmentAnalyst.user_id == user_id))

    def add(self, obj) -> None:
        self.db.add(obj)

    async def flush(self) -> None:
        await self.db.flush()

    async def commit(self) -> None:
        await self.db.commit()

    async def create_session(self, session: UserSession) -> UserSession:
        self.db.add(session)
        await self.db.flush()
        return session

    async def get_session_by_token_hash(self, token_hash: str) -> UserSession | None:
        return await self.db.scalar(select(UserSession).where(UserSession.token == token_hash))

    async def delete_session(self, session_id: str) -> None:
        await self.db.execute(delete(UserSession).where(UserSession.session_id == session_id))

    async def delete_all_sessions_for_user(self, user_id: int) -> None:
        await self.db.execute(delete(UserSession).where(UserSession.user_id == user_id))

    async def set_status(self, user: User, status: AccountStatus) -> None:
        user.status = status
        await self.db.flush()

    async def prune_expired_sessions(self, now: datetime) -> None:
        await self.db.execute(delete(UserSession).where(UserSession.expiry_time < now))
