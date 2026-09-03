from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import ComplaintStatus, UserRole
from app.db.models.complaint import Complaint
from app.schemas.complaint import (
    ComplaintAssignmentRequest,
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
from app.schemas.verification import CloseComplaintResponseData
from app.services.complaint_service import ComplaintService
from app.services.verification_service import VerificationService

router = APIRouter(prefix="/complaints", tags=["complaints"])


@router.post(
    "/check-duplicates",
    response_model=Envelope[ComplaintDuplicateCheckResponse],
)
async def check_duplicates(
    body: ComplaintDuplicateCheckRequest,
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).check_duplicates(body=body)
    return Envelope(data=data)


@router.post(
    "/reinforce",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[ComplaintReinforceResponse],
    dependencies=[Depends(require_roles(UserRole.CITIZEN))],
)
async def reinforce_complaint(
    body: ComplaintReinforceRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).reinforce_complaint(citizen_id=current_user.user_id, body=body)
    return Envelope(data=data)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[ComplaintResponse],
    dependencies=[Depends(require_roles(UserRole.CITIZEN))],
)
async def create_complaint(
    body: ComplaintCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).create_complaint(citizen_id=current_user.user_id, body=body)
    return Envelope(data=data)


@router.get("", response_model=ListEnvelope[ComplaintResponse])
async def list_complaints(
    params: PageParams = Depends(page_params),
    status_filter: ComplaintStatus | None = Query(default=None, alias="status"),
    category_id: int | None = Query(default=None, alias="categoryId"),
    ward: str | None = None,
    search: str | None = Query(default=None),
    citizen_id: int | None = Query(default=None, alias="citizenId"),
    department_id: int | None = Query(default=None, alias="departmentId"),
    department: str | None = Query(default=None),
    priority: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None, alias="dateFrom"),
    date_to: datetime | None = Query(default=None, alias="dateTo"),
    sla_status: str | None = Query(default=None, alias="slaStatus"),
    needs_assignment: bool | None = Query(default=None, alias="needsAssignment"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await ComplaintService(db).list_complaints(
        requester=current_user,
        params=params,
        status=status_filter,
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


    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))




@router.get("/my", response_model=ListEnvelope[ComplaintResponse], dependencies=[Depends(require_roles(UserRole.CITIZEN))])
async def list_my_complaints(
    params: PageParams = Depends(page_params),
    status_filter: ComplaintStatus | None = Query(default=None, alias="status"),
    category_id: int | None = Query(default=None, alias="categoryId"),
    ward: str | None = None,
    search: str | None = Query(default=None),
    priority: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None, alias="dateFrom"),
    date_to: datetime | None = Query(default=None, alias="dateTo"),
    sla_status: str | None = Query(default=None, alias="slaStatus"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await ComplaintService(db).list_complaints(
        requester=current_user,
        params=params,
        status=status_filter,
        category_id=category_id,
        ward=ward,
        search=search,
        citizen_id=current_user.user_id,
        department_id=None,
        priority=priority,
        date_from=date_from,
        date_to=date_to,
        sla_status=sla_status,
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))



@router.get("/dashboard-summary")
async def get_complaint_dashboard_summary(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    from datetime import timedelta
    from app.db.enums import PriorityLevel
    from app.db.models.assignment import Assignment
    from app.db.models.policy import SLAPolicy
    from app.core.security import utc_now_naive

    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).replace(tzinfo=None)

    stmt = select(
        func.count(func.distinct(Complaint.complaint_id)).label("total"),
        func.count(func.distinct(Complaint.complaint_id)).filter(Complaint.status == ComplaintStatus.SUBMITTED).label("submitted"),
        func.count(func.distinct(Complaint.complaint_id))
        .filter(
            Complaint.status.in_([ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED])
        )
        .label("resolved"),
        func.count(func.distinct(Complaint.complaint_id))
        .filter(
            Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.ASSIGNED])
        )
        .label("pending"),
        func.count(func.distinct(Complaint.complaint_id)).filter(Complaint.status == ComplaintStatus.IN_PROGRESS).label("in_progress"),
        func.count(func.distinct(Complaint.complaint_id)).filter(Complaint.submission_date >= start_of_month).label("new_this_month"),
    ).select_from(Complaint)


    dept_id = None
    if current_user.role == UserRole.CITIZEN:
        stmt = stmt.where(Complaint.citizen_id == current_user.user_id)
    elif current_user.role == UserRole.DEPARTMENT_OFFICER:
        from app.repositories.user_repo import UserRepository
        officer = await UserRepository(db).get_officer(current_user.user_id)
        if officer:
            dept_id = officer.department_id
            stmt = stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(Assignment.department_id == dept_id)

    row = (await db.execute(stmt)).one()
    total, submitted, resolved, pending, in_progress, new_this_month = (
        row.total or 0,
        row.submitted or 0,
        row.resolved or 0,
        row.pending or 0,
        row.in_progress or 0,
        row.new_this_month or 0,
    )

    overdue_stmt = (
        select(func.count(func.distinct(Complaint.complaint_id)))
        .select_from(Complaint)
        .outerjoin(SLAPolicy, SLAPolicy.category_id == Complaint.category_id)
        .where(
            Complaint.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.REJECTED]),
            func.extract("epoch", utc_now_naive() - Complaint.submission_date) / 86400.0 > func.coalesce(SLAPolicy.threshold_days, 3),
        )
    )
    if current_user.role == UserRole.CITIZEN:
        overdue_stmt = overdue_stmt.where(Complaint.citizen_id == current_user.user_id)
    elif current_user.role == UserRole.DEPARTMENT_OFFICER and dept_id is not None:
        overdue_stmt = overdue_stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(Assignment.department_id == dept_id)

    overdue = (await db.scalar(overdue_stmt)) or 0

    crit_stmt = (
        select(func.count(func.distinct(Complaint.complaint_id)))
        .select_from(Complaint)
        .join(Assignment, Assignment.complaint_id == Complaint.complaint_id)
        .where(Assignment.priority == PriorityLevel.CRITICAL)
    )
    if current_user.role == UserRole.CITIZEN:
        crit_stmt = crit_stmt.where(Complaint.citizen_id == current_user.user_id)
    elif current_user.role == UserRole.DEPARTMENT_OFFICER and dept_id is not None:
        crit_stmt = crit_stmt.where(Assignment.department_id == dept_id)


    critical = (await db.scalar(crit_stmt)) or 0

    high_stmt = (
        select(func.count(func.distinct(Complaint.complaint_id)))
        .select_from(Complaint)
        .join(Assignment, Assignment.complaint_id == Complaint.complaint_id)
        .where(Assignment.priority == PriorityLevel.HIGH)
    )
    if current_user.role == UserRole.CITIZEN:
        high_stmt = high_stmt.where(Complaint.citizen_id == current_user.user_id)
    elif current_user.role == UserRole.DEPARTMENT_OFFICER and dept_id is not None:
        high_stmt = high_stmt.where(Assignment.department_id == dept_id)
    high_count = (await db.scalar(high_stmt)) or 0

    assigned_stmt = select(func.count(func.distinct(Complaint.complaint_id))).select_from(Complaint).where(Complaint.status == ComplaintStatus.ASSIGNED)
    if current_user.role == UserRole.CITIZEN:
        assigned_stmt = assigned_stmt.where(Complaint.citizen_id == current_user.user_id)
    elif current_user.role == UserRole.DEPARTMENT_OFFICER and dept_id is not None:
        assigned_stmt = assigned_stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(Assignment.department_id == dept_id)
    assigned_count = (await db.scalar(assigned_stmt)) or 0

    from app.db.models.department import Department
    roads_stmt = (
        select(func.count(func.distinct(Complaint.complaint_id)))
        .select_from(Complaint)
        .join(Assignment, Assignment.complaint_id == Complaint.complaint_id)
        .join(Department, Department.department_id == Assignment.department_id)
        .where(Department.department_name.ilike("%Road%"))
    )
    if current_user.role == UserRole.CITIZEN:
        roads_stmt = roads_stmt.where(Complaint.citizen_id == current_user.user_id)
    elif current_user.role == UserRole.DEPARTMENT_OFFICER and dept_id is not None:
        roads_stmt = roads_stmt.where(Assignment.department_id == dept_id)

    roads_count = (await db.scalar(roads_stmt)) or 0

    resolution_rate_pct = round((resolved / total * 100), 2) if total else 0.0
    avg_resolution_days = None
    return Envelope(
        data={
            "total": int(total),
            "submitted": int(submitted),
            "assigned": int(assigned_count),
            "resolved": int(resolved),
            "inProgress": int(in_progress),
            "pending": int(pending),
            "newThisMonth": int(new_this_month),
            "high": int(high_count),
            "critical": int(critical),
            "overdue": int(overdue),
            "roadsDeptCount": int(roads_count),
            "resolutionRatePct": resolution_rate_pct,
            "avgResolutionDays": avg_resolution_days,
        }
    )






@router.get("/officer-dashboard-summary")
async def get_officer_dashboard_summary(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await ComplaintService(db).get_officer_dashboard_summary(requester=current_user)
    return Envelope(data=data)



@router.get("/by-docket/{docket_number:path}", response_model=Envelope[ComplaintResponse])
async def get_complaint_by_docket(
    docket_number: str, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await ComplaintService(db).get_complaint_by_docket(docket_number=docket_number, requester=current_user)
    return Envelope(data=data)


@router.get("/{complaint_id}/export")
@router.get("/{complaint_id}/pdf")
async def export_complaint_pdf(
    complaint_id: str, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    service = ComplaintService(db)
    content, content_type, filename = await service.export_complaint_pdf(identifier=complaint_id, requester=current_user)
    return Response(
        content=content, media_type=content_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/officer-dashboard-pdf")
async def export_officer_dashboard_pdf(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    service = ComplaintService(db)
    content, content_type, filename = await service.export_officer_dashboard_pdf(requester=current_user)
    return Response(
        content=content, media_type=content_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/export")
async def export_filtered_complaints(
    fmt: str = Query(default="pdf", alias="format"),
    status: ComplaintStatus | None = Query(default=None),
    category_id: int | None = Query(default=None, alias="categoryId"),
    ward: str | None = None,
    search: str | None = Query(default=None),
    department_id: int | None = Query(default=None, alias="departmentId"),
    department: str | None = Query(default=None),
    priority: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None, alias="dateFrom"),
    date_to: datetime | None = Query(default=None, alias="dateTo"),
    sla_status: str | None = Query(default=None, alias="slaStatus"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = ComplaintService(db)
    content, content_type, filename = await service.export_filtered_complaints(
        requester=current_user,
        status=status,
        category_id=category_id,
        ward=ward,
        search=search,
        department_id=department_id,
        department=department,
        priority=priority,
        date_from=date_from,
        date_to=date_to,
        sla_status=sla_status,
        fmt=fmt,
    )
    return Response(
        content=content,
        media_type=content_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )




@router.post("/{complaint_id}/assign", response_model=Envelope[ComplaintResponse], dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER, UserRole.ADMIN, UserRole.GOVERNMENT_ANALYST))])
async def assign_complaint(
    complaint_id: int,
    body: ComplaintAssignmentRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).assign_complaint(
        complaint_id=complaint_id,
        requester=current_user,
        body=body,
    )
    return Envelope(data=data)


@router.get("/{complaint_id}", response_model=Envelope[ComplaintResponse])

async def get_complaint(
    complaint_id: str, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    service = ComplaintService(db)
    clean = complaint_id.strip()
    if clean.isdigit():
        data = await service.get_complaint(complaint_id=int(clean), requester=current_user)
    else:
        data = await service.get_complaint_by_docket(docket_number=clean, requester=current_user)
    return Envelope(data=data)


@router.post("/{identifier}/generate-ai-summary", response_model=Envelope[ComplaintResponse])
async def generate_ai_summary(
    identifier: str, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    service = ComplaintService(db)
    data = await service.generate_ai_summary(identifier=identifier, requester=current_user)
    return Envelope(data=data)


@router.post("/{complaint_id}/flag")
async def flag_complaint(
    complaint_id: str,
    body: ComplaintFlagRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).flag_complaint(identifier=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.post("/{complaint_id}/feedback")
async def submit_governance_feedback(
    complaint_id: str,
    body: ComplaintGovernanceFeedbackRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).submit_governance_feedback(identifier=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.post("/{complaint_id}/escalate")
async def escalate_complaint(
    complaint_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).escalate_complaint(identifier=complaint_id, requester=current_user)
    return Envelope(data=data)



@router.put("/{complaint_id}", response_model=Envelope[ComplaintResponse])
async def replace_complaint(
    complaint_id: int,
    body: ComplaintUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).update_complaint(complaint_id=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.patch("/{complaint_id}/ward", response_model=Envelope[ComplaintResponse])
async def update_complaint_ward(
    complaint_id: str,
    body: ComplaintWardUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).update_complaint_ward(identifier=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.patch("/{complaint_id}", response_model=Envelope[ComplaintResponse])
async def update_complaint(
    complaint_id: int,
    body: ComplaintUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).update_complaint(complaint_id=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.get("/{complaint_id}/history", response_model=Envelope[list[ComplaintStatusHistoryItem]])
async def get_complaint_history(
    complaint_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await ComplaintService(db).get_history(complaint_id=complaint_id, requester=current_user)
    return Envelope(data=data)


@router.post(
    "/{complaint_id}/confirm",
    response_model=Envelope[ComplaintResponse],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def confirm_complaint(
    complaint_id: int,
    body: ComplaintConfirmRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Not in the documented API catalogue — added to close the
    SUBMITTED->CONFIRMED gap. See misc/gaps/assumption_tobe_takecared.md."""
    data = await ComplaintService(db).confirm(complaint_id=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.post("/{complaint_id}/reopen", status_code=status.HTTP_201_CREATED, response_model=Envelope[ComplaintResponse])
async def reopen_complaint(
    complaint_id: int,
    body: ComplaintReopenRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ComplaintService(db).reopen(complaint_id=complaint_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.post(
    "/{complaint_id}/close",
    response_model=Envelope[CloseComplaintResponseData],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def close_complaint(
    complaint_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await VerificationService(db).close_complaint(complaint_id=complaint_id, requester=current_user)
    return Envelope(data=data)

