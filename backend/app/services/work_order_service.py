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
            "queueCounts": {
                "ALL": int(total_all),
                "IN_PROGRESS": int(in_progress_count),
                "PENDING": int(pending_count),
                "VERIFICATION": int(verification_count),
                "COMPLETED": int(completed),
                "OVERDUE": int(overdue),
                "HIGH_PRIORITY": int(high_priority_count),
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
        self, department_id: int | None = None, department_name: str | None = None
    ) -> list[dict]:
        from app.db.models.department import Department
        from sqlalchemy import select
        dept = None
        if department_id:
            dept = await self.db.scalar(select(Department).where(Department.department_id == department_id))
        elif department_name:
            dept = await self.db.scalar(select(Department).where(Department.department_name.ilike(f"%{department_name}%")))


        dept_title = dept.department_name.lower() if dept else (department_name or "").lower()

        templates = [
            {
                "templateId": "TMPL-ROAD-01",
                "title": "Pothole Excavation & Hot-Mix Patching",
                "icon": "engineering",
                "departmentName": "Roads & Transport Department",
                "categoryName": "Roads & Footpaths",
                "executionDurationHours": 24,
                "directives": "Excavate damaged asphalt around pothole to solid base, clean debris, apply asphalt tack coat, lay hot-mix asphalt in 50mm layers, and compact using vibratory roller.",
                "keywords": ["road", "pothole", "asphalt", "infra", "footpath", "transport"],
            },
            {
                "templateId": "TMPL-ROAD-02",
                "title": "Asphalt Resurfacing & Edge Sealing",
                "icon": "construction",
                "departmentName": "Roads & Transport Department",
                "categoryName": "Roads & Footpaths",
                "executionDurationHours": 48,
                "directives": "Mill degraded road surface layer, apply prime coat emulsion, lay dense bituminous macadam, roll to 98% compaction, and seal outer curb edges.",
                "keywords": ["road", "pothole", "asphalt", "infra", "footpath", "transport"],
            },
            {
                "templateId": "TMPL-WATER-01",
                "title": "Main Pipeline Valve Isolation & Joint Repair",
                "icon": "plumbing",
                "departmentName": "Water Supply & Sewerage Board",
                "categoryName": "Water Supply & Drainage",
                "executionDurationHours": 12,
                "directives": "Isolate main control valve, pump standing water from repair trench, replace fractured PVC/DI pipe joint, conduct hydrostatic pressure test, and backfill with gravel.",
                "keywords": ["water", "sewer", "pipe", "leak", "drain"],
            },
            {
                "templateId": "TMPL-WATER-02",
                "title": "Sewer Line Unblocking & Hydro-Jetting",
                "icon": "water_drop",
                "departmentName": "Water Supply & Sewerage Board",
                "categoryName": "Water Supply & Drainage",
                "executionDurationHours": 24,
                "directives": "Deploy high-pressure hydraulic jetting unit, clear silt and grease blockages, inspect manhole chamber walls, and spray disinfectant solution.",
                "keywords": ["water", "sewer", "pipe", "leak", "drain"],
            },
            {
                "templateId": "TMPL-ELEC-01",
                "title": "Streetlight LED Fixture & Photocell Replacement",
                "icon": "lightbulb",
                "departmentName": "Electrical & Energy Department",
                "categoryName": "Electricity & Streetlighting",
                "executionDurationHours": 24,
                "directives": "Deploy hydraulic bucket truck to access pole fixture, replace faulty 120W LED fixture, inspect wiring harness and earthing, and verify automatic photocell sensor timer.",
                "keywords": ["electric", "power", "light", "grid", "wire", "street"],
            },
            {
                "templateId": "TMPL-ELEC-02",
                "title": "Overhead Line Repair & Grid Transformer Fix",
                "icon": "electric_bolt",
                "departmentName": "Electrical & Energy Department",
                "categoryName": "Electricity & Streetlighting",
                "executionDurationHours": 12,
                "directives": "De-energize feeder line, inspect blown transformer fuse link, replace damaged aluminum conductor line, measure grounding resistance, and restore power.",
                "keywords": ["electric", "power", "light", "grid", "wire", "street"],
            },
            {
                "templateId": "TMPL-SAN-01",
                "title": "Garbage Vulnerable Point Clearance & Sanitization",
                "icon": "cleaning_services",
                "departmentName": "Solid Waste Management Department",
                "categoryName": "Solid Waste & Sanitation",
                "executionDurationHours": 12,
                "directives": "Clear illegal garbage dumping point using compact loader, haul waste to transfer station, sanitize area with lime powder/bleach spray, and erect warning signage.",
                "keywords": ["sanitation", "waste", "garbage", "trash", "clean"],
            },
            {
                "templateId": "TMPL-SAN-02",
                "title": "Stormwater Drain Desilting & Culvert Jetting",
                "icon": "recycling",
                "departmentName": "Solid Waste Management Department",
                "categoryName": "Solid Waste & Sanitation",
                "executionDurationHours": 24,
                "directives": "Desilt blocked roadside stormwater drain, remove accumulated plastic waste, clear culvert mouth, and haul silt to designated landfill site.",
                "keywords": ["sanitation", "waste", "garbage", "trash", "clean", "drain"],
            },
        ]

        def matches_dept(t: dict) -> bool:
            t_dept = t["departmentName"].lower()
            if dept_title in t_dept or t_dept in dept_title:
                return True
            t_kw = t.get("keywords", [])
            dept_words = [w for w in dept_title.split() if w not in ("&", "department", "board", "management", "services")]
            return any(w in t_dept or any(w in kw for kw in t_kw) for w in dept_words)

        filtered = [t for t in templates if matches_dept(t)]
        return filtered if filtered else templates


        work_order = await self.work_orders.get_by_id(work_order_id)
        if work_order is None or work_order.work_order_batch_id != batch_id:
            raise NotFoundError("Work order not found in this batch.")
        work_order.work_order_batch_id = None
        await self.work_orders.commit()
