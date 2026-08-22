from __future__ import annotations

from sqlalchemy import select

from app.db.models.complaint import ComplaintCategory, ComplaintIssueType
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


class IssueTypeRepository(BaseRepository):
    async def list_by_category(self, category_id: int) -> list[ComplaintIssueType]:
        stmt = (
            select(ComplaintIssueType)
            .where(ComplaintIssueType.category_id == category_id, ComplaintIssueType.is_active.is_(True))
            .order_by(ComplaintIssueType.display_order, ComplaintIssueType.issue_name)
        )
        result = await self.db.scalars(stmt)
        return list(result.all())

    async def list_all(self) -> list[ComplaintIssueType]:
        stmt = (
            select(ComplaintIssueType)
            .where(ComplaintIssueType.is_active.is_(True))
            .order_by(ComplaintIssueType.category_id, ComplaintIssueType.display_order, ComplaintIssueType.issue_name)
        )
        result = await self.db.scalars(stmt)
        return list(result.all())

    async def get_by_id(self, issue_type_id: int) -> ComplaintIssueType | None:
        return await self.db.scalar(
            select(ComplaintIssueType).where(ComplaintIssueType.issue_type_id == issue_type_id)
        )

    async def get_by_category_and_name(self, category_id: int, issue_name: str) -> ComplaintIssueType | None:
        return await self.db.scalar(
            select(ComplaintIssueType).where(
                ComplaintIssueType.category_id == category_id,
                ComplaintIssueType.issue_name == issue_name,
            )
        )

    def add(self, issue_type: ComplaintIssueType) -> None:
        self.db.add(issue_type)
