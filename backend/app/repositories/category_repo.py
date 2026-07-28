from __future__ import annotations

from sqlalchemy import select

from app.db.models.complaint import ComplaintCategory
from app.repositories.base import BaseRepository


class CategoryRepository(BaseRepository):
    async def list(self) -> list[ComplaintCategory]:
        result = await self.db.scalars(select(ComplaintCategory).order_by(ComplaintCategory.category_name))
        return list(result.all())

    async def get_by_id(self, category_id: int) -> ComplaintCategory | None:
        return await self.db.scalar(select(ComplaintCategory).where(ComplaintCategory.category_id == category_id))

    async def get_by_name(self, category_name: str) -> ComplaintCategory | None:
        return await self.db.scalar(
            select(ComplaintCategory).where(ComplaintCategory.category_name == category_name)
        )

    def add(self, category: ComplaintCategory) -> None:
        self.db.add(category)
