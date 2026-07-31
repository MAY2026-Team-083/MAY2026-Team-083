from sqlalchemy import select

from app.db.enums import AssignmentRole
from app.db.models.assignment import Assignment
from app.repositories.base import BaseRepository


class AssignmentRepository(BaseRepository):
    async def get_by_id(self, assignment_id: int) -> Assignment | None:
        return await self.db.scalar(select(Assignment).where(Assignment.assignment_id == assignment_id))

    async def list_for_complaint(self, complaint_id: int) -> list[Assignment]:
        result = await self.db.scalars(select(Assignment).where(Assignment.complaint_id == complaint_id))
        return list(result.all())

    async def get_owner(self, complaint_id: int) -> Assignment | None:
        return await self.db.scalar(
            select(Assignment).where(Assignment.complaint_id == complaint_id, Assignment.role == AssignmentRole.OWNER)
        )

    async def get_for_complaint_and_department(self, complaint_id: int, department_id: int) -> Assignment | None:
        return await self.db.scalar(
            select(Assignment).where(
                Assignment.complaint_id == complaint_id, Assignment.department_id == department_id
            )
        )

    def add(self, assignment: Assignment) -> None:
        self.db.add(assignment)

    async def flush(self) -> None:
        await self.db.flush()

    async def commit(self) -> None:
        await self.db.commit()

    async def delete(self, assignment: Assignment) -> None:
        await self.db.delete(assignment)
