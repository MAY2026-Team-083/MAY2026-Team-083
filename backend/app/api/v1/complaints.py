from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import ComplaintStatus, UserRole
from app.db.models.complaint import Complaint
from app.schemas.complaint import (
    ComplaintConfirmRequest,
    ComplaintCreateRequest,
    ComplaintReopenRequest,
    ComplaintResponse,
    ComplaintStatusHistoryItem,
    ComplaintUpdateRequest,
)
from app.schemas.verification import CloseComplaintResponseData
from app.services.complaint_service import ComplaintService
from app.services.verification_service import VerificationService

router = APIRouter(prefix="/complaints", tags=["complaints"])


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
    city: str | None = None,
    citizen_id: int | None = Query(default=None, alias="citizenId"),
    department_id: int | None = Query(default=None, alias="departmentId"),
    date_from: datetime | None = Query(default=None, alias="dateFrom"),
    date_to: datetime | None = Query(default=None, alias="dateTo"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await ComplaintService(db).list_complaints(
        requester=current_user,
        params=params,
        status=status_filter,
        category_id=category_id,
        ward=ward,
        city=city,
        citizen_id=citizen_id,
        department_id=department_id,
        date_from=date_from,
        date_to=date_to,
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.get("/my", response_model=ListEnvelope[ComplaintResponse], dependencies=[Depends(require_roles(UserRole.CITIZEN))])
async def list_my_complaints(
    params: PageParams = Depends(page_params),
    status_filter: ComplaintStatus | None = Query(default=None, alias="status"),
    category_id: int | None = Query(default=None, alias="categoryId"),
    ward: str | None = None,
    city: str | None = None,
    date_from: datetime | None = Query(default=None, alias="dateFrom"),
    date_to: datetime | None = Query(default=None, alias="dateTo"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await ComplaintService(db).list_complaints(
        requester=current_user,
        params=params,
        status=status_filter,
        category_id=category_id,
        ward=ward,
        city=city,
        citizen_id=current_user.user_id,
        department_id=None,
        date_from=date_from,
        date_to=date_to,
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.get("/dashboard-summary")
async def get_complaint_dashboard_summary(
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from app.db.models.complaint import ComplaintLocation
    from app.repositories.user_repo import UserRepository
    from app.services.weather_service import WeatherService

    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0).replace(tzinfo=None)

    stmt = select(
        func.count().label("total"),
        func.count()
        .filter(
            Complaint.status.in_([ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED])
        )
        .label("resolved"),
        func.count()
        .filter(
            Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.ASSIGNED])
        )
        .label("pending"),
        func.count().filter(Complaint.status == ComplaintStatus.IN_PROGRESS).label("in_progress"),
        func.count().filter(Complaint.submission_date >= start_of_month).label("new_this_month"),
    ).select_from(Complaint)

    row = (await db.execute(stmt)).one()
    total, resolved, pending, in_progress, new_this_month = (
        row.total or 0,
        row.resolved or 0,
        row.pending or 0,
        row.in_progress or 0,
        row.new_this_month or 0,
    )

    resolution_rate_pct = round((resolved / total * 100), 2) if total else 0.0
    avg_resolution_days = None

    # Retrieve citizen location & weather
    city = None
    state = None
    ward = None
    cit_lat = None
    cit_lng = None

    if current_user.role == UserRole.CITIZEN:
        citizen = await UserRepository(db).get_citizen(current_user.user_id)
        if citizen:
            city = citizen.city
            state = citizen.state
            ward = citizen.ward
            if citizen.latitude is not None:
                cit_lat = float(citizen.latitude)
            if citizen.longitude is not None:
                cit_lng = float(citizen.longitude)

    # Determine coordinates for weather lookup
    weather_lat = latitude if latitude is not None else cit_lat
    weather_lng = longitude if longitude is not None else cit_lng

    weather_data = None
    if weather_lat is not None and weather_lng is not None:
        weather_data = await WeatherService.get_current_weather(weather_lat, weather_lng)

    # Active complaints count in area (filtered by city if available, otherwise active count)
    if city:
        active_stmt = (
            select(func.count(Complaint.complaint_id))
            .join(ComplaintLocation, Complaint.complaint_id == ComplaintLocation.complaint_id, isouter=True)
            .filter(
                Complaint.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.ASSIGNED]),
                ComplaintLocation.city == city
            )
        )
        active_in_area = (await db.execute(active_stmt)).scalar() or 0
    else:
        active_in_area = int(pending)

    return Envelope(
        data={
            "total": int(total),
            "resolved": int(resolved),
            "inProgress": int(in_progress),
            "pending": int(pending),
            "newThisMonth": int(new_this_month),
            "resolutionRatePct": resolution_rate_pct,
            "avgResolutionDays": avg_resolution_days,
            "activeInArea": int(active_in_area),
            "location": {
                "city": city,
                "state": state,
                "ward": ward,
                "latitude": cit_lat,
                "longitude": cit_lng,
            },
            "weather": weather_data,
        }
    )


@router.get("/officer-dashboard-summary")
async def get_officer_dashboard_summary(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    from app.core.security import utc_now_naive
    from app.db.models.assignment import Assignment
    from app.db.models.policy import SLAPolicy
    from app.repositories.user_repo import UserRepository

    department_id = None
    if current_user.role == UserRole.DEPARTMENT_OFFICER:
        officer = await UserRepository(db).get_officer(current_user.user_id)
        if officer:
            department_id = officer.department_id

    stmt = select(Complaint)
    if department_id is not None:
        stmt = stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(
            Assignment.department_id == department_id
        )
    subq = stmt.subquery()

    pending = await db.scalar(
        select(func.count())
        .select_from(subq)
        .where(subq.c.status.in_([ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.ASSIGNED]))
    ) or 0

    overdue_sla = await db.scalar(
        select(func.count())
        .select_from(subq)
        .join(SLAPolicy, SLAPolicy.category_id == subq.c.category_id)
        .where(
            subq.c.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.REJECTED]),
            func.extract("epoch", utc_now_naive() - subq.c.submission_date) / 86400.0 > SLAPolicy.threshold_days,
        )
    ) or 0

    avg_resolution_days = await db.scalar(
        select(func.avg(func.extract("epoch", subq.c.resolution_date - subq.c.submission_date) / 86400.0))
    )

    return Envelope(
        data={
            "pendingComplaints": int(pending),
            "pendingTrend": "+0%",
            "overdueSla": int(overdue_sla),
            "avgResolutionDays": float(avg_resolution_days) if avg_resolution_days is not None else None,
            "deptWorkloadPct": 0,
        }
    )


@router.get("/{complaint_id}", response_model=Envelope[ComplaintResponse])
async def get_complaint(
    complaint_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await ComplaintService(db).get_complaint(complaint_id=complaint_id, requester=current_user)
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

