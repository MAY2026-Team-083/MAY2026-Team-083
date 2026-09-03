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

        from app.core.exceptions import BadRequestError

        if complaint.status == ComplaintStatus.SUBMITTED:
            raise BadRequestError("Officer Verification & Assignment Required: Complete officer verification and assignment before creating a work order.")

        provider_id = body.execution_provider_id or getattr(assignment, "execution_provider_id", None)
        if not provider_id:
            raise BadRequestError("Execution Provider assignment required before work-order dispatch.")

        provider = await self.users.get_provider(provider_id)
        if provider is None:
            raise NotFoundError("Assigned Execution Provider not found.")

        if getattr(provider, "department_id", None) and provider.department_id != assignment.department_id:
            raise BadRequestError("Selected Execution Provider does not belong to the assigned department.")

        if not body.instructions or not body.instructions.strip():
            raise BadRequestError("Detailed operational directives are required for work-order creation.")

        if body.completion_deadline <= body.scheduled_date:
            raise BadRequestError("Completion deadline must be strictly after the scheduled start date.")

        # Reject duplicate active work orders for the same assignment
        existing_wos = await self.work_orders.list_for_assignment(assignment_id)
        active_wos = [w for w in existing_wos if w.work_status not in (WorkStatus.CANCELLED, WorkStatus.RETURNED)]
        if active_wos:
            raise BadRequestError(f"An active Work Order (WO-{active_wos[0].work_order_id:04d}) already exists for this complaint.")



        assignment.execution_provider_id = provider_id
        self.db.add(assignment)

        work_order = WorkOrder(
            assignment_id=assignment_id,
            execution_provider_id=provider_id,
            scheduled_date=body.scheduled_date,
            completion_deadline=body.completion_deadline,
            instructions=body.instructions,
        )
        self.work_orders.add(work_order)



        # Resolved ambiguity (see misc/gaps/...): the complaint flips to
        # IN_PROGRESS at work-order creation time, not at the later
        # PATCH-to-IN_PROGRESS.
        if complaint.status in (ComplaintStatus.CONFIRMED, ComplaintStatus.ASSIGNED):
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

        in_progress_count = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(subq.c.work_status == WorkStatus.IN_PROGRESS)
        ) or 0

        pending_count = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(subq.c.work_status.in_([WorkStatus.PENDING, WorkStatus.SCHEDULED]))
        ) or 0

        completed = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(subq.c.work_status == WorkStatus.COMPLETED)
        ) or 0

        verification_count = completed  # Completed work orders awaiting officer verification sign-off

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

        # Query High & Critical Priority count
        hp_stmt = select(func.count()).select_from(WorkOrder).join(Assignment, Assignment.assignment_id == WorkOrder.assignment_id).where(
            Assignment.priority.in_(["HIGH", "CRITICAL"])
        )
        if department_id is not None:
            hp_stmt = hp_stmt.where(Assignment.department_id == department_id)
        if execution_provider_id is not None:
            hp_stmt = hp_stmt.where(WorkOrder.execution_provider_id == execution_provider_id)
        high_priority_count = (await self.db.scalar(hp_stmt)) or 0

        # --- Pre-Dispatch Complaint Pipeline Queries ---
        from app.db.models.complaint import Complaint, ComplaintIssueType
        from app.db.enums import ComplaintStatus

        # 1. Needs Triage: Complaint status SUBMITTED
        triage_stmt = select(func.count()).select_from(Complaint).where(
            Complaint.status == ComplaintStatus.SUBMITTED
        )
        needs_triage_count = (await self.db.scalar(triage_stmt)) or 0

        # 2. Needs Verification: Complaint status SUBMITTED or UNDER_REVIEW
        verif_stmt = select(func.count()).select_from(Complaint).where(
            Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.UNDER_REVIEW])
        )
        needs_verification_count = (await self.db.scalar(verif_stmt)) or 0

        # 3. Ready for Assignment: Verified field-executable complaint with no provider and no active WorkOrder
        asgn_ready_stmt = (
            select(func.count())
            .select_from(Complaint)
            .outerjoin(Assignment, Assignment.complaint_id == Complaint.complaint_id)
            .outerjoin(ComplaintIssueType, ComplaintIssueType.issue_type_id == Complaint.issue_type_id)
            .where(
                Complaint.status.in_([ComplaintStatus.CONFIRMED, ComplaintStatus.UNDER_REVIEW]),
                ComplaintIssueType.is_field_executable == True,
                (Assignment.execution_provider_id.is_(None)) | (Assignment.assignment_id.is_(None)),
                ~select(1).select_from(WorkOrder).where(
                    WorkOrder.assignment_id == Assignment.assignment_id,
                    WorkOrder.work_status.notin_([WorkStatus.CANCELLED, WorkStatus.RETURNED])
                ).exists()
            )
        )
        ready_for_assignment_count = (await self.db.scalar(asgn_ready_stmt)) or 0

        # 4. Ready to Dispatch: Verified complaint with provider selected, but no active Work Order created yet
        dispatch_ready_stmt = (
            select(func.count())
            .select_from(Complaint)
            .join(Assignment, Assignment.complaint_id == Complaint.complaint_id)
            .where(
                Complaint.status.in_([ComplaintStatus.CONFIRMED, ComplaintStatus.UNDER_REVIEW]),
                Assignment.execution_provider_id.isnot(None),
                ~select(1).select_from(WorkOrder).where(
                    WorkOrder.assignment_id == Assignment.assignment_id,
                    WorkOrder.work_status.notin_([WorkStatus.CANCELLED, WorkStatus.RETURNED])
                ).exists()
            )
        )
        ready_to_dispatch_count = (await self.db.scalar(dispatch_ready_stmt)) or 0

        efficiency_pct = round((completed / total_all * 100), 1) if total_all else 100.0
        on_track_pct = round(((total_assigned - overdue) / total_assigned * 100), 1) if total_assigned > 0 else 100.0
        if on_track_pct < 0:
            on_track_pct = 0.0

        avg_dispatch_days_raw = await self.db.scalar(
            select(func.avg(func.extract("epoch", subq.c.completed_at - subq.c.scheduled_date) / 86400.0))
            .where(
                subq.c.work_status == WorkStatus.COMPLETED,
                subq.c.completed_at.isnot(None),
                subq.c.scheduled_date.isnot(None),
            )
        )
        avg_dispatch_days = round(float(avg_dispatch_days_raw), 1) if avg_dispatch_days_raw is not None else 1.5

        return {
            "assigned": int(total_assigned),
            "dueToday": int(due_today),
            "overdue": int(overdue),
            "efficiencyPct": efficiency_pct,
            "onTrackPct": on_track_pct,
            "completedThisWeek": int(completed),
            "totalAll": int(total_all),
            "avgDispatchDays": avg_dispatch_days,
            "preDispatchPipeline": {
                "needsTriage": int(needs_triage_count),
                "needsVerification": int(needs_verification_count),
                "readyForAssignment": int(ready_for_assignment_count),
                "readyToDispatch": int(ready_to_dispatch_count),
            },
            "workOrderExecution": {
                "allActive": int(total_assigned),
                "inProgress": int(in_progress_count),
                "awaitingVerification": int(verification_count),
                "completed": int(completed),
                "overdueSla": int(overdue),
                "highPriority": int(high_priority_count),
            },
            "queueCounts": {
                "ALL": int(total_all),
                "NEEDS_TRIAGE": int(needs_triage_count),
                "NEEDS_VERIFICATION": int(needs_verification_count),
                "READY_ASSIGNMENT": int(ready_for_assignment_count),
                "READY_DISPATCH": int(ready_to_dispatch_count),
                "ALL_ACTIVE": int(total_assigned),
                "IN_PROGRESS": int(in_progress_count),
                "VERIFICATION": int(verification_count),
                "COMPLETED": int(completed),
                "OVERDUE": int(overdue),
                "HIGH_PRIORITY": int(high_priority_count),
                "PENDING": int(needs_triage_count),
            },
        }



    async def get(self, *, work_order_id: int, requester: CurrentUser) -> WorkOrderResponse:
        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None:
            raise NotFoundError("Work order not found.")
        if requester.role == UserRole.EXECUTION_PROVIDER and work_order.execution_provider_id != requester.user_id:
            raise ForbiddenError("Not the assigned execution provider for this work order.")
        return await self._to_response_enriched(work_order)

    async def _batch_enrich_work_orders(self, work_orders: list[WorkOrder]) -> list[WorkOrderResponse]:
        if not work_orders:
            return []

        import asyncio
        from sqlalchemy import select
        from app.db.models.assignment import Assignment
        from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintLocation
        from app.db.models.user import ExecutionProvider, User

        for attempt in range(3):
            try:
                asgn_ids = list(set(w.assignment_id for w in work_orders if w.assignment_id))
                asgns_by_id = {}
                c_ids = set()
                if asgn_ids:
                    asgn_rows = (await self.db.scalars(select(Assignment).where(Assignment.assignment_id.in_(asgn_ids)))).all()
                    asgns_by_id = {a.assignment_id: a for a in asgn_rows}
                    c_ids = list(set(a.complaint_id for a in asgn_rows if a.complaint_id))

                complaints_by_id = {}
                cat_ids = set()
                if c_ids:
                    c_rows = (await self.db.scalars(select(Complaint).where(Complaint.complaint_id.in_(c_ids)))).all()
                    complaints_by_id = {c.complaint_id: c for c in c_rows}
                    cat_ids = list(set(c.category_id for c in c_rows if c.category_id))

                cats_by_id = {}
                if cat_ids:
                    cat_rows = (await self.db.scalars(select(ComplaintCategory).where(ComplaintCategory.category_id.in_(cat_ids)))).all()
                    cats_by_id = {c.category_id: c.category_name for c in cat_rows}

                locs_by_cid = {}
                if c_ids:
                    loc_rows = (await self.db.scalars(select(ComplaintLocation).where(ComplaintLocation.complaint_id.in_(c_ids)))).all()
                    locs_by_cid = {l.complaint_id: l.address for l in loc_rows}

                ep_ids = list(set(w.execution_provider_id for w in work_orders if w.execution_provider_id))
                providers_by_id = {}
                if ep_ids:
                    ep_rows = (await self.db.scalars(select(ExecutionProvider).where(ExecutionProvider.user_id.in_(ep_ids)))).all()
                    user_rows = (await self.db.scalars(select(User).where(User.user_id.in_(ep_ids)))).all()
                    users_by_id = {u.user_id: u.full_name for u in user_rows}
                    for ep in ep_rows:
                        providers_by_id[ep.user_id] = ep.organization_name or users_by_id.get(ep.user_id, "Contracted Provider")

                responses = []
                for w in work_orders:
                    docket_number = None
                    title = None
                    category = None
                    description = None
                    location = None
                    complaint_id = None
                    priority = None

                    asgn = asgns_by_id.get(w.assignment_id)
                    if asgn:
                        priority = asgn.priority.value if hasattr(asgn.priority, "value") else str(asgn.priority)
                        complaint_id = asgn.complaint_id
                        c = complaints_by_id.get(asgn.complaint_id)
                        if c:
                            docket_number = c.docket_number
                            title = c.title
                            description = c.description
                            category = cats_by_id.get(c.category_id)
                            location = locs_by_cid.get(c.complaint_id)

                    provider_name = providers_by_id.get(w.execution_provider_id)

                    responses.append(
                        WorkOrderResponse(
                            work_order_id=w.work_order_id,
                            assignment_id=w.assignment_id,
                            execution_provider_id=w.execution_provider_id,
                            work_order_batch_id=w.work_order_batch_id,
                            work_status=w.work_status,
                            scheduled_date=w.scheduled_date,
                            completion_deadline=w.completion_deadline,
                            instructions=w.instructions,
                            completed_at=w.completed_at,
                            docket_number=docket_number,
                            title=title,
                            category=category,
                            description=description,
                            location=location,
                            complaint_id=complaint_id,
                            priority=priority,
                            provider_name=provider_name,
                        )
                    )
                return responses
            except Exception as e:
                if attempt < 2:
                    await asyncio.sleep(0.1)
                    continue
                raise e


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
        responses = await self._batch_enrich_work_orders(items)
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
        if work_order and work_order.work_order_batch_id == batch_id:
            work_order.work_order_batch_id = None
            await self.work_orders.commit()

    async def get_operational_templates(
        self,
        *,
        complaint_id: int | None = None,
        issue_type_id: int | None = None,
        category_id: int | None = None,
        department_id: int | None = None,
        department_name: str | None = None,
    ) -> list[dict]:
        from app.db.models.operational_template import OperationalTemplate
        from app.db.models.complaint import Complaint, ComplaintIssueType, ComplaintCategory
        from app.db.models.assignment import Assignment
        from app.db.models.department import Department
        from sqlalchemy import select

        resolved_issue_type_id = issue_type_id
        resolved_category_id = category_id
        resolved_dept_id = department_id

        # Canonical taxonomy-based resolution
        if complaint_id:
            complaint = await self.db.scalar(select(Complaint).where(Complaint.complaint_id == complaint_id))
            if complaint:
                if complaint.issue_type_id:
                    resolved_issue_type_id = complaint.issue_type_id
                if complaint.category_id:
                    resolved_category_id = complaint.category_id

                asgn_dept_id = await self.db.scalar(
                    select(Assignment.department_id).where(Assignment.complaint_id == complaint_id)
                )

                # Determine canonical department from operational templates / complaint taxonomy
                tmpl_dept_stmt = select(OperationalTemplate.department_id).where(OperationalTemplate.is_active == True)
                if resolved_issue_type_id:
                    tmpl_dept_stmt = tmpl_dept_stmt.where(OperationalTemplate.issue_type_id == resolved_issue_type_id)
                elif resolved_category_id:
                    tmpl_dept_stmt = tmpl_dept_stmt.where(OperationalTemplate.category_id == resolved_category_id)

                canonical_dept = await self.db.scalar(tmpl_dept_stmt)

                if canonical_dept:
                    if asgn_dept_id and asgn_dept_id != canonical_dept:
                        import logging
                        logger = logging.getLogger(__name__)
                        logger.warning(
                            "Assignment department mismatch for Complaint #%s: Assignment Dept %s != Canonical Taxonomy Dept %s. Enforcing canonical taxonomy department for template resolution.",
                            complaint_id, asgn_dept_id, canonical_dept
                        )
                    resolved_dept_id = canonical_dept
                elif asgn_dept_id:
                    resolved_dept_id = asgn_dept_id

        if not resolved_dept_id and department_name:
            dept = await self.db.scalar(select(Department).where(Department.department_name.ilike(f"%{department_name}%")))
            if dept:
                resolved_dept_id = dept.department_id

        # 3. Query with STRICT AND CONDITIONS across all specified relational IDs
        conditions = [OperationalTemplate.is_active == True]

        if resolved_issue_type_id:
            conditions.append(OperationalTemplate.issue_type_id == resolved_issue_type_id)
        if resolved_category_id:
            conditions.append(OperationalTemplate.category_id == resolved_category_id)
        if resolved_dept_id:
            conditions.append(OperationalTemplate.department_id == resolved_dept_id)

        query = select(OperationalTemplate).where(*conditions)
        rows = (await self.db.execute(query)).scalars().all()


        results = []
        for tmpl in rows:
            cat = await self.db.scalar(select(ComplaintCategory).where(ComplaintCategory.category_id == tmpl.category_id))
            issue = await self.db.scalar(select(ComplaintIssueType).where(ComplaintIssueType.issue_type_id == tmpl.issue_type_id))
            dept = await self.db.scalar(select(Department).where(Department.department_id == tmpl.department_id))

            results.append({
                "templateId": tmpl.template_code,
                "templateCode": tmpl.template_code,
                "title": tmpl.title,
                "shortDescription": tmpl.short_description,
                "categoryId": tmpl.category_id,
                "categoryName": cat.category_name if cat else "",
                "issueTypeId": tmpl.issue_type_id,
                "issueTypeName": issue.issue_name if issue else "",
                "departmentId": tmpl.department_id,
                "departmentName": dept.department_name if dept else "",
                "workType": tmpl.work_type,
                "executionDurationHours": tmpl.execution_duration_hours,
                "directives": tmpl.default_instructions,
                "iconName": tmpl.icon_name or "construction",
            })

        return results



        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None or work_order.work_order_batch_id != batch_id:
            raise NotFoundError("Work order not found in this batch.")
        work_order.work_order_batch_id = None
        await self.work_orders.commit()
