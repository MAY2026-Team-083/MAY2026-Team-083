from __future__ import annotations

import csv
import io
from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.cache import dashboard_cache, invalidate_prefix
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError
from app.core.security import utc_now_naive
from app.db.enums import ComplaintStatus, Frequency, ReportType, UserRole
from app.db.models.complaint import Complaint
from app.db.models.report import Report, ReportSchedule
from app.repositories.report_repo import ReportRepository
from app.repositories.user_repo import UserRepository
from app.schemas.report import (
    CategoryCount,
    KpiDashboardResponseData,
    ReportCreateRequest,
    ReportResponse,
    ReportScheduleCreateRequest,
    ReportScheduleResponse,
    ReportScheduleUpdateRequest,
)

# Department officers can generate their own-department reports per the docs,
# but `reports.generated_by` is a NOT NULL FK to government_analysts — an
# officer has no government_analysts row, so the live schema cannot actually
# record an officer-generated report. GOVERNMENT_ANALYST-only for the
# persisted /reports flow is the schema-consistent reading; see
# misc/gaps/assumption_tobe_takecared.md. GET /dashboards/kpi is unaffected
# (computed on read, nothing to persist) and does support officers.
_DEPARTMENT_SCOPED_REPORT_TYPES = {ReportType.DEPARTMENT_PERFORMANCE, ReportType.SLA_COMPLIANCE}

_FREQUENCY_DAYS = {
    Frequency.DAILY: 1,
    Frequency.WEEKLY: 7,
    Frequency.MONTHLY: 30,
    Frequency.QUARTERLY: 90,
}


def _to_response(report: Report, *, download_url: str | None) -> ReportResponse:
    return ReportResponse(
        report_id=report.report_id,
        report_type=report.report_type,
        time_period=report.time_period,
        export_format=report.export_format,
        generated_at=report.created_at,
        download_url=download_url,
    )


def _to_schedule_response(schedule: ReportSchedule) -> ReportScheduleResponse:
    return ReportScheduleResponse(
        schedule_id=schedule.schedule_id,
        report_id=schedule.report_id,
        frequency=schedule.frequency,
        next_run=schedule.next_run,
        enabled=schedule.next_run is not None,
    )


class ReportService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.reports = ReportRepository(db)
        self.users = UserRepository(db)

    async def generate(self, *, requester: CurrentUser, body: ReportCreateRequest) -> ReportResponse:
        analyst = await self.users.get_analyst(requester.user_id)
        if analyst is None:
            raise ForbiddenError(
                "Only a government analyst can generate reports (reports.generated_by requires a "
                "government_analysts row — see misc/gaps/assumption_tobe_takecared.md)."
            )

        report = Report(
            generated_by=requester.user_id,
            report_type=body.report_type,
            time_period=body.time_period,
            export_format=body.export_format,
        )
        self.reports.add(report)
        await self.reports.commit()

        # Generated synchronously — no Celery/Redis job runner in this
        # project (see misc/gaps/assumption_tobe_takecared.md).
        download_url = f"/api/v1/reports/{report.report_id}/export"
        return _to_response(report, download_url=download_url)

    async def get(self, *, report_id: int, requester: CurrentUser) -> ReportResponse:
        if await self.users.get_analyst(requester.user_id) is None:
            raise ForbiddenError("Only a government analyst can view generated reports.")
        report = await self.reports.get_by_id(report_id)
        if report is None:
            raise NotFoundError("Report not found.")
        return _to_response(report, download_url=f"/api/v1/reports/{report.report_id}/export")

    async def list(
        self, *, requester: CurrentUser, params: PageParams, report_type: ReportType | None, date_from, date_to
    ) -> tuple[list[ReportResponse], int]:
        if await self.users.get_analyst(requester.user_id) is None:
            raise ForbiddenError("Only a government analyst can list generated reports.")
        items, total = await self.reports.list(params, report_type=report_type, date_from=date_from, date_to=date_to)
        return [_to_response(r, download_url=f"/api/v1/reports/{r.report_id}/export") for r in items], total

    async def export(self, *, report_id: int, requester: CurrentUser) -> tuple[bytes, str, str]:
        """Returns (content, content_type, filename). Only CSV rendering is
        actually implemented (stdlib `csv`, no extra dependency) — PDF/XLSX
        rendering needs a templating/rendering library not included in this
        build, so all formats currently export the same CSV summary. See
        misc/gaps/assumption_tobe_takecared.md."""
        if await self.users.get_analyst(requester.user_id) is None:
            raise ForbiddenError("Only a government analyst can export reports.")
        report = await self.reports.get_by_id(report_id)
        if report is None:
            raise NotFoundError("Report not found.")

        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(["reportId", "reportType", "timePeriod", "exportFormat", "generatedAt"])
        writer.writerow(
            [report.report_id, report.report_type.value, report.time_period, report.export_format, report.created_at]
        )
        return buffer.getvalue().encode("utf-8"), "text/csv", f"report-{report_id}.csv"

    async def create_schedule(self, *, body: ReportScheduleCreateRequest) -> ReportScheduleResponse:
        if await self.reports.get_by_id(body.report_id) is None:
            raise NotFoundError("Report not found.")
        next_run = (
            utc_now_naive() + timedelta(days=_FREQUENCY_DAYS.get(body.frequency, 7)) if body.enabled else None
        )
        schedule = ReportSchedule(report_id=body.report_id, frequency=body.frequency, next_run=next_run)
        self.reports.add_schedule(schedule)
        await self.reports.commit()
        return _to_schedule_response(schedule)

    async def list_schedules(self) -> list[ReportScheduleResponse]:
        schedules = await self.reports.list_schedules()
        return [_to_schedule_response(s) for s in schedules]

    async def update_schedule(self, *, schedule_id: int, body: ReportScheduleUpdateRequest) -> ReportScheduleResponse:
        schedule = await self.reports.get_schedule(schedule_id)
        if schedule is None:
            raise NotFoundError("Report schedule not found.")

        if body.frequency is not None:
            schedule.frequency = body.frequency
        if body.enabled is not None:
            schedule.next_run = (
                utc_now_naive() + timedelta(days=_FREQUENCY_DAYS.get(schedule.frequency, 7)) if body.enabled else None
            )

        await self.reports.commit()
        return _to_schedule_response(schedule)

    async def delete_schedule(self, *, schedule_id: int) -> None:
        schedule = await self.reports.get_schedule(schedule_id)
        if schedule is None:
            raise NotFoundError("Report schedule not found.")
        await self.reports.delete_schedule(schedule)
        await self.db.commit()

    async def get_kpi_dashboard(
        self,
        *,
        requester: CurrentUser,
        department_id: int | None,
        date_from: datetime | None,
        date_to: datetime | None,
    ) -> KpiDashboardResponseData:
        if requester.role == UserRole.DEPARTMENT_OFFICER:
            officer = await self.users.get_officer(requester.user_id)
            department_id = officer.department_id if officer else None

        cache_key = f"kpi:{department_id}:{date_from}:{date_to}"
        if cache_key in dashboard_cache:
            return dashboard_cache[cache_key]

        stmt = select(Complaint)
        if department_id is not None:
            from app.db.models.assignment import Assignment

            stmt = stmt.join(Assignment, Assignment.complaint_id == Complaint.complaint_id).where(
                Assignment.department_id == department_id
            )
        if date_from is not None:
            stmt = stmt.where(Complaint.submission_date >= date_from)
        if date_to is not None:
            stmt = stmt.where(Complaint.submission_date <= date_to)

        # Subquery + `.c.<column>` access below (rather than referencing
        # `Complaint.<column>` directly alongside `select_from(subq)`) avoids
        # accidentally cross-joining the `complaints` table back in.
        subq = stmt.subquery()

        total_complaints = await self.db.scalar(select(func.count()).select_from(subq))

        resolved_this_period = await self.db.scalar(
            select(func.count())
            .select_from(subq)
            .where(subq.c.status.in_([ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED]))
        )

        avg_resolution_days = await self.db.scalar(
            select(func.avg(func.extract("epoch", subq.c.resolution_date - subq.c.submission_date) / 86400.0))
        )

        from app.db.models.policy import SLAPolicy

        overdue_count = await self.db.scalar(
            select(func.count())
            .select_from(Complaint)
            .join(SLAPolicy, SLAPolicy.category_id == Complaint.category_id)
            .where(
                Complaint.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.REJECTED]),
                func.extract("epoch", utc_now_naive() - Complaint.submission_date) / 86400.0 > SLAPolicy.threshold_days,
            )
        )

        by_category_rows = await self.db.execute(
            select(subq.c.category_id, func.count()).group_by(subq.c.category_id)
        )
        by_category = [
            CategoryCount(category_id=row[0], count=row[1]) for row in by_category_rows.all() if row[0] is not None
        ]

        result = KpiDashboardResponseData(
            total_complaints=int(total_complaints or 0),
            resolved_this_period=int(resolved_this_period or 0),
            avg_resolution_days=float(avg_resolution_days) if avg_resolution_days is not None else None,
            overdue_count=int(overdue_count or 0),
            by_category=by_category,
        )
        dashboard_cache[cache_key] = result
        return result
