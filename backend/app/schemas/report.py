from datetime import datetime

from app.core.schemas import CamelModel
from app.db.enums import ExportFormat, Frequency, JobStatus, ReportType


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
    download_url: str | None


class ReportJobCreateRequest(CamelModel):
    export_format: ExportFormat = ExportFormat.CSV


class ReportJobResponse(CamelModel):
    job_id: str
    report_id: int
    export_format: ExportFormat
    status: JobStatus
    error_message: str | None = None
    created_at: datetime
    completed_at: datetime | None = None
    download_url: str | None = None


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
