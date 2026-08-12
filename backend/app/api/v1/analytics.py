from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_db, require_roles
from app.core.schemas import Envelope
from app.db.enums import UserRole
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/kpis")
async def get_kpis(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_kpis(current_user)
    return Envelope(data=data)


@router.get("/complaint-volume")
async def get_complaint_volume(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_complaint_volume(current_user)
    return Envelope(data=data)


@router.get("/categories")
async def get_categories(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_categories(current_user)
    return Envelope(data=data)


@router.get("/departments")
async def get_departments(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_departments(current_user)
    return Envelope(data=data)


@router.get("/vendors")
async def get_vendors(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_vendors(current_user)
    return Envelope(data=data)


@router.get("/wards")
async def get_wards(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_wards(current_user)
    return Envelope(data=data)


@router.get("/sla")
async def get_sla(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_sla(current_user)
    return Envelope(data=data)


@router.get("/resolution-trend")
async def get_resolution_trend(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_resolution_trend(current_user)
    return Envelope(data=data)


@router.get("/escalations")
async def get_escalations(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_escalations(current_user)
    return Envelope(data=data)


@router.get("/insights")
async def get_insights(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_insights(current_user)
    return Envelope(data=data)


@router.get("/budget")
async def get_budget(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_budget(current_user)
    return Envelope(data=data)


@router.get("/revenue")
async def get_revenue(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_revenue(current_user)
    return Envelope(data=data)


@router.get("/forecast")
async def get_forecast(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_forecast(current_user)
    return Envelope(data=data)


@router.get("/map")
async def get_map(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_map(current_user)
    return Envelope(data=data)


@router.get("/projects")
async def get_projects(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_projects(current_user)
    return Envelope(data=data)


@router.get("/compare")
async def get_compare(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await AnalyticsService(db).get_compare(current_user)
    return Envelope(data=data)
