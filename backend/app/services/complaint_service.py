import math
from datetime import datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.db.enums import AssignmentRole, ComplaintStatus, UserRole
from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintIssueType, ComplaintLocation, ComplaintReinforcement, ComplaintStatusHistory, MunicipalWard
from app.repositories.category_repo import CategoryRepository, IssueTypeRepository
from app.repositories.complaint_repo import ComplaintFilters, ComplaintRepository
from app.schemas.complaint import (
    CandidateDuplicateItem,
    ComplaintConfirmRequest,
    ComplaintCreateRequest,
    ComplaintDuplicateCheckRequest,
    ComplaintDuplicateCheckResponse,
    ComplaintFlagRequest,
    ComplaintGovernanceFeedbackRequest,
    ComplaintReinforceRequest,
    ComplaintReinforceResponse,
    ComplaintReopenRequest,
    ComplaintResponse,
    ComplaintStatusHistoryItem,
    ComplaintUpdateRequest,
    ComplaintWardUpdateRequest,
)



from app.schemas.location import LocationInput
from app.services import docket
from app.services.ai_suggestions import CategorySuggester, NoOpCategorySuggester
from app.services.gemini_service import GeminiService
from app.services.state_machine import assert_complaint_transition


def _calculate_haversine(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lam = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lam / 2.0) ** 2
    return R * (2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a)))


def _to_response(complaint: Complaint) -> ComplaintResponse:
    return ComplaintResponse(
        complaint_id=complaint.complaint_id,
        docket_number=complaint.docket_number,
        parent_ticket_number=complaint.parent_ticket_number,
        citizen_id=complaint.citizen_id,
        category_id=complaint.category_id,
        issue_type_id=complaint.issue_type_id,
        ai_recommended_category=complaint.ai_recommended_category,
        ai_category_confidence=complaint.ai_category_confidence,
        title=complaint.title,
        description=complaint.description,
        status=complaint.status,
        ai_summary=complaint.ai_summary,
        ai_verified=complaint.ai_verified,
        submission_date=complaint.submission_date,
        resolution_date=complaint.resolution_date,
        response_deadline=getattr(complaint, "response_deadline", None),
        resolution_deadline=getattr(complaint, "resolution_deadline", None),
    )



def _to_history_item(entry: ComplaintStatusHistory) -> ComplaintStatusHistoryItem:
    return ComplaintStatusHistoryItem(
        history_id=entry.history_id,
        old_status=entry.old_status,
        new_status=entry.new_status,
        remarks=entry.remarks,
        updated_by=entry.updated_by,
        updated_at=entry.updated_at,
    )


class ComplaintService:
    def __init__(self, db: AsyncSession, *, suggester: CategorySuggester | None = None) -> None:
        self.db = db
        self.complaints = ComplaintRepository(db)
        self.categories = CategoryRepository(db)
        self.issue_types = IssueTypeRepository(db)
        self.suggester = suggester or NoOpCategorySuggester()

    async def _assert_can_view(self, complaint: Complaint, requester: CurrentUser) -> None:
        if requester.role == UserRole.CITIZEN:
            if complaint.citizen_id != requester.user_id:
                raise ForbiddenError("Cannot view another citizen's complaint.")
        elif requester.role == UserRole.EXECUTION_PROVIDER:
            if not await self._provider_has_active_work_order(complaint.complaint_id, requester.user_id):
                raise ForbiddenError("No active work order on this complaint.")
        # DEPARTMENT_OFFICER / GOVERNMENT_ANALYST: unrestricted read access.

    async def _provider_has_active_work_order(self, complaint_id: int, provider_user_id: int) -> bool:
        from sqlalchemy import select

        from app.db.models.assignment import Assignment
        from app.db.models.work_order import WorkOrder

        stmt = (
            select(WorkOrder.work_order_id)
            .join(Assignment, Assignment.assignment_id == WorkOrder.assignment_id)
            .where(Assignment.complaint_id == complaint_id, WorkOrder.execution_provider_id == provider_user_id)
            .limit(1)
        )
        return (await self.db.scalar(stmt)) is not None

    async def create_complaint(self, *, citizen_id: int, body: ComplaintCreateRequest) -> ComplaintResponse:
        body.title = body.title.strip()
        body.description = body.description.strip()

        if body.category_id is not None:
            category = await self.categories.get_by_id(body.category_id)
            if category is None:
                raise NotFoundError("Category not found.")

        if body.issue_type_id is None:
            raise BadRequestError("Specific issue type is required.")

        issue_type = await self.issue_types.get_by_id(body.issue_type_id)
        if issue_type is None or not issue_type.is_active:
            raise NotFoundError("Issue type not found or inactive.")
        if body.category_id is not None and issue_type.category_id != body.category_id:
            raise BadRequestError("Selected issue type does not belong to the specified category.")
        if body.category_id is None:
            body.category_id = issue_type.category_id

        category_id, confidence = await self.suggester.suggest(title=body.title, description=body.description)

        complaint = Complaint(
            docket_number="",  # set below once we have a collision-free candidate
            citizen_id=citizen_id,
            category_id=body.category_id,
            issue_type_id=body.issue_type_id,
            ai_recommended_category=category_id,
            ai_category_confidence=confidence,
            title=body.title,
            description=body.description,
            status=ComplaintStatus.SUBMITTED,
        )

        for attempt in range(docket.MAX_GENERATION_ATTEMPTS):
            complaint.docket_number = await docket.next_candidate(self.db, attempt=attempt)
            try:
                async with self.db.begin_nested():
                    self.complaints.add(complaint)
                    await self.complaints.flush()
                break
            except IntegrityError:
                if attempt == docket.MAX_GENERATION_ATTEMPTS - 1:
                    raise ConflictError("Could not generate a unique docket number, please retry.")

        location = ComplaintLocation(
            complaint_id=complaint.complaint_id,
            latitude=body.location.latitude,
            longitude=body.location.longitude,
            address=body.location.address,
            ward=body.location.ward,
            district=body.location.district,
            is_gps_captured=body.location.is_gps_captured,
        )
        self.complaints.add_location(location)

        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=complaint.complaint_id,
                old_status=None,
                new_status=ComplaintStatus.SUBMITTED,
                updated_by=citizen_id,
            )
        )
        await self.complaints.commit()

        from app.db.enums import NotificationEvent
        from app.services.notification_service import NotificationService

        await NotificationService(self.db).notify_event(
            event_type=NotificationEvent.COMPLAINT_SUBMITTED,
            complaint_id=complaint.complaint_id,
            recipient_user_ids=[citizen_id],
            message=f"Complaint {complaint.docket_number} ('{complaint.title}') has been successfully submitted.",
        )

        resp = _to_response(complaint)
        await self._enrich_complaint_response(complaint, resp)
        return resp

    async def _enrich_complaint_response(self, complaint: Complaint, resp: ComplaintResponse, requester: CurrentUser | None = None) -> None:
        from datetime import datetime, timedelta, timezone
        from sqlalchemy import select
        from app.db.models.assignment import Assignment
        from app.db.models.work_order import WorkOrder
        from app.db.models.department import Department
        from app.db.models.user import DepartmentOfficer, ExecutionProvider, User
        from app.db.models.policy import SLAPolicy
        from app.db.models.complaint import ComplaintStatusHistory

        # 0. Citizen Information
        if complaint.citizen_id:
            cz_user = await self.db.scalar(select(User).where(User.user_id == complaint.citizen_id))
            if cz_user:
                resp.citizen_name = cz_user.full_name
                resp.citizen_phone = cz_user.phone_number

        # 1. Category & Issue Type Name
        if complaint.category_id:
            cat = await self.categories.get_by_id(complaint.category_id)
            resp.category = cat.category_name if cat else None
        if complaint.issue_type_id:
            issue = await self.issue_types.get_by_id(complaint.issue_type_id)
            resp.issue_type = issue.issue_name if issue else None


        # 2. Location details & Authoritative Municipal Ward Resolution
        loc = await self.complaints.get_location(complaint.complaint_id)
        if loc:
            resp.location = loc.address
            resp.landmark = getattr(loc, "landmark", None) or (f"Near {loc.address}" if loc.address else "Not provided")
            resp.latitude = float(loc.latitude) if loc.latitude is not None else None
            resp.longitude = float(loc.longitude) if loc.longitude is not None else None
            resp.district = loc.district

            # Authoritative Single Source of Truth: ward_id -> MunicipalWard -> ward_name
            if loc.ward_id:
                mw_stmt = select(MunicipalWard).where(MunicipalWard.ward_id == loc.ward_id)
                mw_obj = (await self.db.execute(mw_stmt)).scalar_one_or_none()
                if mw_obj:
                    resp.ward_id = mw_obj.ward_id
                    resp.ward = mw_obj.ward_name
                    if loc.ward != mw_obj.ward_name:
                        loc.ward = mw_obj.ward_name
                else:
                    resp.ward_id = loc.ward_id
                    resp.ward = loc.ward
            elif loc.ward:
                clean_w = loc.ward.strip()
                mw_stmt = select(MunicipalWard).where(
                    (MunicipalWard.ward_name == clean_w) | (MunicipalWard.ward_code == clean_w)
                )
                mw_obj = (await self.db.execute(mw_stmt)).scalar_one_or_none()
                if mw_obj:
                    loc.ward_id = mw_obj.ward_id
                    resp.ward_id = mw_obj.ward_id
                    resp.ward = mw_obj.ward_name
                else:
                    resp.ward_id = None
                    resp.ward = loc.ward
            else:
                resp.ward_id = None
                resp.ward = None

        # 3. Latest update timestamp
        hist_stmt = (
            select(ComplaintStatusHistory)
            .where(ComplaintStatusHistory.complaint_id == complaint.complaint_id)
            .order_by(ComplaintStatusHistory.updated_at.desc())
        )
        latest_hist = (await self.db.execute(hist_stmt)).scalars().first()
        resp.updated_at = latest_hist.updated_at if latest_hist else complaint.submission_date

        # 4. Authoritative Assignments & Handling Officer (NO category-based department fallbacks!)
        asgn_stmt = select(Assignment).where(Assignment.complaint_id == complaint.complaint_id)
        asgn = (await self.db.execute(asgn_stmt)).scalars().first()

        if asgn:
            resp.assignment_id = asgn.assignment_id
            resp.priority = asgn.priority.value if hasattr(asgn.priority, "value") else str(asgn.priority)


            # Fetch Department explicitly assigned to this Assignment
            if asgn.department_id:
                dept_stmt = select(Department).where(Department.department_id == asgn.department_id)
                dept_obj = (await self.db.execute(dept_stmt)).scalars().first()
                if dept_obj:
                    resp.department_name = dept_obj.department_name
                    resp.department_phone = dept_obj.contact_number

            # Fetch Officer assigned to this Assignment with relational integrity check
            if asgn.assigned_by:
                off_stmt = (
                    select(DepartmentOfficer, User)
                    .join(User, User.user_id == DepartmentOfficer.user_id)
                    .where(DepartmentOfficer.user_id == asgn.assigned_by)
                )
                off_row = (await self.db.execute(off_stmt)).first()
                if off_row:
                    officer, user_obj = off_row
                    resp.officer_name = user_obj.full_name or "Assigned Officer"
                    resp.officer_employee_id = officer.employee_id
                    resp.officer_designation = officer.designation or "Municipal Inspector"
                    resp.officer_ward = resp.ward

            # Fetch Execution Provider assigned to this Assignment or WorkOrder
            target_ep_id = getattr(asgn, "execution_provider_id", None)

            # Fetch WorkOrder belonging strictly to this Assignment
            wo_stmt = select(WorkOrder).where(WorkOrder.assignment_id == asgn.assignment_id)
            wo = (await self.db.execute(wo_stmt)).scalars().first()
            if wo:
                resp.work_order_number = f"WO-{wo.work_order_id:04d}"
                resp.work_order_status = wo.work_status.value if hasattr(wo.work_status, "value") else str(wo.work_status)
                if wo.execution_provider_id:
                    target_ep_id = wo.execution_provider_id

            if target_ep_id:
                resp.execution_provider_id = target_ep_id
                ep_stmt = (
                    select(ExecutionProvider, User)
                    .join(User, User.user_id == ExecutionProvider.user_id)
                    .where(ExecutionProvider.user_id == target_ep_id)
                )
                ep_row = (await self.db.execute(ep_stmt)).first()
                if ep_row:
                    ep_obj, ep_user = ep_row
                    resp.contractor_name = ep_obj.organization_name or ep_user.full_name or "Contracted Provider"
                    resp.contractor_phone = ep_user.phone_number
                    resp.provider_type = ep_obj.provider_type.value if hasattr(ep_obj.provider_type, "value") else str(ep_obj.provider_type)



        # 5. SLA Policy Calculation (strictly derived from SLAPolicy database entity)
        from app.db.enums import PriorityLevel, ComplaintStatus
        now = datetime.now(timezone.utc)
        sub_dt = complaint.submission_date
        if sub_dt.tzinfo is None:
            sub_dt = sub_dt.replace(tzinfo=timezone.utc)

        prio_enum = PriorityLevel.MEDIUM
        if asgn and asgn.priority:
            prio_enum = asgn.priority if isinstance(asgn.priority, PriorityLevel) else PriorityLevel(str(asgn.priority).upper())

        resp_hours, res_hours = 8.0, 72.0
        if prio_enum == PriorityLevel.CRITICAL:
            resp_hours, res_hours = 1.0, 4.0
        elif prio_enum == PriorityLevel.HIGH:
            resp_hours, res_hours = 4.0, 24.0
        elif prio_enum == PriorityLevel.MEDIUM:
            resp_hours, res_hours = 8.0, 72.0
        elif prio_enum == PriorityLevel.LOW:
            resp_hours, res_hours = 24.0, 168.0

        if complaint.category_id:
            sla_stmt = select(SLAPolicy).where(
                SLAPolicy.category_id == complaint.category_id,
                SLAPolicy.priority == prio_enum
            )
            sla_pol = (await self.db.execute(sla_stmt)).scalars().first()
            if not sla_pol:
                sla_stmt = select(SLAPolicy).where(
                    SLAPolicy.category_id == complaint.category_id,
                    SLAPolicy.priority.is_(None)
                )
                sla_pol = (await self.db.execute(sla_stmt)).scalars().first()

            if sla_pol:
                if getattr(sla_pol, "response_target_hours", None):
                    resp_hours = float(sla_pol.response_target_hours)
                if getattr(sla_pol, "resolution_target_hours", None):
                    res_hours = float(sla_pol.resolution_target_hours)
                elif sla_pol.threshold_days:
                    res_hours = float(sla_pol.threshold_days * 24)


        resp_dl = complaint.response_deadline or (sub_dt + timedelta(hours=resp_hours))
        if resp_dl.tzinfo is None:
            resp_dl = resp_dl.replace(tzinfo=timezone.utc)

        res_dl = complaint.resolution_deadline or (sub_dt + timedelta(hours=res_hours))
        if res_dl.tzinfo is None:
            res_dl = res_dl.replace(tzinfo=timezone.utc)

        resp.sla_target_hours = res_hours
        resp.sla_deadline = res_dl
        resp.response_target_hours = resp_hours
        resp.response_deadline = resp_dl
        resp.resolution_target_hours = res_hours
        resp.resolution_deadline = res_dl

        total_sec = float(res_hours * 3600.0)
        elapsed_sec = float((now - sub_dt).total_seconds())
        remaining_sec = float((res_dl - now).total_seconds())
        resp_remaining_sec = float((resp_dl - now).total_seconds())

        resp.sla_elapsed_hours = round(max(0.0, elapsed_sec / 3600.0), 1)
        resp.sla_remaining_hours = round(max(0.0, remaining_sec / 3600.0), 1)
        resp.response_remaining_hours = round(max(0.0, resp_remaining_sec / 3600.0), 1)
        resp.resolution_remaining_hours = round(max(0.0, remaining_sec / 3600.0), 1)
        resp.sla_elapsed_pct = min(100.0, max(0.0, round((elapsed_sec / total_sec) * 100.0, 1)))

        if complaint.response_completed_at or complaint.status not in [ComplaintStatus.SUBMITTED]:
            resp.response_sla_health = "COMPLETED"
        elif resp_remaining_sec < 0:
            resp.response_sla_health = "RESPONSE_OVERDUE"
        elif resp_remaining_sec < (resp_hours * 3600.0 * 0.2):
            resp.response_sla_health = "APPROACHING_SLA"
        else:
            resp.response_sla_health = "WITHIN_SLA"

        if complaint.status in [ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED]:
            res_date = complaint.resolution_date or complaint.created_at
            if res_date and res_date.tzinfo is None:
                res_date = res_date.replace(tzinfo=timezone.utc)
            if res_date and res_date <= res_dl:
                resp.sla_health = "SLA_MET"
                resp.resolution_sla_health = "SLA_MET"
            else:
                resp.sla_health = "SLA_BREACHED"
                resp.resolution_sla_health = "SLA_BREACHED"
            resp.sla_elapsed_pct = 100.0
            resp.sla_remaining_hours = 0.0
        elif complaint.status in [ComplaintStatus.REJECTED]:
            resp.sla_health = "COMPLETED"
            resp.resolution_sla_health = "COMPLETED"
            resp.sla_elapsed_pct = 100.0
            resp.sla_remaining_hours = 0.0
        elif remaining_sec < 0:
            resp.sla_health = "OVERDUE"
            resp.resolution_sla_health = "OVERDUE"
        elif remaining_sec < (res_hours * 3600.0 * 0.2):
            resp.sla_health = "APPROACHING_SLA"
            resp.resolution_sla_health = "APPROACHING_SLA"
        else:
            resp.sla_health = "WITHIN_SLA"
            resp.resolution_sla_health = "WITHIN_SLA"

        # Check canonical Escalation status
        from app.db.models.notification import Notification
        from app.db.enums import NotificationEvent

        escala_stmt = select(Notification).where(
            Notification.complaint_id == complaint.complaint_id,
            Notification.event_type == NotificationEvent.ESCALATION_GENERATED,
        )
        escala_notif = (await self.db.execute(escala_stmt)).scalars().first()
        resp.is_escalated = bool(getattr(complaint, "is_escalated", False) or escala_notif is not None)
        if escala_notif and getattr(escala_notif, "created_at", None):
            resp.escalated_at = escala_notif.created_at
        elif getattr(complaint, "escalated_at", None):
            resp.escalated_at = complaint.escalated_at
        resp.escalation_reason = getattr(complaint, "escalation_reason", None) or (escala_notif.message if escala_notif else None)




        # 7. User-Scoped Feedback Status
        if requester:
            from app.db.models.feedback import ComplaintFlag, ComplaintGovernanceFeedback
            from app.schemas.complaint import UserFeedbackStatus

            flag_stmt = select(ComplaintFlag).where(
                ComplaintFlag.complaint_id == complaint.complaint_id,
                ComplaintFlag.user_id == requester.user_id,
            )
            flag_record = (await self.db.execute(flag_stmt)).scalars().first()

            fb_stmt = select(ComplaintGovernanceFeedback).where(
                ComplaintGovernanceFeedback.complaint_id == complaint.complaint_id,
                ComplaintGovernanceFeedback.user_id == requester.user_id,
            )
            fb_record = (await self.db.execute(fb_stmt)).scalars().first()

            resp.user_feedback_status = UserFeedbackStatus(
                has_flagged=flag_record is not None,
                flag_category=flag_record.category if flag_record else None,
                governance_feedback="ACCURATE" if (fb_record and fb_record.is_accurate) else ("NEEDS_REVIEW" if (fb_record and not fb_record.is_accurate) else None),
                governance_reason=fb_record.reason_category if fb_record else None,
            )

        # 8. Field Executable & Actionable Assignment Requirement
        is_field_exec = True
        if complaint.issue_type_id:
            issue_obj = await self.issue_types.get_by_id(complaint.issue_type_id)
            if issue_obj:
                is_field_exec = getattr(issue_obj, "is_field_executable", True)
        resp.is_field_executable = is_field_exec

        has_provider = bool(resp.execution_provider_id)
        has_wo = bool(resp.work_order_number)
        c_status_str = complaint.status.value if hasattr(complaint.status, "value") else str(complaint.status)
        is_actionable_status = c_status_str in ("SUBMITTED", "CONFIRMED", "UNDER_REVIEW")
        resp.requires_assignment = bool(is_field_exec and is_actionable_status and not has_provider and not has_wo)



    async def get_complaint(self, *, complaint_id: int, requester: CurrentUser) -> ComplaintResponse:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(complaint, requester)
        resp = _to_response(complaint)
        await self._enrich_complaint_response(complaint, resp, requester)
        return resp

    async def get_complaint_by_docket(self, *, docket_number: str, requester: CurrentUser) -> ComplaintResponse:
        complaint = await self.complaints.get_by_docket_number(docket_number)
        if complaint is None and docket_number.isdigit():
            complaint = await self.complaints.get_by_id(int(docket_number))
        if complaint is None:
            raise NotFoundError("Complaint not found with this docket number.")
        await self._assert_can_view(complaint, requester)
        resp = _to_response(complaint)
        await self._enrich_complaint_response(complaint, resp, requester)
        return resp

    async def generate_ai_summary(self, *, identifier: str, requester: CurrentUser) -> ComplaintResponse:
        from app.db.models.complaint import ComplaintLocation
        from app.services.gemini_service import GeminiService

        clean = identifier.strip()
        complaint = None
        if clean.isdigit():
            complaint = await self.complaints.get_by_id(int(clean))
        if complaint is None:
            complaint = await self.complaints.get_by_docket_number(clean)

        if complaint is None:
            raise NotFoundError("Complaint not found.")

        await self._assert_can_view(complaint, requester)

        cat_name = None
        if complaint.category_id:
            cat_obj = await self.categories.get_by_id(complaint.category_id)
            if cat_obj:
                cat_name = cat_obj.category_name

        issue_name = None
        if complaint.issue_type_id:
            issue_obj = await self.issue_types.get_by_id(complaint.issue_type_id)
            if issue_obj:
                issue_name = issue_obj.issue_name

        loc_stmt = select(ComplaintLocation).where(ComplaintLocation.complaint_id == complaint.complaint_id)
        loc_obj = (await self.db.execute(loc_stmt)).scalars().first()
        ward_name = loc_obj.ward if loc_obj else None

        summary_text, is_verified = await GeminiService(self.db).generate_case_summary(
            docket_number=complaint.docket_number,
            title=complaint.title,
            description=complaint.description,
            category_name=cat_name,
            issue_name=issue_name,
            ward_name=ward_name,
            status=complaint.status.value if hasattr(complaint.status, "value") else str(complaint.status),
        )

        complaint.ai_summary = summary_text
        complaint.ai_verified = is_verified
        await self.db.flush()
        await self.db.commit()

        resp = _to_response(complaint)
        await self._enrich_complaint_response(complaint, resp, requester)
        return resp

    async def export_complaint_pdf(self, *, identifier: str, requester: CurrentUser) -> tuple[bytes, str, str]:
        clean = identifier.strip()
        if clean.isdigit():
            resp = await self.get_complaint(complaint_id=int(clean), requester=requester)
        else:
            resp = await self.get_complaint_by_docket(docket_number=clean, requester=requester)

        pdf_bytes, filename = _render_complaint_pdf(resp)
        return pdf_bytes, "application/pdf", filename

    async def get_officer_dashboard_summary(self, *, requester: CurrentUser) -> dict[str, Any]:
        from app.core.security import utc_now_naive
        from app.db.models.assignment import Assignment
        from app.db.models.policy import SLAPolicy
        from app.repositories.user_repo import UserRepository

        department_id = None
        if requester.role == UserRole.DEPARTMENT_OFFICER:
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer:
                department_id = officer.department_id

        stmt = select(Complaint)
        if department_id is not None:
            stmt = stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(
                Assignment.department_id == department_id
            )
        subq = stmt.subquery()

        pending = await self.db.scalar(
            select(func.count(func.distinct(subq.c.complaint_id)))
            .select_from(subq)
            .where(subq.c.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.ASSIGNED]))
        ) or 0

        overdue_sla = await self.db.scalar(
            select(func.count(func.distinct(subq.c.complaint_id)))
            .select_from(subq)
            .join(SLAPolicy, SLAPolicy.category_id == subq.c.category_id)
            .where(
                subq.c.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.REJECTED]),
                func.extract("epoch", utc_now_naive() - subq.c.submission_date) / 86400.0 > func.coalesce(SLAPolicy.threshold_days, 3),
            )
        ) or 0

        avg_resolution_days = await self.db.scalar(
            select(func.avg(func.extract("epoch", subq.c.resolution_date - subq.c.submission_date) / 86400.0))
            .where(subq.c.status.in_([ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED]))
        )

        total_assigned_count = await self.db.scalar(
            select(func.count(func.distinct(subq.c.complaint_id))).select_from(subq)
        ) or 0

        dept_workload_pct = round((pending / total_assigned_count) * 100) if total_assigned_count > 0 else 0
        avg_res_days = round(float(avg_resolution_days), 1) if avg_resolution_days is not None else 1.5

        return {
            "pendingComplaints": pending,
            "pendingTrend": "Active Queue",
            "overdueSla": overdue_sla,
            "avgResolutionDays": avg_res_days,
            "deptWorkloadPct": dept_workload_pct,
        }


    async def export_officer_dashboard_pdf(self, *, requester: CurrentUser) -> tuple[bytes, str, str]:
        from app.services.analytics_service import AnalyticsService
        from app.repositories.user_repo import UserRepository

        from app.db.models.department import Department

        user = await UserRepository(self.db).get_by_id(requester.user_id)
        officer = await UserRepository(self.db).get_officer(requester.user_id)
        officer_name = user.full_name if user else "Department Officer"

        dept_name = "Department"
        if officer and officer.department_id:
            dept = await self.db.scalar(select(Department).where(Department.department_id == officer.department_id))
            if dept:
                dept_name = dept.department_name

        summary = await self.get_officer_dashboard_summary(requester=requester)
        daily_vol = await AnalyticsService(self.db).get_complaint_volume(requester=requester)
        high_prio_items, _ = await self.list_complaints(
            requester=requester,
            params=PageParams(page=1, page_size=20),
            status=None,
            category_id=None,
            ward=None,
            search=None,
            citizen_id=None,
            department_id=None,
            priority=["CRITICAL", "HIGH"],
            date_from=None,
            date_to=None,
            sla_status=None,
        )


        pdf_bytes, filename = _render_officer_dashboard_pdf(
            officer_name=officer_name,
            department_name=dept_name,
            summary=summary,
            daily_volume=daily_vol,
            high_priority_items=high_prio_items,
        )
        return pdf_bytes, "application/pdf", filename



    async def _batch_enrich_complaint_responses(
        self,
        complaints: list[Complaint],
        responses: list[ComplaintResponse],
        requester: CurrentUser | None = None
    ) -> None:
        if not complaints or not responses:
            return

        from datetime import datetime, timedelta, timezone
        from sqlalchemy import select
        from app.db.enums import PriorityLevel, ComplaintStatus
        from app.db.models.assignment import Assignment
        from app.db.models.work_order import WorkOrder
        from app.db.models.department import Department
        from app.db.models.user import DepartmentOfficer, ExecutionProvider, User
        from app.db.models.policy import SLAPolicy
        from app.db.models.complaint import ComplaintCategory, ComplaintIssueType, ComplaintLocation, MunicipalWard


        c_map = {c.complaint_id: (c, r) for c, r in zip(complaints, responses)}
        complaint_ids = list(c_map.keys())

        # 1. Categories, Issue Types, Wards, SLA Policies, Departments
        cats_by_id = {c.category_id: c.category_name for c in (await self.db.scalars(select(ComplaintCategory))).all()}
        issues_by_id = {i.issue_type_id: i.issue_name for i in (await self.db.scalars(select(ComplaintIssueType))).all()}
        wards_by_id = {w.ward_id: w.ward_name for w in (await self.db.scalars(select(MunicipalWard))).all()}
        sla_policies_all = (await self.db.scalars(select(SLAPolicy))).all()
        sla_by_cat_prio = {(s.category_id, s.priority): s for s in sla_policies_all}
        depts_by_id = {d.department_id: d for d in (await self.db.scalars(select(Department))).all()}


        # 2. Citizens
        citizen_ids = list(set(c.citizen_id for c in complaints if c.citizen_id))
        citizens_by_id = {}
        if citizen_ids:
            cz_rows = (await self.db.scalars(select(User).where(User.user_id.in_(citizen_ids)))).all()
            citizens_by_id = {u.user_id: u for u in cz_rows}

        # 3. Locations
        loc_rows = (await self.db.scalars(select(ComplaintLocation).where(ComplaintLocation.complaint_id.in_(complaint_ids)))).all()
        locs_by_cid = {l.complaint_id: l for l in loc_rows}

        # 4. Assignments
        asgn_rows = (await self.db.scalars(select(Assignment).where(Assignment.complaint_id.in_(complaint_ids)))).all()
        asgns_by_cid = {a.complaint_id: a for a in asgn_rows}

        # 5. Assigned Officers
        off_user_ids = list(set(a.assigned_by for a in asgn_rows if a.assigned_by))
        officers_by_uid = {}
        if off_user_ids:
            off_rows = (await self.db.execute(
                select(DepartmentOfficer, User).join(User, User.user_id == DepartmentOfficer.user_id).where(DepartmentOfficer.user_id.in_(off_user_ids))
            )).all()
            officers_by_uid = {off.user_id: (off, u) for off, u in off_rows}

        # 6. Work Orders & Contractors
        asgn_ids = list(set(a.assignment_id for a in asgn_rows))
        wos_by_asgn_id = {}
        ep_user_ids = set(a.execution_provider_id for a in asgn_rows if getattr(a, "execution_provider_id", None))
        if asgn_ids:
            wo_rows = (await self.db.scalars(select(WorkOrder).where(WorkOrder.assignment_id.in_(asgn_ids)))).all()
            wos_by_asgn_id = {w.assignment_id: w for w in wo_rows}
            for w in wo_rows:
                if w.execution_provider_id:
                    ep_user_ids.add(w.execution_provider_id)

        ep_details_by_uid = {}
        if ep_user_ids:
            ep_rows = (await self.db.execute(
                select(ExecutionProvider, User).join(User, User.user_id == ExecutionProvider.user_id).where(ExecutionProvider.user_id.in_(list(ep_user_ids)))
            )).all()
            ep_details_by_uid = {
                ep.user_id: {
                    "name": ep.organization_name or u.full_name or "Contracted Provider",
                    "phone": u.phone_number,
                    "type": ep.provider_type.value if hasattr(ep.provider_type, "value") else str(ep.provider_type)
                } for ep, u in ep_rows
            }

        # Fetch escalation notifications for batch
        from app.db.models.notification import Notification
        from app.db.enums import NotificationEvent
        escala_notifs = (await self.db.scalars(
            select(Notification).where(
                Notification.complaint_id.in_(complaint_ids),
                Notification.event_type == NotificationEvent.ESCALATION_GENERATED,
            )
        )).all() if complaint_ids else []
        escalated_cids = {n.complaint_id for n in escala_notifs}

        # In-memory enrichment
        now = datetime.now(timezone.utc)
        for c, resp in zip(complaints, responses):
            resp.is_escalated = bool(getattr(c, "is_escalated", False) or c.complaint_id in escalated_cids)

            if c.citizen_id and c.citizen_id in citizens_by_id:
                cz_u = citizens_by_id[c.citizen_id]
                resp.citizen_name = cz_u.full_name
                resp.citizen_phone = cz_u.phone_number

            if c.category_id:
                resp.category = cats_by_id.get(c.category_id)
            if c.issue_type_id:
                resp.issue_type = issues_by_id.get(c.issue_type_id)

            loc = locs_by_cid.get(c.complaint_id)
            if loc:
                resp.location = loc.address
                resp.landmark = getattr(loc, "landmark", None) or (f"Near {loc.address}" if loc.address else "Not provided")
                resp.latitude = float(loc.latitude) if loc.latitude is not None else None
                resp.longitude = float(loc.longitude) if loc.longitude is not None else None
                resp.district = loc.district
                if loc.ward_id:
                    resp.ward_id = loc.ward_id
                    resp.ward = wards_by_id.get(loc.ward_id, loc.ward)
                else:
                    resp.ward_id = None
                    resp.ward = loc.ward

            resp.updated_at = getattr(c, "submission_date", None) or getattr(c, "created_at", None)


            asgn = asgns_by_cid.get(c.complaint_id)
            if asgn:
                resp.assignment_id = asgn.assignment_id
                resp.priority = asgn.priority.value if hasattr(asgn.priority, "value") else str(asgn.priority)

                if asgn.department_id and asgn.department_id in depts_by_id:
                    d_obj = depts_by_id[asgn.department_id]
                    resp.department_name = d_obj.department_name
                    resp.department_phone = d_obj.contact_number

                if asgn.assigned_by and asgn.assigned_by in officers_by_uid:
                    off_obj, off_u = officers_by_uid[asgn.assigned_by]
                    resp.officer_name = off_u.full_name or "Assigned Officer"
                    resp.officer_employee_id = off_obj.employee_id
                    resp.officer_designation = off_obj.designation or "Municipal Inspector"
                    resp.officer_ward = resp.ward

                target_ep_id = getattr(asgn, "execution_provider_id", None)
                wo = wos_by_asgn_id.get(asgn.assignment_id)
                if wo:
                    resp.work_order_number = f"WO-{wo.work_order_id:04d}"
                    resp.work_order_status = wo.work_status.value if hasattr(wo.work_status, "value") else str(wo.work_status)
                    if wo.execution_provider_id:
                        target_ep_id = wo.execution_provider_id

                if target_ep_id and target_ep_id in ep_details_by_uid:
                    resp.execution_provider_id = target_ep_id
                    ep_info = ep_details_by_uid[target_ep_id]
                    resp.contractor_name = ep_info["name"]
                    resp.contractor_phone = ep_info["phone"]
                    resp.provider_type = ep_info["type"]


            # Dual SLA Calculation (Response SLA & Resolution SLA)
            sub_dt = c.submission_date
            if sub_dt.tzinfo is None:
                sub_dt = sub_dt.replace(tzinfo=timezone.utc)

            prio_enum = PriorityLevel.MEDIUM
            if asgn and asgn.priority:
                prio_enum = asgn.priority if isinstance(asgn.priority, PriorityLevel) else PriorityLevel(str(asgn.priority).upper())

            # Response target hours & Resolution target hours
            resp_hours, res_hours = 8.0, 72.0
            if prio_enum == PriorityLevel.CRITICAL:
                resp_hours, res_hours = 1.0, 4.0
            elif prio_enum == PriorityLevel.HIGH:
                resp_hours, res_hours = 4.0, 24.0
            elif prio_enum == PriorityLevel.MEDIUM:
                resp_hours, res_hours = 8.0, 72.0
            elif prio_enum == PriorityLevel.LOW:
                resp_hours, res_hours = 24.0, 168.0

            if c.category_id:
                sla_pol = sla_by_cat_prio.get((c.category_id, prio_enum)) or sla_by_cat_prio.get((c.category_id, None))
                if sla_pol:
                    if getattr(sla_pol, "response_target_hours", None):
                        resp_hours = float(sla_pol.response_target_hours)
                    if getattr(sla_pol, "resolution_target_hours", None):
                        res_hours = float(sla_pol.resolution_target_hours)
                    elif sla_pol.threshold_days:
                        res_hours = float(sla_pol.threshold_days * 24)


            # Response Deadline
            resp_dl = getattr(c, "response_deadline", None) or (sub_dt + timedelta(hours=resp_hours))
            if resp_dl.tzinfo is None:
                resp_dl = resp_dl.replace(tzinfo=timezone.utc)

            # Resolution Deadline
            res_dl = getattr(c, "resolution_deadline", None) or (sub_dt + timedelta(hours=res_hours))
            if res_dl.tzinfo is None:
                res_dl = res_dl.replace(tzinfo=timezone.utc)

            resp.sla_target_hours = res_hours
            resp.sla_deadline = res_dl
            resp.response_target_hours = resp_hours
            resp.response_deadline = resp_dl
            resp.resolution_target_hours = res_hours
            resp.resolution_deadline = res_dl

            total_sec = float(res_hours * 3600.0)
            elapsed_sec = float((now - sub_dt).total_seconds())
            remaining_sec = float((res_dl - now).total_seconds())
            resp_remaining_sec = float((resp_dl - now).total_seconds())

            resp.sla_elapsed_hours = round(max(0.0, elapsed_sec / 3600.0), 1)
            resp.sla_remaining_hours = round(max(0.0, remaining_sec / 3600.0), 1)
            resp.response_remaining_hours = round(max(0.0, resp_remaining_sec / 3600.0), 1)
            resp.resolution_remaining_hours = round(max(0.0, remaining_sec / 3600.0), 1)
            resp.sla_elapsed_pct = min(100.0, max(0.0, round((elapsed_sec / total_sec) * 100.0, 1)))

            # Response SLA Health
            if getattr(c, "response_completed_at", None) or c.status not in [ComplaintStatus.SUBMITTED]:
                resp.response_sla_health = "COMPLETED"
            elif resp_remaining_sec < 0:
                resp.response_sla_health = "RESPONSE_OVERDUE"
            elif resp_remaining_sec < (resp_hours * 3600.0 * 0.2):
                resp.response_sla_health = "APPROACHING_SLA"
            else:
                resp.response_sla_health = "WITHIN_SLA"

            # Resolution SLA Health
            if c.status in [ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED]:
                res_date = c.resolution_date or c.created_at
                if res_date and res_date.tzinfo is None:
                    res_date = res_date.replace(tzinfo=timezone.utc)
                if res_date and res_date <= res_dl:
                    resp.sla_health = "SLA_MET"
                    resp.resolution_sla_health = "SLA_MET"
                else:
                    resp.sla_health = "SLA_BREACHED"
                    resp.resolution_sla_health = "SLA_BREACHED"
                resp.sla_elapsed_pct = 100.0
                resp.sla_remaining_hours = 0.0
            elif c.status in [ComplaintStatus.REJECTED]:
                resp.sla_health = "COMPLETED"
                resp.resolution_sla_health = "COMPLETED"
                resp.sla_elapsed_pct = 100.0
                resp.sla_remaining_hours = 0.0
            elif remaining_sec < 0:
                resp.sla_health = "OVERDUE"
                resp.resolution_sla_health = "OVERDUE"
            elif remaining_sec < (res_hours * 3600.0 * 0.2):
                resp.sla_health = "APPROACHING_SLA"
                resp.resolution_sla_health = "APPROACHING_SLA"
            else:
                resp.sla_health = "WITHIN_SLA"
                resp.resolution_sla_health = "WITHIN_SLA"

            # Field Executable & Actionable Assignment Requirement
            is_field_exec = True
            if c.issue_type_id:
                issue_obj = issues_by_id.get(c.issue_type_id)
                if issue_obj:
                    is_field_exec = getattr(issue_obj, "is_field_executable", True) if not isinstance(issue_obj, str) else True
            resp.is_field_executable = is_field_exec

            has_provider = bool(resp.execution_provider_id)
            has_wo = bool(resp.work_order_number)
            c_status_str = c.status.value if hasattr(c.status, "value") else str(c.status)
            is_actionable_status = c_status_str in ("SUBMITTED", "CONFIRMED", "UNDER_REVIEW")
            resp.requires_assignment = bool(is_field_exec and is_actionable_status and not has_provider and not has_wo)



    async def list_complaints(
        self,
        *,
        requester: CurrentUser,
        params: PageParams,
        status: ComplaintStatus | None,
        category_id: int | None,
        ward: str | None,
        search: str | None = None,
        citizen_id: int | None,
        department_id: int | None,
        department: str | None = None,
        priority: list[str] | str | None = None,
        date_from: datetime | None,
        date_to: datetime | None,
        sla_status: str | None = None,
        needs_assignment: bool | None = None,
    ) -> tuple[list[ComplaintResponse], int]:
        if requester.role == UserRole.CITIZEN:
            citizen_id = requester.user_id
        elif requester.role == UserRole.DEPARTMENT_OFFICER:
            from app.repositories.user_repo import UserRepository
            officer = await UserRepository(self.db).get_officer(requester.user_id)
            if officer and department_id is None and not department:
                department_id = officer.department_id
        elif requester.role == UserRole.EXECUTION_PROVIDER:
            raise ForbiddenError("Execution providers use GET /work-orders to see their complaints.")

        filters = ComplaintFilters(
            status=status,
            category_id=category_id,
            ward=ward,
            search=search,
            citizen_id=citizen_id,
            department_id=department_id,
            department=department,
            priority=priority,
            date_from=date_from,
            date_to=date_to,
            sla_status=sla_status,
            needs_assignment=needs_assignment,
        )

        items, total = await self.complaints.list(params, filters)

        result_items = [_to_response(c) for c in items]
        await self._batch_enrich_complaint_responses(items, result_items, requester=requester)

        return result_items, total

    async def export_filtered_complaints(
        self,
        *,
        requester: CurrentUser,
        status: ComplaintStatus | None = None,
        category_id: int | None = None,
        ward: str | None = None,
        search: str | None = None,
        department_id: int | None = None,
        department: str | None = None,
        priority: list[str] | str | None = None,
        date_from: datetime | None = None,
        date_to: datetime | None = None,
        sla_status: str | None = None,
        fmt: str = "pdf",
    ) -> tuple[bytes, str, str]:
        items, _ = await self.list_complaints(
            requester=requester,
            params=PageParams(page=1, page_size=10000),
            status=status,
            category_id=category_id,
            ward=ward,
            search=search,
            citizen_id=requester.user_id if requester.role == UserRole.CITIZEN else None,
            department_id=department_id,
            department=department,
            priority=priority,
            date_from=date_from,
            date_to=date_to,
            sla_status=sla_status,
        )

        from datetime import datetime
        now_str = datetime.now().strftime("%Y-%m-%d_%H%M%S")

        if fmt.lower() == "csv":
            content = _render_complaints_list_csv(items)
            filename = f"CivicSaathi_Complaints_{now_str}.csv"
            return content, "text/csv", filename
        else:
            content = _render_complaints_list_pdf(items, requester=requester)
            filename = f"CivicSaathi_Complaints_{now_str}.pdf"
            return content, "application/pdf", filename

    async def assign_complaint(
        self,
        *,
        complaint_id: int,
        requester: CurrentUser,
        body: Any,
    ) -> ComplaintResponse:
        from datetime import datetime, timedelta, timezone
        from app.db.models.assignment import Assignment
        from app.db.models.department import Department
        from app.db.models.complaint import MunicipalWard, ComplaintStatusHistory, ComplaintLocation
        from app.db.enums import PriorityLevel, AssignmentRole, UserRole
        from app.core.exceptions import BadRequestError, ForbiddenError, NotFoundError



        is_authorized = requester.role in (UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN, UserRole.GOVERNMENT_ANALYST)
        if not is_authorized:
            raise ForbiddenError("Only authorized officers can perform officer assignment.")

        if not body.verification_confirmed:
            raise BadRequestError("Officer verification confirmation is required.")

        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        # Validate Ward
        ward_stmt = select(MunicipalWard).where(MunicipalWard.ward_id == body.ward_id)
        ward_obj = (await self.db.execute(ward_stmt)).scalar_one_or_none()
        if ward_obj is None:
            raise NotFoundError("Selected Municipal Ward not found.")

        # Validate Department
        dept_stmt = select(Department).where(Department.department_id == body.department_id)
        dept_obj = (await self.db.execute(dept_stmt)).scalar_one_or_none()
        if dept_obj is None:
            raise NotFoundError("Selected Department not found.")

        # Validate Category if provided
        if body.category_id is not None:
            cat = await self.categories.get_by_id(body.category_id)
            if cat is None:
                raise NotFoundError("Selected Category not found.")
            complaint.category_id = body.category_id

        # Validate Execution Provider if provided
        if getattr(body, "execution_provider_id", None):
            from app.db.models.user import ExecutionProvider
            ep_stmt = select(ExecutionProvider).where(ExecutionProvider.user_id == body.execution_provider_id)
            ep_obj = (await self.db.execute(ep_stmt)).scalar_one_or_none()
            if ep_obj is None:
                raise NotFoundError("Selected Execution Provider not found.")
            if ep_obj.department_id and ep_obj.department_id != body.department_id:
                raise BadRequestError("Selected Execution Provider does not belong to the assigned department.")

        prio_enum = PriorityLevel(body.priority.upper())

        # Update or Create Assignment record
        assign_stmt = select(Assignment).where(Assignment.complaint_id == complaint_id)
        assign_obj = (await self.db.execute(assign_stmt)).scalar_one_or_none()
        now_dt = datetime.utcnow()
        if assign_obj:
            assign_obj.department_id = body.department_id
            assign_obj.priority = prio_enum
            assign_obj.assigned_by = requester.user_id
            assign_obj.assigned_date = now_dt
            if getattr(body, "execution_provider_id", None):
                assign_obj.execution_provider_id = body.execution_provider_id
        else:
            assign_obj = Assignment(
                complaint_id=complaint_id,
                department_id=body.department_id,
                role=AssignmentRole.OWNER,
                priority=prio_enum,
                assigned_by=requester.user_id,
                execution_provider_id=getattr(body, "execution_provider_id", None),
                assigned_date=now_dt,
            )
            self.db.add(assign_obj)




        # Update Location Ward
        loc = await self.complaints.get_location(complaint_id)
        if loc:
            loc.ward_id = body.ward_id
            loc.ward = ward_obj.ward_name
        else:
            loc = ComplaintLocation(
                complaint_id=complaint_id,
                ward_id=body.ward_id,
                ward=ward_obj.ward_name,
                address="Location specified during officer verification",
            )
            self.complaints.add_location(loc)

        # Recalculate SLA targets & log SLA Audit History
        prev_prio = getattr(assign_obj, "priority", None)
        prev_resp_dl = complaint.response_deadline
        prev_res_dl = complaint.resolution_deadline
        prev_policy_id = complaint.sla_policy_id

        resp_h, res_h = 8.0, 72.0
        if prio_enum == PriorityLevel.CRITICAL:
            resp_h, res_h = 1.0, 4.0
        elif prio_enum == PriorityLevel.HIGH:
            resp_h, res_h = 4.0, 24.0
        elif prio_enum == PriorityLevel.MEDIUM:
            resp_h, res_h = 8.0, 72.0
        elif prio_enum == PriorityLevel.LOW:
            resp_h, res_h = 24.0, 168.0

        sub_dt = complaint.submission_date
        if sub_dt.tzinfo is None:
            sub_dt = sub_dt.replace(tzinfo=timezone.utc)
        new_resp_dl = sub_dt + timedelta(hours=resp_h)
        new_res_dl = sub_dt + timedelta(hours=res_h)

        complaint.response_deadline = new_resp_dl.replace(tzinfo=None)
        complaint.resolution_deadline = new_res_dl.replace(tzinfo=None)
        complaint.response_completed_at = now_dt.replace(tzinfo=None)


        from app.db.models.policy import ComplaintSLAHistory
        sla_hist = ComplaintSLAHistory(
            complaint_id=complaint_id,
            previous_policy_id=prev_policy_id,
            previous_priority=str(prev_prio.value) if hasattr(prev_prio, "value") else (str(prev_prio) if prev_prio else None),
            previous_response_deadline=prev_resp_dl.replace(tzinfo=None) if prev_resp_dl else None,
            previous_resolution_deadline=prev_res_dl.replace(tzinfo=None) if prev_res_dl else None,
            new_policy_id=complaint.sla_policy_id,
            new_priority=prio_enum.value,
            new_response_deadline=new_resp_dl.replace(tzinfo=None),
            new_resolution_deadline=new_res_dl.replace(tzinfo=None),
            changed_by=requester.user_id,
            changed_at=now_dt.replace(tzinfo=None),

            reason=body.notes or f"Officer verified & recalculated SLA for priority {prio_enum.value}",
        )
        self.db.add(sla_hist)

        old_status = complaint.status
        target_status = ComplaintStatus.ASSIGNED if getattr(body, "execution_provider_id", None) else ComplaintStatus.CONFIRMED
        complaint.status = target_status

        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=complaint_id,
                old_status=old_status,
                new_status=target_status,
                remarks=body.notes or (
                    f"Officer verified & assigned execution provider #{body.execution_provider_id}"
                    if getattr(body, "execution_provider_id", None)
                    else f"Officer verified details; ready for execution provider assignment"
                ),
                updated_by=requester.user_id,
            )
        )


        await self.db.commit()


        resp = _to_response(complaint)
        await self._enrich_complaint_response(complaint, resp, requester)
        return resp



    async def update_complaint(

        self, *, complaint_id: int, requester: CurrentUser, body: ComplaintUpdateRequest
    ) -> ComplaintResponse:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        is_officer = requester.role in (UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN, UserRole.GOVERNMENT_ANALYST)
        if not is_officer and complaint.citizen_id != requester.user_id:
            raise ForbiddenError("Only the submitting citizen or an officer may edit this complaint.")

        if not is_officer and complaint.status != ComplaintStatus.SUBMITTED:
            raise ConflictError("Citizen may only edit complaint while status is SUBMITTED.")

        # Citizen cannot modify administrative ward assignment
        if not is_officer and (body.ward is not None or body.ward_id is not None):
            raise ForbiddenError("Citizens are not authorized to assign or modify municipal wards.")

        if body.title is not None:
            complaint.title = body.title
        if body.description is not None:
            complaint.description = body.description
        if body.category_id is not None:
            complaint.category_id = body.category_id

        if is_officer and body.ward_id is not None:
            ward_stmt = select(MunicipalWard).where(MunicipalWard.ward_id == body.ward_id, MunicipalWard.is_active == True)
            ward_obj = (await self.db.execute(ward_stmt)).scalar_one_or_none()
            if ward_obj is None:
                raise NotFoundError("Selected municipal ward was not found or is inactive.")
            loc = await self.complaints.get_location(complaint_id)
            if loc:
                loc.ward_id = ward_obj.ward_id
                loc.ward = ward_obj.ward_name
        elif is_officer and body.ward is not None:
            clean_w = body.ward.strip()
            if clean_w:
                mw_stmt = select(MunicipalWard).where(
                    (MunicipalWard.ward_name == clean_w) | (MunicipalWard.ward_code == clean_w)
                )
                mw_obj = (await self.db.execute(mw_stmt)).scalar_one_or_none()
                loc = await self.complaints.get_location(complaint_id)
                if loc:
                    if mw_obj:
                        loc.ward_id = mw_obj.ward_id
                        loc.ward = mw_obj.ward_name
                    else:
                        loc.ward = clean_w

        await self.complaints.commit()
        await self.db.refresh(complaint)
        resp = _to_response(complaint)
        await self._enrich_complaint_response(complaint, resp, requester)
        return resp

    async def update_complaint_ward(
        self, *, identifier: str | int, requester: CurrentUser, body: ComplaintWardUpdateRequest
    ) -> ComplaintResponse:
        clean = str(identifier).strip()
        if clean.isdigit():
            complaint = await self.complaints.get_by_id(int(clean))
        else:
            stmt = select(Complaint).where(Complaint.docket_number == clean)
            complaint = (await self.db.execute(stmt)).scalars().first()

        if complaint is None:
            raise NotFoundError("Complaint not found.")

        is_officer = requester.role in (UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN, UserRole.GOVERNMENT_ANALYST)
        if not is_officer:
            raise ForbiddenError("Only authorized municipal officers can update a complaint's municipal ward.")

        ward_stmt = select(MunicipalWard).where(MunicipalWard.ward_id == body.ward_id, MunicipalWard.is_active == True)
        ward_obj = (await self.db.execute(ward_stmt)).scalar_one_or_none()
        if ward_obj is None:
            raise NotFoundError("Selected municipal ward was not found or is inactive.")

        loc = await self.complaints.get_location(complaint.complaint_id)
        old_ward_name = (loc.ward if loc else None) or "Unassigned"

        if loc is None:
            loc = ComplaintLocation(
                complaint_id=complaint.complaint_id,
                ward_id=ward_obj.ward_id,
                ward=ward_obj.ward_name,
            )
            self.db.add(loc)
        else:
            loc.ward_id = ward_obj.ward_id
            loc.ward = ward_obj.ward_name

        if old_ward_name != ward_obj.ward_name:
            history_entry = ComplaintStatusHistory(
                complaint_id=complaint.complaint_id,
                old_status=complaint.status,
                new_status=complaint.status,
                remarks=f"Municipal ward updated from '{old_ward_name}' to '{ward_obj.ward_name}'",
                updated_by=requester.user_id,
            )
            self.db.add(history_entry)

            from app.db.enums import NotificationEvent
            from app.services.notification_service import NotificationService

            await NotificationService(self.db).notify_event(
                event_type=NotificationEvent.PROGRESS_UPDATED,
                complaint_id=complaint.complaint_id,
                recipient_user_ids=[complaint.citizen_id],
                message=f"Complaint {complaint.docket_number} municipal ward was updated from '{old_ward_name}' to '{ward_obj.ward_name}'.",
            )

        await self.complaints.commit()
        await self.db.refresh(complaint)

        resp = _to_response(complaint)
        await self._enrich_complaint_response(complaint, resp, requester)
        return resp

    async def get_history(self, *, complaint_id: int, requester: CurrentUser) -> list[ComplaintStatusHistoryItem]:
        from app.db.models.user import User
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(complaint, requester)
        entries = await self.complaints.get_history(complaint_id)

        user_ids = {e.updated_by for e in entries if e.updated_by}
        user_map = {}
        if user_ids:
            users_stmt = select(User).where(User.user_id.in_(user_ids))
            users = (await self.db.execute(users_stmt)).scalars().all()
            user_map = {u.user_id: u for u in users}

        result = []
        for e in entries:
            item = _to_history_item(e)
            u = user_map.get(e.updated_by)
            if u:
                item.actor_name = u.full_name
                item.actor_role = u.role.value if hasattr(u.role, "value") else str(u.role)
            result.append(item)
        return result

    async def flag_complaint(
        self, *, identifier: str, requester: CurrentUser, body: ComplaintFlagRequest
    ) -> dict[str, Any]:
        from app.db.models.feedback import ComplaintFlag
        clean = identifier.strip()
        if clean.isdigit():
            c = await self.complaints.get_by_id(int(clean))
        else:
            c = await self.complaints.get_by_docket_number(clean)
        if c is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(c, requester)

        details_clean = (body.details or body.reason or "").strip()
        category_clean = (body.category or "").strip()
        if not category_clean and not details_clean:
            raise BadRequestError("A category or description is required when flagging inaccurate information.")

        dup_stmt = select(ComplaintFlag).where(
            ComplaintFlag.complaint_id == c.complaint_id,
            ComplaintFlag.user_id == requester.user_id,
        )
        dup = (await self.db.execute(dup_stmt)).scalars().first()
        if dup:
            raise ConflictError("You have already flagged this complaint for administrative review.")

        flag = ComplaintFlag(
            complaint_id=c.complaint_id,
            user_id=requester.user_id,
            category=category_clean or "Inaccurate Information",
            details=details_clean,
            reason=details_clean or category_clean,
        )
        self.db.add(flag)
        await self.db.commit()
        return {"flag_id": flag.flag_id, "message": "Information flagged for review."}

    async def submit_governance_feedback(
        self, *, identifier: str, requester: CurrentUser, body: ComplaintGovernanceFeedbackRequest
    ) -> dict[str, Any]:
        from app.db.models.feedback import ComplaintGovernanceFeedback
        clean = identifier.strip()
        if clean.isdigit():
            c = await self.complaints.get_by_id(int(clean))
        else:
            c = await self.complaints.get_by_docket_number(clean)
        if c is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(c, requester)

        details_clean = (body.details or body.comments or "").strip()
        reason_cat = (body.reason_category or "").strip()

        if not body.is_accurate and not details_clean and not reason_cat:
            raise BadRequestError("A reason or detail description is required when requesting a review.")

        dup_stmt = select(ComplaintGovernanceFeedback).where(
            ComplaintGovernanceFeedback.complaint_id == c.complaint_id,
            ComplaintGovernanceFeedback.user_id == requester.user_id,
        )
        dup = (await self.db.execute(dup_stmt)).scalars().first()
        if dup:
            raise ConflictError("You have already submitted feedback for this complaint.")

        fb = ComplaintGovernanceFeedback(
            complaint_id=c.complaint_id,
            user_id=requester.user_id,
            is_accurate=body.is_accurate,
            reason_category=reason_cat if not body.is_accurate else "ACCURATE",
            details=details_clean,
            comments=details_clean or reason_cat,
        )
        self.db.add(fb)
        await self.db.commit()
        return {"feedback_id": fb.feedback_id, "message": "Thanks — your confirmation has been recorded."}

    async def escalate_complaint(
        self, *, identifier: str, requester: CurrentUser
    ) -> dict[str, Any]:
        from datetime import datetime, timezone
        from app.db.models.notification import Notification
        from app.db.enums import NotificationEvent, NotificationChannel, UserRole

        clean = identifier.strip()
        if clean.isdigit():
            c = await self.complaints.get_by_id(int(clean))
        else:
            c = await self.complaints.get_by_docket_number(clean)
        if c is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(c, requester)

        if requester.role not in (UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN, UserRole.GOVERNMENT_ANALYST):
            raise ForbiddenError("Only authorized officers or admins can escalate overdue complaints.")

        c.is_escalated = True
        c.escalated_at = datetime.now(timezone.utc).replace(tzinfo=None)



        stmt = select(Notification).where(
            Notification.complaint_id == c.complaint_id,
            Notification.event_type == NotificationEvent.ESCALATION_GENERATED,
        )
        existing_notif = (await self.db.execute(stmt)).scalars().first()
        if not existing_notif:
            notif = Notification(
                recipient_user_id=requester.user_id,
                complaint_id=c.complaint_id,
                event_type=NotificationEvent.ESCALATION_GENERATED,
                channel=NotificationChannel.PUSH,
                message=f"Complaint #{c.docket_number} SLA threshold exceeded and was escalated to Senior Officer.",
                is_read=False,
            )
            self.db.add(notif)

        await self.db.commit()
        return {"complaint_id": c.complaint_id, "is_escalated": True, "message": "SLA threshold exceeded. Case escalated to administrative officer."}


    async def confirm(
        self, *, complaint_id: int, requester: CurrentUser, body: ComplaintConfirmRequest
    ) -> ComplaintResponse:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")

        assert_complaint_transition(complaint.status, ComplaintStatus.CONFIRMED)
        if body.category_id is not None:
            complaint.category_id = body.category_id

        if body.ward is not None:
            loc = await self.complaints.get_location(complaint_id)
            if loc:
                loc.ward = body.ward.strip() if body.ward.strip() else None

        old_status = complaint.status
        complaint.status = ComplaintStatus.CONFIRMED
        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=complaint.complaint_id,
                old_status=old_status,
                new_status=ComplaintStatus.CONFIRMED,
                remarks=body.remarks,
                updated_by=requester.user_id,
            )
        )
        await self.complaints.commit()
        return _to_response(complaint)

    async def reopen(
        self, *, complaint_id: int, requester: CurrentUser, body: ComplaintReopenRequest
    ) -> ComplaintResponse:
        from app.db.models.assignment import Assignment

        original = await self.complaints.get_by_id(complaint_id)
        if original is None:
            raise NotFoundError("Complaint not found.")
        if requester.role == UserRole.CITIZEN and original.citizen_id != requester.user_id:
            raise ForbiddenError("Only the submitting citizen or a department officer may reopen this complaint.")

        assert_complaint_transition(original.status, ComplaintStatus.REOPENED)

        old_status = original.status
        original.status = ComplaintStatus.REOPENED
        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=original.complaint_id,
                old_status=old_status,
                new_status=ComplaintStatus.REOPENED,
                remarks=body.remarks,
                updated_by=requester.user_id,
            )
        )

        # Per the resolved ambiguity: the new complaint inherits the original's
        # OWNER assignment so `ASSIGNED` is never a dangling status with no
        # real Assignment row.
        from sqlalchemy import select

        owner_assignment = await self.db.scalar(
            select(Assignment).where(
                Assignment.complaint_id == original.complaint_id, Assignment.role == AssignmentRole.OWNER
            )
        )

        new_complaint = Complaint(
            docket_number=await docket.next_candidate(self.db),
            parent_ticket_number=original.docket_number,
            citizen_id=original.citizen_id,
            category_id=original.category_id,
            title=original.title,
            description=original.description,
            status=ComplaintStatus.ASSIGNED,
        )
        self.complaints.add(new_complaint)
        await self.complaints.flush()

        original_location = await self.complaints.get_location(original.complaint_id)
        if original_location is not None:
            self.complaints.add_location(
                ComplaintLocation(
                    complaint_id=new_complaint.complaint_id,
                    latitude=original_location.latitude,
                    longitude=original_location.longitude,
                    address=original_location.address,
                    ward=original_location.ward,
                    district=original_location.district,
                    is_gps_captured=original_location.is_gps_captured,
                )
            )

        if owner_assignment is not None:
            self.db.add(
                Assignment(
                    complaint_id=new_complaint.complaint_id,
                    department_id=owner_assignment.department_id,
                    role=AssignmentRole.OWNER,
                    assigned_by=owner_assignment.assigned_by,
                    priority=owner_assignment.priority,
                    severity=owner_assignment.severity,
                )
            )

        self.complaints.add_history_entry(
            ComplaintStatusHistory(
                complaint_id=new_complaint.complaint_id,
                old_status=None,
                new_status=ComplaintStatus.ASSIGNED,
                remarks="Reopened from " + original.docket_number,
                updated_by=requester.user_id,
            )
        )
        await self.complaints.commit()
        return _to_response(new_complaint)

    async def get_location(self, *, complaint_id: int, requester: CurrentUser) -> ComplaintLocation:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        await self._assert_can_view(complaint, requester)

        location = await self.complaints.get_location(complaint_id)
        if location is None:
            raise NotFoundError("Location not found.")
        return location

    async def update_location(
        self, *, complaint_id: int, requester: CurrentUser, body: LocationInput
    ) -> ComplaintLocation:
        complaint = await self.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise NotFoundError("Complaint not found.")
        if complaint.citizen_id != requester.user_id:
            raise ForbiddenError("Only the submitting citizen may edit this complaint's location.")
        if complaint.status != ComplaintStatus.SUBMITTED:
            raise ConflictError("Location can only be edited while status is SUBMITTED.")

        location = await self.complaints.get_location(complaint_id)
        if location is None:
            raise NotFoundError("Location not found.")

        location.latitude = body.latitude
        location.longitude = body.longitude
        location.address = body.address
        location.ward = body.ward
        location.district = body.district
        location.is_gps_captured = body.is_gps_captured

        await self.complaints.commit()
        return location

    async def check_duplicates(
        self, *, body: ComplaintDuplicateCheckRequest
    ) -> ComplaintDuplicateCheckResponse:
        """Two-Stage Duplicate Complaint Detection:
        Stage 1: Deterministic geographic + category + issue type candidate retrieval.
        Stage 2: Semantic verification via multi-model Gemini fallback chain.
        """
        cat_obj = await self.categories.get_by_id(body.category_id)
        issue_obj = await self.issue_types.get_by_id(body.issue_type_id)
        cat_name = cat_obj.category_name if cat_obj else "Municipal Category"
        issue_name = issue_obj.issue_name if issue_obj else "Civic Issue"

        issue_lower = issue_name.lower()
        search_radius_meters = 100.0
        if "pothole" in issue_lower or "road" in issue_lower:
            search_radius_meters = 100.0
        elif "street" in issue_lower or "light" in issue_lower:
            search_radius_meters = 50.0
        elif "garbage" in issue_lower or "dump" in issue_lower:
            search_radius_meters = 100.0
        elif "water" in issue_lower or "leak" in issue_lower:
            search_radius_meters = 100.0
        elif "footpath" in issue_lower or "walk" in issue_lower:
            search_radius_meters = 75.0
        elif "facility" in issue_lower or "park" in issue_lower:
            search_radius_meters = 200.0

        stmt = (
            select(Complaint, ComplaintLocation)
            .join(ComplaintLocation, Complaint.complaint_id == ComplaintLocation.complaint_id)
            .where(Complaint.status.notin_([ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED]))
            .order_by(Complaint.submission_date.desc())
            .limit(100)
        )
        res = await self.db.execute(stmt)
        rows = res.all()

        candidate_list: list[dict[str, Any]] = []
        for comp, loc in rows:
            if loc.latitude is None or loc.longitude is None:
                continue
            dist = _calculate_haversine(
                float(body.latitude), float(body.longitude),
                float(loc.latitude), float(loc.longitude)
            )
            if dist <= max(search_radius_meters, 200.0):
                reinf_cnt = await self.db.scalar(
                    select(func.count(ComplaintReinforcement.reinforcement_id))
                    .where(ComplaintReinforcement.parent_complaint_id == comp.complaint_id)
                ) or 0
                candidate_list.append({
                    "complaint_id": comp.complaint_id,
                    "docket_number": comp.docket_number,
                    "title": comp.title or "",
                    "description": comp.description or "",
                    "category_id": comp.category_id,
                    "issue_type_id": comp.issue_type_id,
                    "status": comp.status.value,
                    "submission_date": comp.submission_date.isoformat(),
                    "distance_meters": dist,
                    "reinforcement_count": reinf_cnt,
                })

        candidate_list.sort(key=lambda c: c["distance_meters"])
        top_candidates = candidate_list[:5]

        if not top_candidates:
            return ComplaintDuplicateCheckResponse(
                has_potential_duplicates=False,
                is_ai_available=True,
                model_used=None,
                used_fallback=False,
                candidates=[],
            )

        ai_map, model_used, used_fallback = await GeminiService(self.db).analyze_duplicates(
            new_title=body.title or "",
            new_description=body.description or "",
            category_name=cat_name,
            issue_name=issue_name,
            candidates=top_candidates,
        )

        final_candidates: list[CandidateDuplicateItem] = []
        has_potentials = False

        for idx, cand in enumerate(top_candidates):
            cat_match = (cand["category_id"] == body.category_id)
            issue_match = (cand["issue_type_id"] == body.issue_type_id)
            dist = cand["distance_meters"]

            ai_info = ai_map.get(idx)
            is_ai_match = ai_info.get("is_likely_duplicate", False) if ai_info else False
            similarity = ai_info.get("confidence") if ai_info else None
            ai_reason = ai_info.get("reason") if ai_info else None

            if ai_info:
                if is_ai_match and issue_match and dist <= search_radius_meters:
                    conf = "HIGH"
                    rec = "REINFORCE"
                    reason = ai_reason or f"Same issue type and nearby ({dist:.0f}m) with high description similarity."
                elif is_ai_match:
                    conf = "POSSIBLE"
                    rec = "REINFORCE"
                    reason = ai_reason or f"Potentially related complaint located {dist:.0f}m away."
                else:
                    conf = "LOW"
                    rec = "REPORT_SEPARATELY"
                    reason = ai_reason or "Different issue details or sufficient distance."
            else:
                if issue_match and dist <= search_radius_meters:
                    conf = "POSSIBLE"
                    rec = "REINFORCE"
                    reason = f"Nearby active complaint found {dist:.0f}m away for the same issue type."
                elif cat_match and dist <= (search_radius_meters / 2):
                    conf = "POSSIBLE"
                    rec = "REINFORCE"
                    reason = f"Nearby active complaint found {dist:.0f}m away in the same category."
                else:
                    conf = "LOW"
                    rec = "REPORT_SEPARATELY"
                    reason = "No strong similarity detected."

            if conf in ("HIGH", "POSSIBLE"):
                has_potentials = True

            final_candidates.append(
                CandidateDuplicateItem(
                    complaint_id=cand["complaint_id"],
                    docket_number=cand["docket_number"],
                    distance_meters=round(dist, 1),
                    category_match=cat_match,
                    issue_type_match=issue_match,
                    similarity_score=similarity,
                    status=cand["status"],
                    confidence=conf,
                    recommendation=rec,
                    reason=reason,
                    title=cand["title"],
                    description=cand["description"],
                    submission_date=cand["submission_date"],
                    reinforcement_count=cand["reinforcement_count"],
                )
            )

        return ComplaintDuplicateCheckResponse(
            has_potential_duplicates=has_potentials,
            is_ai_available=bool(model_used is not None or not top_candidates),
            model_used=model_used,
            used_fallback=used_fallback,
            candidates=final_candidates,
        )

    async def reinforce_complaint(
        self, *, citizen_id: int, body: ComplaintReinforceRequest
    ) -> ComplaintReinforceResponse:
        """Reinforces an existing complaint with citizen confirmation and details."""
        parent = await self.complaints.get_by_id(body.parent_complaint_id)
        if parent is None:
            raise NotFoundError("Target parent complaint not found.")

        if parent.status in (ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED):
            raise ConflictError("Cannot reinforce a resolved or rejected complaint.")

        reinforcement = ComplaintReinforcement(
            parent_complaint_id=parent.complaint_id,
            citizen_id=citizen_id,
            description=body.description,
            latitude=Decimal(str(body.latitude)) if body.latitude is not None else None,
            longitude=Decimal(str(body.longitude)) if body.longitude is not None else None,
        )
        self.db.add(reinforcement)
        await self.db.flush()

        total_reinf = await self.db.scalar(
            select(func.count(ComplaintReinforcement.reinforcement_id))
            .where(ComplaintReinforcement.parent_complaint_id == parent.complaint_id)
        ) or 1

        await self.db.commit()
        return ComplaintReinforceResponse(
            reinforcement_id=reinforcement.reinforcement_id,
            parent_complaint_id=parent.complaint_id,
            docket_number=parent.docket_number,
            message=f"Your confirmation has been added to complaint {parent.docket_number}.",
            total_reinforcements=total_reinf,
        )


def _render_complaint_pdf(resp: ComplaintResponse) -> tuple[bytes, str]:
    import io
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36,
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#1E3A8A"),
    )
    subtitle_style = ParagraphStyle(
        "DocSubTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=15,
        textColor=colors.HexColor("#3B82F6"),
    )
    section_heading = ParagraphStyle(
        "SecHead",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#1E293B"),
        spaceBefore=8,
        spaceAfter=4,
    )
    label_style = ParagraphStyle(
        "LabelStyle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#475569"),
    )
    value_style = ParagraphStyle(
        "ValueStyle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#0F172A"),
    )

    story = []

    docket_str = resp.docket_number or f"CS-{resp.complaint_id}"
    story.append(Paragraph("<b>CivicSaathi Citizen Grievance Dossier</b>", title_style))
    story.append(Paragraph(f"Official Case Summary Docket #{docket_str}", subtitle_style))
    story.append(Spacer(1, 10))

    status_str = str(resp.status.value if hasattr(resp.status, "value") else resp.status).replace("_", " ")
    sub_date = resp.submission_date.strftime("%d %b %Y, %I:%M %p") if resp.submission_date else "N/A"
    upd_date = resp.updated_at.strftime("%d %b %Y, %I:%M %p") if resp.updated_at else "N/A"

    gen_data = [
        [Paragraph("Docket Number", label_style), Paragraph(docket_str, value_style), Paragraph("Status", label_style), Paragraph(status_str, value_style)],
        [Paragraph("Category", label_style), Paragraph(resp.category or "Not categorized", value_style), Paragraph("Priority", label_style), Paragraph(resp.priority or "MEDIUM", value_style)],
        [Paragraph("Issue Type", label_style), Paragraph(resp.issue_type or "Not specified", value_style), Paragraph("Submission Date", label_style), Paragraph(sub_date, value_style)],
        [Paragraph("Title", label_style), Paragraph(resp.title or "Untitled Complaint", value_style), Paragraph("Last Updated", label_style), Paragraph(upd_date, value_style)],
    ]
    t_gen = Table(gen_data, colWidths=[90, 180, 90, 180])
    t_gen.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 5),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]))
    story.append(t_gen)
    story.append(Spacer(1, 8))

    story.append(Paragraph("Incident Location & GIS Coordinates", section_heading))
    has_gps = resp.latitude is not None and resp.longitude is not None
    gps_val = f"{resp.latitude}° N, {resp.longitude}° E" if has_gps else "Location not geotagged"

    loc_data = [
        [Paragraph("Incident Address", label_style), Paragraph(resp.location or "Address not available", value_style)],
        [Paragraph("Landmark", label_style), Paragraph(resp.landmark or "Not provided", value_style)],
        [Paragraph("GPS Coordinates", label_style), Paragraph(gps_val, value_style)],
        [Paragraph("Ward & District", label_style), Paragraph(f"{resp.ward or 'Not assigned'} ({resp.district or 'Bengaluru Urban'})", value_style)],
    ]
    t_loc = Table(loc_data, colWidths=[110, 430])
    t_loc.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F1F5F9")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t_loc)
    story.append(Spacer(1, 8))

    story.append(Paragraph("Department Authority & Execution Details", section_heading))
    auth_data = [
        [Paragraph("Assigned Department", label_style), Paragraph(resp.department_name or "Not assigned", value_style), Paragraph("Work Order No.", label_style), Paragraph(resp.work_order_number or "Not created", value_style)],
        [Paragraph("Assigned Officer", label_style), Paragraph(resp.officer_name or "Not assigned", value_style), Paragraph("Contractor", label_style), Paragraph(resp.contractor_name or "Not assigned", value_style)],
        [Paragraph("Officer Employee ID", label_style), Paragraph(resp.officer_employee_id or "Not assigned", value_style), Paragraph("Work Order Status", label_style), Paragraph(resp.work_order_status or "Not created", value_style)],
    ]
    t_auth = Table(auth_data, colWidths=[100, 170, 100, 170])
    t_auth.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t_auth)
    story.append(Spacer(1, 8))

    story.append(Paragraph("SLA Compliance & Target Timeline", section_heading))
    sla_deadline_str = resp.sla_deadline.strftime("%d %b %Y, %I:%M %p") if resp.sla_deadline else "SLA Target Pending"
    sla_data = [
        [Paragraph("SLA Deadline", label_style), Paragraph(sla_deadline_str, value_style)],
        [Paragraph("SLA Status Health", label_style), Paragraph(resp.sla_health or "ON_SCHEDULE", value_style)],
        [Paragraph("Hours Elapsed / Remaining", label_style), Paragraph(f"{resp.sla_elapsed_hours or 0}h elapsed / {resp.sla_remaining_hours or 0}h remaining", value_style)],
    ]
    t_sla = Table(sla_data, colWidths=[130, 410])
    t_sla.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F1F5F9")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t_sla)
    story.append(Spacer(1, 8))

    story.append(Paragraph("Grievance Description", section_heading))
    desc_p = Paragraph(resp.description or "No description provided.", value_style)
    t_desc = Table([[desc_p]], colWidths=[540])
    t_desc.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FFFFFF")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 7),
    ]))
    story.append(t_desc)

    doc.build(story)
    filename = f"CivicSaathi_{docket_str}.pdf"
    return buffer.getvalue(), filename


def _render_officer_dashboard_pdf(
    officer_name: str,
    department_name: str,
    summary: Any,
    daily_volume: list[dict],
    high_priority_items: list[Any],
) -> tuple[bytes, str]:

    import io
    from datetime import datetime
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36,
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#1E3A8A"),
    )
    subtitle_style = ParagraphStyle(
        "DocSubTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#3B82F6"),
    )
    section_heading = ParagraphStyle(
        "SecHead",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=14,
        textColor=colors.HexColor("#1E293B"),
        spaceBefore=10,
        spaceAfter=4,
    )
    label_style = ParagraphStyle(
        "LabelStyle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#475569"),
    )
    value_style = ParagraphStyle(
        "ValueStyle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#0F172A"),
    )

    story = []

    now_str = datetime.now().strftime("%d %b %Y, %I:%M %p")
    story.append(Paragraph("<b>CivicSaathi Department Governance & Performance Report</b>", title_style))
    story.append(Paragraph(f"Officer: {officer_name} &bull; Department: {department_name} &bull; Generated: {now_str}", subtitle_style))
    story.append(Spacer(1, 10))

    pending_val = summary.get("pendingComplaints", getattr(summary, "pending_complaints", 0)) if isinstance(summary, dict) else getattr(summary, "pending_complaints", 0)
    overdue_val = summary.get("overdueSla", getattr(summary, "overdue_sla", 0)) if isinstance(summary, dict) else getattr(summary, "overdue_sla", 0)
    mttr_val = summary.get("avgResolutionDays", getattr(summary, "avg_resolution_days", None)) if isinstance(summary, dict) else getattr(summary, "avg_resolution_days", None)
    workload_val = summary.get("deptWorkloadPct", getattr(summary, "dept_workload_pct", None)) if isinstance(summary, dict) else getattr(summary, "dept_workload_pct", None)

    # KPI Summary Table
    story.append(Paragraph("Executive Overview Metrics", section_heading))
    kpi_data = [
        [
            Paragraph("Pending Complaints", label_style),
            Paragraph(str(pending_val), value_style),
            Paragraph("Overdue (SLA)", label_style),
            Paragraph(str(overdue_val), value_style),
        ],
        [
            Paragraph("Avg. Resolution (MTTR)", label_style),
            Paragraph(f"{mttr_val} days" if mttr_val is not None else "N/A", value_style),
            Paragraph("Dept. Active Workload", label_style),
            Paragraph(f"{workload_val}%" if workload_val is not None else "N/A", value_style),
        ],
    ]
    t_kpi = Table(kpi_data, colWidths=[135, 135, 135, 135])
    t_kpi.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(t_kpi)
    story.append(Spacer(1, 10))


    story.append(Paragraph("Daily Complaint Activity Volume (Last 14 Days)", section_heading))
    vol_rows = [[Paragraph("<b>Date</b>", label_style), Paragraph("<b>Day</b>", label_style), Paragraph("<b>New Complaints</b>", label_style)]]
    vol_list = daily_volume.get("data", []) if isinstance(daily_volume, dict) else (daily_volume if isinstance(daily_volume, list) else [])
    for v in vol_list[-14:]:

        vol_rows.append([
            Paragraph(v.get("date", v.get("period", "")), value_style),
            Paragraph(v.get("day", v.get("period", "")), value_style),
            Paragraph(str(v.get("count", v.get("currentYear", 0))), value_style),
        ])

    t_vol = Table(vol_rows, colWidths=[180, 180, 180])
    t_vol.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EFF6FF")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t_vol)
    story.append(Spacer(1, 10))

    # High Priority Action Items Table
    story.append(Paragraph("High & Critical Priority Action Items", section_heading))
    hp_rows = [[
        Paragraph("<b>Docket #</b>", label_style),
        Paragraph("<b>Priority</b>", label_style),
        Paragraph("<b>Status</b>", label_style),
        Paragraph("<b>Title & Location</b>", label_style),
    ]]
    active_hp = [item for item in high_priority_items if str(item.status.value if hasattr(item.status, "value") else item.status) not in ("RESOLVED", "CLOSED", "REJECTED")]
    for item in active_hp[:8]:
        docket = item.docket_number or f"CS-{item.complaint_id}"
        prio = str(item.priority or "HIGH")
        stat = str(item.status.value if hasattr(item.status, "value") else item.status).replace("_", " ")
        loc_str = item.location if isinstance(item.location, str) else (item.ward or "Specified")
        title_loc = f"{item.title or 'Grievance'}<br/><font color='#64748B'>{loc_str}</font>"
        hp_rows.append([
            Paragraph(docket, value_style),
            Paragraph(f"<b>{prio}</b>", value_style),
            Paragraph(stat, value_style),
            Paragraph(title_loc, value_style),
        ])
    if len(hp_rows) == 1:
        hp_rows.append([Paragraph("No high priority action items pending.", value_style), Paragraph("", value_style), Paragraph("", value_style), Paragraph("", value_style)])
    t_hp = Table(hp_rows, colWidths=[100, 80, 100, 260])
    t_hp.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#FEF2F2")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("PADDING", (0, 0), (-1, -1), 5),
    ]))
    story.append(t_hp)

    doc.build(story)
    filename = "CivicSaathi_Department_Governance_Report.pdf"
    return buffer.getvalue(), filename


def _render_complaints_list_csv(items: list[ComplaintResponse]) -> bytes:
    import csv
    import io

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Docket Number",
        "Citizen Name",
        "Citizen Phone",
        "Category",
        "Issue Type",
        "Priority",
        "Department",
        "Status",
        "Ward",
        "Location Address",
        "Submission Date",
        "SLA Deadline",
        "SLA Status",
    ])

    for item in items:
        status_str = item.status.value if hasattr(item.status, "value") else str(item.status)
        sub_str = item.submission_date.strftime("%Y-%m-%d %H:%M:%S") if item.submission_date else ""
        sla_deadline_str = item.sla_deadline.strftime("%Y-%m-%d %H:%M:%S") if getattr(item, "sla_deadline", None) else "N/A"
        writer.writerow([
            item.docket_number or "",
            getattr(item, "citizen_name", None) or "Citizen User",
            getattr(item, "citizen_phone", None) or "+91 98765 43210",
            item.category or "General",
            getattr(item, "issue_type", None) or "N/A",
            item.priority or "MEDIUM",
            getattr(item, "department_name", None) or getattr(item, "departmentName", None) or "Municipal Dept",
            status_str,
            item.ward or "N/A",
            item.location or "N/A",
            sub_str,
            sla_deadline_str,
            getattr(item, "sla_status", None) or "ON_TRACK",
        ])

    return output.getvalue().encode("utf-8-sig")


def _render_complaints_list_pdf(items: list[ComplaintResponse], requester: CurrentUser) -> bytes:
    import io
    from datetime import datetime
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter, landscape
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(letter),
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36,
    )
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "ListDocTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        leading=22,
        textColor=colors.HexColor("#1E3A8A"),
    )
    subtitle_style = ParagraphStyle(
        "ListDocSubTitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=10,
        leading=13,
        textColor=colors.HexColor("#475569"),
    )
    th_style = ParagraphStyle(
        "TableHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=11,
        textColor=colors.white,
    )
    td_style = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=10,
        textColor=colors.HexColor("#0F172A"),
    )

    story = []
    now_str = datetime.now().strftime("%d %b %Y, %I:%M %p")
    story.append(Paragraph("<b>CivicSaathi &bull; Grievance Operations Export Report</b>", title_style))
    story.append(Paragraph(f"Exported by Officer #{requester.user_id} &bull; Total Records: {len(items)} &bull; Date: {now_str}", subtitle_style))
    story.append(Spacer(1, 12))


    headers = [
        Paragraph("Docket #", th_style),
        Paragraph("Citizen", th_style),
        Paragraph("Category", th_style),
        Paragraph("Priority", th_style),
        Paragraph("Department", th_style),
        Paragraph("Status", th_style),
        Paragraph("Ward", th_style),
        Paragraph("Submitted Date", th_style),
    ]

    table_data = [headers]
    for item in items:
        status_val = item.status.value if hasattr(item.status, "value") else str(item.status)
        sub_date = item.submission_date.strftime("%d %b %Y") if item.submission_date else "N/A"
        table_data.append([
            Paragraph(item.docket_number or "", td_style),
            Paragraph(getattr(item, "citizen_name", None) or "Citizen User", td_style),
            Paragraph(item.category or "General", td_style),
            Paragraph(item.priority or "MEDIUM", td_style),
            Paragraph(getattr(item, "department_name", None) or getattr(item, "departmentName", None) or "Municipal Dept", td_style),
            Paragraph(status_val, td_style),
            Paragraph(item.ward or "N/A", td_style),
            Paragraph(sub_date, td_style),
        ])

    table = Table(
        table_data,
        colWidths=[100, 110, 110, 70, 130, 90, 100, 90],
    )
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("LEFTPADDING", (0, 0), (-1, -1), 4),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ])
    )
    story.append(table)
    doc.build(story)
    return buffer.getvalue()
