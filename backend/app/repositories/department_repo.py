from __future__ import annotations

from sqlalchemy import func, select

from app.core.pagination import PageParams
from app.db.models.department import Department
from app.repositories.base import BaseRepository


class DepartmentRepository(BaseRepository):
    async def get_by_id(self, department_id: int) -> Department | None:
        return await self.db.scalar(select(Department).where(Department.department_id == department_id))

    async def list(self, params: PageParams) -> tuple[list[Department], int]:
        total = await self.db.scalar(select(func.count()).select_from(Department))
        result = await self.db.scalars(
            select(Department).order_by(Department.department_id).offset(params.offset).limit(params.limit)
        )
        return list(result.all()), int(total or 0)

    async def list_all(self) -> list[Department]:
        result = await self.db.scalars(select(Department).order_by(Department.department_id))
        return list(result.all())

    def add(self, department: Department) -> None:
        self.db.add(department)
