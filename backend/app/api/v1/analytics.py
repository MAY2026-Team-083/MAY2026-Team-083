from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_db, require_roles
from app.core.schemas import Envelope
from app.db.enums import UserRole
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["analytics"])


def _filter_params(
    date_range: str | None = Query(default=None, alias="dateRange"),
    date_from: str | None = Query(default=None, alias="dateFrom"),
    date_to: str | None = Query(default=None, alias="dateTo"),
    department: str | None = Query(default=None),
    ward: str | None = Query(default=None),
    category: str | None = Query(default=None),
    priority: str | None = Query(default=None),
    status: str | None = Query(default=None),
    sla_status: str | None = Query(default=None, alias="slaStatus"),
    source: str | None = Query(default=None),
) -> dict:
    return {
        "date_range": date_range,
        "date_from": date_from,
        "date_to": date_to,
        "department": department,
        "ward": ward,
        "category": category,
        "priority": priority,
        "status": status,
        "sla_status": sla_status,
        "source": source,
    }


@router.get("/kpis", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_kpis(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_kpis(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/complaint-volume", dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER, UserRole.GOVERNMENT_ANALYST))])
async def get_complaint_volume(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_complaint_volume(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/categories", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_categories(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_categories(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/departments", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_departments(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_departments(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/vendors", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_vendors(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_vendors(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/wards", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_wards(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_wards(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/sla", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_sla(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_sla(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/resolution-trend", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_resolution_trend(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_resolution_trend(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/escalations", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_escalations(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_escalations(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/insights", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_insights(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_insights(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/budget", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_budget(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_budget(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/revenue", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_revenue(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_revenue(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/forecast", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_forecast(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_forecast(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/map", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_map(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_map(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/projects", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_projects(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_projects(current_user, filters=filters)
    return Envelope(data=data)


@router.get("/compare", dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))])
async def get_compare(
    filters: dict = Depends(_filter_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await AnalyticsService(db).get_compare(current_user, filters=filters)
    return Envelope(data=data)
