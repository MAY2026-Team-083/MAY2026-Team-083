from datetime import datetime

from app.core.schemas import CamelModel
from app.db.enums import ExportFormat, Frequency, ReportType


class ReportCreateRequest(CamelModel):
    report_type: ReportType
    time_period: str
    export_format: ExportFormat
    department_id: int | None = None


class ReportResponse(CamelModel):
    report_id: int
    report_type: ReportType
    time_period: str | None
    export_format: ExportFormat | None
    generated_at: datetime
    # Generated synchronously (see misc/gaps/assumption_tobe_takecared.md — no
    # Celery/Redis job runner in this project), so this is always populated
    # immediately rather than polled for.
    download_url: str | None


class ReportScheduleCreateRequest(CamelModel):
    report_id: int
    frequency: Frequency
    enabled: bool = True


class ReportScheduleUpdateRequest(CamelModel):
    frequency: Frequency | None = None
    enabled: bool | None = None


class ReportScheduleResponse(CamelModel):
    schedule_id: int
    report_id: int
    frequency: Frequency
    next_run: datetime | None
    # `enabled` has no backing DB column (report_schedules only has next_run) —
    # derived as `next_run is not None`. See misc/gaps/assumption_tobe_takecared.md.
    enabled: bool


class CategoryCount(CamelModel):
    category_id: int
    count: int


class KpiDashboardResponseData(CamelModel):
    total_complaints: int
    resolved_this_period: int
    avg_resolution_days: float | None
    overdue_count: int
    by_category: list[CategoryCount]
