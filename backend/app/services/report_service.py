from __future__ import annotations

import asyncio
import csv
import io
import logging
from datetime import datetime, timedelta
from pathlib import Path
import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.cache import dashboard_cache, invalidate_prefix
from app.core.config import _BACKEND_DIR
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationAppError
from app.core.security import utc_now_naive
from app.db.enums import ComplaintStatus, ExportFormat, Frequency, JobStatus, ReportType, UserRole
from app.db.models.complaint import Complaint
from app.db.models.report import Report, ReportJob, ReportSchedule
from app.repositories.report_repo import ReportRepository
from app.repositories.user_repo import UserRepository
from app.schemas.report import (
    CategoryCount,
    KpiDashboardResponseData,
    ReportCreateRequest,
    ReportJobResponse,
    ReportResponse,
    ReportScheduleCreateRequest,
    ReportScheduleResponse,
    ReportScheduleUpdateRequest,
)

logger = logging.getLogger(__name__)

_DEPARTMENT_SCOPED_REPORT_TYPES = {ReportType.DEPARTMENT_PERFORMANCE, ReportType.SLA_COMPLIANCE}

_FREQUENCY_DAYS = {
    Frequency.DAILY: 1,
    Frequency.WEEKLY: 7,
    Frequency.MONTHLY: 30,
    Frequency.QUARTERLY: 90,
}


def _parse_export_format(fmt: str | ExportFormat | None) -> ExportFormat:
    if fmt is None:
        return ExportFormat.CSV
    if isinstance(fmt, ExportFormat):
        return fmt
    val = str(fmt).strip().upper()
    try:
        return ExportFormat(val)
    except ValueError:
        raise ValidationAppError(f"Unsupported export format: '{fmt}'. Supported formats: CSV, PDF, XLSX.")


def _render_csv(report: Report, rows: list[list[str]]) -> tuple[bytes, str, str]:
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["reportId", "reportType", "timePeriod", "exportFormat", "generatedAt"])
    for row in rows:
        writer.writerow(row)
    return buffer.getvalue().encode("utf-8"), "text/csv", f"report-{report.report_id}.csv"


def _render_pdf(report: Report, rows: list[list[str]]) -> tuple[bytes, str, str]:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, leftMargin=36, rightMargin=36, topMargin=36, bottomMargin=36)
    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph(f"<b>CivicSaathi Executive Report #{report.report_id}</b>", styles["Heading1"]))
    story.append(Spacer(1, 10))
    story.append(
        Paragraph(
            f"<b>Type:</b> {report.report_type.value} &nbsp;|&nbsp; "
            f"<b>Period:</b> {report.time_period or 'N/A'} &nbsp;|&nbsp; "
            f"<b>Generated:</b> {report.created_at}",
            styles["Normal"],
        )
    )
    story.append(Spacer(1, 15))

    table_data = [["Report ID", "Report Type", "Time Period", "Export Format", "Generated At"]]
    for row in rows:
        table_data.append(row)

    t = Table(table_data)
    t.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 10),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
                ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#F3F4F6")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ]
        )
    )
    story.append(t)

    doc.build(story)
    return buffer.getvalue(), "application/pdf", f"report-{report.report_id}.pdf"


def _render_xlsx(report: Report, rows: list[list[str]]) -> tuple[bytes, str, str]:
    import openpyxl
    from openpyxl.styles import Font, PatternFill

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Report Summary"

    headers = ["reportId", "reportType", "timePeriod", "exportFormat", "generatedAt"]
    ws.append(headers)

    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.font = header_font
        cell.fill = header_fill

    for row in rows:
        ws.append(row)

    for col in ws.columns:
        max_len = max(len(str(cell.value or "")) for cell in col)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws.column_dimensions[col_letter].width = max(max_len + 4, 14)

    buffer = io.BytesIO()
    wb.save(buffer)
    return (
        buffer.getvalue(),
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        f"report-{report.report_id}.xlsx",
    )


def _render_format(report: Report, fmt: ExportFormat, rows: list[list[str]]) -> tuple[bytes, str, str]:
    if fmt == ExportFormat.PDF:
        return _render_pdf(report, rows)
    elif fmt == ExportFormat.XLSX:
        return _render_xlsx(report, rows)
    else:
        return _render_csv(report, rows)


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


def _to_job_response(job: ReportJob) -> ReportJobResponse:
    download_url = f"/api/v1/reports/jobs/{job.job_id}/download" if job.status == JobStatus.COMPLETED else None
    return ReportJobResponse(
        job_id=job.job_id,
        report_id=job.report_id,
        export_format=job.export_format,
        status=job.status,
        error_message=job.error_message,
        created_at=job.created_at,
        completed_at=job.completed_at,
        download_url=download_url,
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

        export_fmt = _parse_export_format(body.export_format)

        report = Report(
            generated_by=requester.user_id,
            report_type=body.report_type,
            time_period=body.time_period,
            export_format=export_fmt,
        )
        self.reports.add(report)
        await self.reports.commit()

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

    async def export(
        self, *, report_id: int, requester: CurrentUser, export_format: str | ExportFormat | None = None
    ) -> tuple[bytes, str, str]:
        """Returns (content_bytes, content_type, filename) for CSV, PDF, or XLSX format."""
        if await self.users.get_analyst(requester.user_id) is None:
            raise ForbiddenError("Only a government analyst can export reports.")
        report = await self.reports.get_by_id(report_id)
        if report is None:
            raise NotFoundError("Report not found.")

        fmt = _parse_export_format(export_format) if export_format is not None else (report.export_format or ExportFormat.CSV)
        rows = [
            [
                str(report.report_id),
                report.report_type.value,
                str(report.time_period or ""),
                fmt.value,
                str(report.created_at),
            ]
        ]
        return _render_format(report, fmt, rows)

    async def create_job(
        self, *, report_id: int, requester: CurrentUser, export_format: str | ExportFormat
    ) -> ReportJobResponse:
        if await self.users.get_analyst(requester.user_id) is None:
            raise ForbiddenError("Only a government analyst can create report jobs.")
        report = await self.reports.get_by_id(report_id)
        if report is None:
            raise NotFoundError("Report not found.")

        fmt = _parse_export_format(export_format)
        job_id = str(uuid.uuid4())

        job = ReportJob(
            job_id=job_id,
            report_id=report_id,
            requester_user_id=requester.user_id,
            export_format=fmt,
            status=JobStatus.PENDING,
        )
        self.reports.add_job(job)
        await self.reports.commit()

        # Background processing task
        asyncio.create_task(self._process_job(job_id=job_id))

        return _to_job_response(job)

    async def _process_job(self, job_id: str) -> None:
        from app.db.session import AsyncSessionLocal

        async with AsyncSessionLocal() as db:
            repo = ReportRepository(db)
            job = await repo.get_job_by_id(job_id)
            if job is None:
                return

            try:
                job.status = JobStatus.PROCESSING
                await db.commit()

                report = await repo.get_by_id(job.report_id)
                if report is None:
                    job.status = JobStatus.FAILED
                    job.error_message = "Associated report not found."
                    job.completed_at = utc_now_naive()
                    await db.commit()
                    return

                rows = [
                    [
                        str(report.report_id),
                        report.report_type.value,
                        str(report.time_period or ""),
                        job.export_format.value,
                        str(report.created_at),
                    ]
                ]
                content, content_type, filename = _render_format(report, job.export_format, rows)

                reports_dir = _BACKEND_DIR / "var" / "reports"
                reports_dir.mkdir(parents=True, exist_ok=True)
                file_path = reports_dir / f"{job_id}.{job.export_format.value.lower()}"

                with open(file_path, "wb") as f:
                    f.write(content)

                job.status = JobStatus.COMPLETED
                job.file_path = str(file_path)
                job.completed_at = utc_now_naive()
                await db.commit()

            except Exception as e:
                logger.error(f"Error processing report job {job_id}: {e}")
                job.status = JobStatus.FAILED
                job.error_message = "Report generation failed during processing."
                job.completed_at = utc_now_naive()
                await db.commit()

    async def get_job_status(self, *, job_id: str, requester: CurrentUser) -> ReportJobResponse:
        if await self.users.get_analyst(requester.user_id) is None:
            raise ForbiddenError("Only a government analyst can view report jobs.")
        job = await self.reports.get_job_by_id(job_id)
        if job is None:
            raise NotFoundError("Report job not found.")
        if job.requester_user_id != requester.user_id:
            raise ForbiddenError("Not authorized to view this report job.")
        return _to_job_response(job)

    async def download_job_file(self, *, job_id: str, requester: CurrentUser) -> tuple[bytes, str, str]:
        if await self.users.get_analyst(requester.user_id) is None:
            raise ForbiddenError("Only a government analyst can download report files.")
        job = await self.reports.get_job_by_id(job_id)
        if job is None:
            raise NotFoundError("Report job not found.")
        if job.requester_user_id != requester.user_id:
            raise ForbiddenError("Not authorized to download this report job.")
        if job.status != JobStatus.COMPLETED:
            raise ConflictError(f"Report job status is '{job.status.value}', not COMPLETED.")

        report = await self.reports.get_by_id(job.report_id)
        if report is None:
            raise NotFoundError("Associated report not found.")

        rows = [
            [
                str(report.report_id),
                report.report_type.value,
                str(report.time_period or ""),
                job.export_format.value,
                str(report.created_at),
            ]
        ]

        if job.file_path and Path(job.file_path).exists():
            ext = job.export_format.value.lower()
            content_types = {
                "csv": "text/csv",
                "pdf": "application/pdf",
                "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            }
            content_type = content_types.get(ext, "application/octet-stream")
            filename = f"report-{job.report_id}.{ext}"
            with open(job.file_path, "rb") as f:
                content = f.read()
            return content, content_type, filename

        return _render_format(report, job.export_format, rows)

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
            .select_from(subq)
            .join(SLAPolicy, SLAPolicy.category_id == subq.c.category_id)
            .where(
                subq.c.status.notin_([ComplaintStatus.CLOSED, ComplaintStatus.REJECTED]),
                func.extract("epoch", utc_now_naive() - subq.c.submission_date) / 86400.0 > SLAPolicy.threshold_days,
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
