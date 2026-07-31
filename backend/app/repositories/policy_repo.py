from __future__ import annotations

from sqlalchemy import func, select

from app.core.pagination import PageParams
from app.db.models.policy import SLAPolicy
from app.repositories.base import BaseRepository


class PolicyRepository(BaseRepository):
    async def get_by_id(self, policy_id: int) -> SLAPolicy | None:
        return await self.db.scalar(select(SLAPolicy).where(SLAPolicy.policy_id == policy_id))

    async def list(self, params: PageParams, *, category_id: int | None = None) -> tuple[list[SLAPolicy], int]:
        stmt = select(SLAPolicy)
        if category_id is not None:
            stmt = stmt.where(SLAPolicy.category_id == category_id)

        total = await self.db.scalar(select(func.count()).select_from(stmt.subquery()))
        stmt = stmt.order_by(SLAPolicy.policy_id).offset(params.offset).limit(params.limit)
        result = await self.db.scalars(stmt)
        return list(result.all()), int(total or 0)

    def add(self, policy: SLAPolicy) -> None:
        self.db.add(policy)

    async def commit(self) -> None:
        await self.db.commit()
