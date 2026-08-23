from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.db.enums import ComplaintStatus, NotificationEvent, PriorityLevel, UserRole, WorkStatus

from app.db.models.work_order import WorkOrder, WorkOrderBatch
from app.repositories.assignment_repo import AssignmentRepository
from app.repositories.complaint_repo import ComplaintRepository
from app.repositories.user_repo import UserRepository
from app.repositories.work_order_repo import WorkOrderFilters, WorkOrderRepository
from app.schemas.work_order import (
    WorkOrderBatchCreateRequest,
    WorkOrderBatchResponse,
    WorkOrderCreateRequest,
    WorkOrderResponse,
    WorkOrderUpdateRequest,
)
from app.services.state_machine import assert_complaint_transition, assert_work_order_transition

# PATCH /work-orders/{id} may only move to these — COMPLETED/RETURNED/CANCELLED
# go through Verification & Closure (file 09) or aren't reachable at all (see
# misc/gaps/assumption_tobe_takecared.md for CANCELLED).
_PATCHABLE_WORK_STATUSES = {WorkStatus.SCHEDULED, WorkStatus.IN_PROGRESS}


def _to_response(work_order: WorkOrder) -> WorkOrderResponse:
    return WorkOrderResponse(
        work_order_id=work_order.work_order_id,
        assignment_id=work_order.assignment_id,
        execution_provider_id=work_order.execution_provider_id,
        work_order_batch_id=work_order.work_order_batch_id,
        work_status=work_order.work_status,
        scheduled_date=work_order.scheduled_date,
        completion_deadline=work_order.completion_deadline,
        instructions=work_order.instructions,
        completed_at=work_order.completed_at,
    )


class WorkOrderService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.work_orders = WorkOrderRepository(db)
        self.assignments = AssignmentRepository(db)
        self.complaints = ComplaintRepository(db)
        self.users = UserRepository(db)

    async def create_work_order(
        self, *, assignment_id: int, requester: CurrentUser, body: WorkOrderCreateRequest
    ) -> WorkOrderResponse:
        assignment = await self.assignments.get_by_id(assignment_id)
        if assignment is None:
            raise NotFoundError("Assignment not found.")

        officer = await self.users.get_officer(requester.user_id)
        if officer is None or officer.department_id != assignment.department_id:
            raise ForbiddenError("Only an officer in the owning department may create a work order here.")

        complaint = await self.complaints.get_by_id(assignment.complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        if body.execution_provider_id is not None:
            provider = await self.users.get_provider(body.execution_provider_id)
            if provider is None:
                raise NotFoundError("Execution provider not found.")

        work_order = WorkOrder(
            assignment_id=assignment_id,
            execution_provider_id=body.execution_provider_id,
            scheduled_date=body.scheduled_date,
            completion_deadline=body.completion_deadline,
            instructions=body.instructions,
        )
        self.work_orders.add(work_order)

        # Resolved ambiguity (see misc/gaps/...): the complaint flips to
        # IN_PROGRESS at work-order creation time, not at the later
        # PATCH-to-IN_PROGRESS.
        if complaint.status == ComplaintStatus.ASSIGNED:
            assert_complaint_transition(complaint.status, ComplaintStatus.IN_PROGRESS)
            complaint.status = ComplaintStatus.IN_PROGRESS

        await self.work_orders.commit()

        from app.services.notification_service import NotificationService

        if body.execution_provider_id is not None:
            await NotificationService(self.db).notify_event(
                event_type=NotificationEvent.WORK_ORDER_CREATED,
                complaint_id=complaint.complaint_id,
                recipient_user_ids=[body.execution_provider_id],
                message=f"A new work order has been created for complaint {complaint.docket_number}.",
            )

        return _to_response(work_order)

    async def _to_response_enriched(self, work_order: WorkOrder) -> WorkOrderResponse:
        docket_number = None
        title = None
        category = None
        description = None
        location = None
        complaint_id = None
        priority = None
        provider_name = None

        if work_order.assignment_id:
            assignment = await self.assignments.get_by_id(work_order.assignment_id)
            if assignment:
                complaint_id = assignment.complaint_id
                priority = assignment.priority.value if hasattr(assignment.priority, 'value') else str(assignment.priority)
                complaint = await self.complaints.get_by_id(assignment.complaint_id)
                if complaint:
                    docket_number = complaint.docket_number
                    title = complaint.title
                    description = complaint.description
                    if hasattr(complaint, 'category') and complaint.category:
                        category = complaint.category.name
                    if hasattr(complaint, 'location') and complaint.location:
                        location = complaint.location.address

        if work_order.execution_provider_id:
            provider = await self.users.get_provider(work_order.execution_provider_id)
            if provider:
                provider_name = provider.organization_name
            else:
                user = await self.users.get_by_id(work_order.execution_provider_id)
                if user:
                    provider_name = user.full_name

        return WorkOrderResponse(
            work_order_id=work_order.work_order_id,
            assignment_id=work_order.assignment_id,
            execution_provider_id=work_order.execution_provider_id,
            work_order_batch_id=work_order.work_order_batch_id,
            work_status=work_order.work_status,
            scheduled_date=work_order.scheduled_date,
            completion_deadline=work_order.completion_deadline,
            instructions=work_order.instructions,
            completed_at=work_order.completed_at,
            docket_number=docket_number,
            title=title,
            category=category,
            description=description,
            location=location,
            complaint_id=complaint_id,
            priority=priority,
            provider_name=provider_name,
        )

    async def get_dashboard_summary(self, requester: CurrentUser) -> dict:
        from datetime import datetime
        from sqlalchemy import func, select
        from app.db.enums import UserRole
        from app.db.models.assignment import Assignment

        now = datetime.utcnow()

        department_id = None
        execution_provider_id = None
        if requester.role == UserRole.EXECUTION_PROVIDER:
            execution_provider_id = requester.user_id
        elif requester.role == UserRole.DEPARTMENT_OFFICER:
            officer = await self.users.get_officer(requester.user_id)
            department_id = officer.department_id if officer else None

        stmt = select(WorkOrder)
        if department_id is not None:
            stmt = stmt.join(Assignment, Assignment.assignment_id == WorkOrder.assignment_id).where(
                Assignment.department_id == department_id
            )
        if execution_provider_id is not None:
            stmt = stmt.where(WorkOrder.execution_provider_id == execution_provider_id)

        subq = stmt.subquery()

        total_assigned = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(subq.c.work_status.in_([WorkStatus.SCHEDULED, WorkStatus.IN_PROGRESS]))
        ) or 0

        completed = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(subq.c.work_status == WorkStatus.COMPLETED)
        ) or 0

        total_all = await self.db.scalar(select(func.count()).select_from(subq)) or 0

        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        today_end = now.replace(hour=23, minute=59, second=59, microsecond=999999)

        due_today = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(
                subq.c.completion_deadline >= today_start,
                subq.c.completion_deadline <= today_end,
                subq.c.work_status != WorkStatus.COMPLETED,
            )
        ) or 0

        overdue = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(
                subq.c.completion_deadline < now,
                subq.c.work_status != WorkStatus.COMPLETED,
            )
        ) or 0

        efficiency_pct = round((completed / total_all * 100), 1) if total_all else 100.0

        avg_dispatch_days_raw = await self.db.scalar(
            select(func.avg(func.extract("epoch", subq.c.completed_at - subq.c.scheduled_date) / 86400.0))
            .where(
                subq.c.work_status == WorkStatus.COMPLETED,
                subq.c.completed_at.isnot(None),
                subq.c.scheduled_date.isnot(None),
            )
        )
        avg_dispatch_days = round(float(avg_dispatch_days_raw), 1) if avg_dispatch_days_raw is not None else None

        return {
            "assigned": int(total_assigned),
            "dueToday": int(due_today),
            "overdue": int(overdue),
            "efficiencyPct": efficiency_pct,
            "completedThisWeek": int(completed),
            "totalAll": int(total_all),
            "avgDispatchDays": avg_dispatch_days,
        }


    async def get(self, *, work_order_id: int, requester: CurrentUser) -> WorkOrderResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        if requester.role == UserRole.EXECUTION_PROVIDER and work_order.execution_provider_id != requester.user_id:
            raise ForbiddenError("Not the assigned execution provider for this work order.")
        return await self._to_response_enriched(work_order)

    async def list_work_orders(
        self,
        *,
        requester: CurrentUser,
        params: PageParams,
        execution_provider_id: int | None,
        work_status: WorkStatus | None,
        overdue: bool | None,
        priority: PriorityLevel | str | None = None,
        search: str | None = None,
    ) -> tuple[list[WorkOrderResponse], int]:
        department_id = None
        if requester.role == UserRole.EXECUTION_PROVIDER:
            execution_provider_id = requester.user_id
        elif requester.role == UserRole.DEPARTMENT_OFFICER:
            officer = await self.users.get_officer(requester.user_id)
            department_id = officer.department_id if officer else None

        filters = WorkOrderFilters(
            execution_provider_id=execution_provider_id,
            work_status=work_status,
            department_id=department_id,
            overdue=overdue,
            priority=priority,
            search=search,
        )
        items, total = await self.work_orders.list(params, filters)
        responses = []
        for w in items:
            responses.append(await self._to_response_enriched(w))
        return responses, total


    async def update_work_order(
        self, *, work_order_id: int, requester: CurrentUser, body: WorkOrderUpdateRequest
    ) -> WorkOrderResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        if work_order.execution_provider_id != requester.user_id:
            raise ForbiddenError("Not the assigned execution provider for this work order.")

        if body.work_status is not None:
            if body.work_status not in _PATCHABLE_WORK_STATUSES:
                raise ConflictError("This endpoint may only set workStatus to SCHEDULED or IN_PROGRESS.")
            assert_work_order_transition(work_order.work_status, body.work_status)
            work_order.work_status = body.work_status
        if body.scheduled_date is not None:
            work_order.scheduled_date = body.scheduled_date

        await self.work_orders.commit()

        if body.work_status is not None:
            assignment = await self.assignments.get_by_id(work_order.assignment_id)
            if assignment is not None:
                complaint = await self.complaints.get_by_id(assignment.complaint_id)
                if complaint is not None:
                    from app.services.notification_service import NotificationService

                    await NotificationService(self.db).notify_event(
                        event_type=NotificationEvent.PROGRESS_UPDATED,
                        complaint_id=complaint.complaint_id,
                        recipient_user_ids=[complaint.citizen_id],
                        message=f"Work on complaint {complaint.docket_number} is now {body.work_status.value}.",
                    )

        return _to_response(work_order)

    async def create_batch(self, *, requester: CurrentUser, body: WorkOrderBatchCreateRequest) -> WorkOrderBatchResponse:
        officer = await self.users.get_officer(requester.user_id)
        batch = WorkOrderBatch(
            center_latitude=body.center_latitude,
            center_longitude=body.center_longitude,
            radius_meters=body.radius_meters,
            planned_visit_date=body.planned_visit_date,
            created_by=officer.user_id if officer else None,
        )
        self.work_orders.add_batch(batch)
        await self.work_orders.commit()
        return WorkOrderBatchResponse(
            batch_id=batch.batch_id,
            center_latitude=batch.center_latitude,
            center_longitude=batch.center_longitude,
            radius_meters=batch.radius_meters,
            planned_visit_date=batch.planned_visit_date,
            work_orders=[],
        )

    async def get_batch(self, *, batch_id: int, requester: CurrentUser) -> WorkOrderBatchResponse:
        batch = await self.work_orders.get_batch(batch_id)
        if batch is None:
            raise NotFoundError("Work order batch not found.")

        work_orders = await self.work_orders.list_in_batch(batch_id)
        if requester.role == UserRole.EXECUTION_PROVIDER and not any(
            w.execution_provider_id == requester.user_id for w in work_orders
        ):
            raise ForbiddenError("No work order in this batch is assigned to you.")

        return WorkOrderBatchResponse(
            batch_id=batch.batch_id,
            center_latitude=batch.center_latitude,
            center_longitude=batch.center_longitude,
            radius_meters=batch.radius_meters,
            planned_visit_date=batch.planned_visit_date,
            work_orders=[_to_response(w) for w in work_orders],
        )

    async def add_to_batch(self, *, batch_id: int, work_order_id: int, requester: CurrentUser) -> None:
        if await self.work_orders.get_batch(batch_id) is None:
            raise NotFoundError("Work order batch not found.")
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        work_order.work_order_batch_id = batch_id
        await self.work_orders.commit()

    async def remove_from_batch(self, *, batch_id: int, work_order_id: int, requester: CurrentUser) -> None:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None or work_order.work_order_batch_id != batch_id:
            raise NotFoundError("Work order not found in this batch.")
        work_order.work_order_batch_id = None
        await self.work_orders.commit()
