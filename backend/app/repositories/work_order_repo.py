from __future__ import annotations

from sqlalchemy import func, select

from app.core.security import utc_now_naive

from app.core.pagination import PageParams
from app.db.enums import WorkStatus
from app.db.models.assignment import Assignment
from app.db.models.work_order import WorkOrder, WorkOrderBatch
from app.repositories.base import BaseRepository

_TERMINAL_STATUSES = {WorkStatus.COMPLETED, WorkStatus.CANCELLED}


class WorkOrderFilters:
    def __init__(
        self,
        *,
        execution_provider_id: int | None = None,
        work_status: WorkStatus | None = None,
        department_id: int | None = None,
        overdue: bool | None = None,
        priority: PriorityLevel | str | None = None,
        search: str | None = None,
    ) -> None:
        self.execution_provider_id = execution_provider_id
        self.work_status = work_status
        self.department_id = department_id
        self.overdue = overdue
        self.priority = priority
        self.search = search


class WorkOrderRepository(BaseRepository):
    async def get_by_id(self, work_order_id: int) -> WorkOrder | None:
        return await self.db.scalar(select(WorkOrder).where(WorkOrder.work_order_id == work_order_id))

    async def list_for_assignment(self, assignment_id: int) -> list[WorkOrder]:
        result = await self.db.scalars(select(WorkOrder).where(WorkOrder.assignment_id == assignment_id))
        return list(result.all())

    def _build_query(self, filters: WorkOrderFilters):
        stmt = select(WorkOrder).join(Assignment, Assignment.assignment_id == WorkOrder.assignment_id)
        if filters.execution_provider_id is not None:
            stmt = stmt.where(WorkOrder.execution_provider_id == filters.execution_provider_id)
        if filters.work_status is not None:
            stmt = stmt.where(WorkOrder.work_status == filters.work_status)
        if filters.department_id is not None:
            stmt = stmt.where(Assignment.department_id == filters.department_id)
        if filters.overdue:
            stmt = stmt.where(
                WorkOrder.completion_deadline < utc_now_naive(),
                WorkOrder.work_status.notin_(_TERMINAL_STATUSES),
            )
        if filters.priority:
            p_val = filters.priority.value if hasattr(filters.priority, "value") else str(filters.priority)
            stmt = stmt.where(Assignment.priority == p_val)
        if filters.search:
            from app.db.models.complaint import Complaint
            term = f"%{filters.search.strip()}%"
            stmt = stmt.join(Complaint, Complaint.complaint_id == Assignment.complaint_id).where(
                (Complaint.docket_number.ilike(term))
                | (WorkOrder.instructions.ilike(term))
                | (Complaint.title.ilike(term))
            )
        return stmt


    async def list(self, params: PageParams, filters: WorkOrderFilters) -> tuple[list[WorkOrder], int]:
        base = self._build_query(filters)
        total = await self.db.scalar(select(func.count()).select_from(base.subquery()))
        stmt = base.order_by(WorkOrder.work_order_id.desc()).offset(params.offset).limit(params.limit)
        result = await self.db.scalars(stmt)
        return list(result.all()), int(total or 0)

    def add(self, work_order: WorkOrder) -> None:
        self.db.add(work_order)

    async def flush(self) -> None:
        await self.db.flush()

    async def commit(self) -> None:
        await self.db.commit()

    async def get_batch(self, batch_id: int) -> WorkOrderBatch | None:
        return await self.db.scalar(select(WorkOrderBatch).where(WorkOrderBatch.batch_id == batch_id))

    def add_batch(self, batch: WorkOrderBatch) -> None:
        self.db.add(batch)

    async def list_in_batch(self, batch_id: int) -> list[WorkOrder]:
        result = await self.db.scalars(select(WorkOrder).where(WorkOrder.work_order_batch_id == batch_id))
        return list(result.all())
