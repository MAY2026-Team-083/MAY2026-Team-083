from sqlalchemy import select

from app.db.models.verification import ResolutionVerification
from app.repositories.base import BaseRepository


class VerificationRepository(BaseRepository):
    async def get_by_work_order(self, work_order_id: int) -> ResolutionVerification | None:
        return await self.db.scalar(
            select(ResolutionVerification)
            .where(ResolutionVerification.work_order_id == work_order_id)
            .order_by(ResolutionVerification.created_at.desc())
        )

    def add(self, verification: ResolutionVerification) -> None:
        self.db.add(verification)

    async def flush(self) -> None:
        await self.db.flush()

    async def commit(self) -> None:
        await self.db.commit()
