from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.db.enums import ComplaintStatus, NotificationEvent, UserRole, WorkStatus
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

    async def get(self, *, work_order_id: int, requester: CurrentUser) -> WorkOrderResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        if requester.role == UserRole.EXECUTION_PROVIDER and work_order.execution_provider_id != requester.user_id:
            raise ForbiddenError("Not the assigned execution provider for this work order.")
        return _to_response(work_order)

    async def list_work_orders(
        self,
        *,
        requester: CurrentUser,
        params: PageParams,
        execution_provider_id: int | None,
        work_status: WorkStatus | None,
        overdue: bool | None,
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
        )
        items, total = await self.work_orders.list(params, filters)
        return [_to_response(w) for w in items], total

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
