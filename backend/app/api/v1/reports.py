from datetime import datetime

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import ReportType, UserRole
from app.schemas.report import (
    CategoryCount,
    KpiDashboardResponseData,
    ReportCreateRequest,
    ReportJobCreateRequest,
    ReportJobResponse,
    ReportResponse,
    ReportScheduleCreateRequest,
    ReportScheduleResponse,
    ReportScheduleUpdateRequest,
)
from app.services.report_service import ReportService

router = APIRouter(tags=["reports"])


@router.post(
    "/reports",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[ReportResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def generate_report(
    body: ReportCreateRequest, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await ReportService(db).generate(requester=current_user, body=body)
    return Envelope(data=data)


@router.get("/reports/{report_id}", response_model=Envelope[ReportResponse])
async def get_report(
    report_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await ReportService(db).get(report_id=report_id, requester=current_user)
    return Envelope(data=data)


@router.get("/reports", response_model=ListEnvelope[ReportResponse])
async def list_reports(
    params: PageParams = Depends(page_params),
    report_type: ReportType | None = Query(default=None, alias="reportType"),
    date_from: datetime | None = Query(default=None, alias="dateFrom"),
    date_to: datetime | None = Query(default=None, alias="dateTo"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await ReportService(db).list(
        requester=current_user, params=params, report_type=report_type, date_from=date_from, date_to=date_to
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.get("/reports/{report_id}/export")
async def export_report(
    report_id: int,
    export_format: str | None = Query(default=None, alias="format"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    content, content_type, filename = await ReportService(db).export(
        report_id=report_id, requester=current_user, export_format=export_format
    )
    return Response(
        content=content, media_type=content_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.post(
    "/reports/{report_id}/jobs",
    status_code=status.HTTP_202_ACCEPTED,
    response_model=Envelope[ReportJobResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def create_report_job(
    report_id: int,
    body: ReportJobCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ReportService(db).create_job(
        report_id=report_id, requester=current_user, export_format=body.export_format
    )
    return Envelope(data=data)


@router.get(
    "/reports/jobs/{job_id}",
    response_model=Envelope[ReportJobResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def get_report_job_status(
    job_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ReportService(db).get_job_status(job_id=job_id, requester=current_user)
    return Envelope(data=data)


@router.get(
    "/reports/jobs/{job_id}/download",
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def download_report_job(
    job_id: str,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    content, content_type, filename = await ReportService(db).download_job_file(job_id=job_id, requester=current_user)
    return Response(
        content=content, media_type=content_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.post(
    "/report-schedules",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[ReportScheduleResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def create_report_schedule(body: ReportScheduleCreateRequest, db: AsyncSession = Depends(get_db)):
    data = await ReportService(db).create_schedule(body=body)
    return Envelope(data=data)


@router.get(
    "/report-schedules",
    response_model=Envelope[list[ReportScheduleResponse]],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def list_report_schedules(db: AsyncSession = Depends(get_db)):
    data = await ReportService(db).list_schedules()
    return Envelope(data=data)


@router.patch(
    "/report-schedules/{schedule_id}",
    response_model=Envelope[ReportScheduleResponse],
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def update_report_schedule(schedule_id: int, body: ReportScheduleUpdateRequest, db: AsyncSession = Depends(get_db)):
    data = await ReportService(db).update_schedule(schedule_id=schedule_id, body=body)
    return Envelope(data=data)


@router.delete(
    "/report-schedules/{schedule_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_roles(UserRole.GOVERNMENT_ANALYST))],
)
async def delete_report_schedule(schedule_id: int, db: AsyncSession = Depends(get_db)):
    await ReportService(db).delete_schedule(schedule_id=schedule_id)


@router.get("/dashboards/kpi", response_model=Envelope[KpiDashboardResponseData])
async def get_kpi_dashboard(
    department_id: int | None = Query(default=None, alias="departmentId"),
    date_from: datetime | None = Query(default=None, alias="dateFrom"),
    date_to: datetime | None = Query(default=None, alias="dateTo"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await ReportService(db).get_kpi_dashboard(
        requester=current_user, department_id=department_id, date_from=date_from, date_to=date_to
    )
    return Envelope(data=data)
