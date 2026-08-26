from datetime import datetime

from app.core.schemas import CamelModel


class SLAPolicyCreateRequest(CamelModel):
    category_id: int
    threshold_days: int
    recurrence_count: int = 3
    recurrence_window_days: int = 180


class SLAPolicyUpdateRequest(CamelModel):
    threshold_days: int | None = None
    recurrence_count: int | None = None
    recurrence_window_days: int | None = None


class SLAPolicyResponse(CamelModel):
    policy_id: int
    category_id: int | None = None
    department_id: int | None = None
    issue_type_id: int | None = None
    priority: str | None = None
    response_target_hours: float | None = 24.0
    resolution_target_hours: float | None = 72.0
    escalation_threshold_pct: float | None = 80.0
    is_business_hours: bool = False
    is_active: bool = True
    threshold_days: int | None = 3
    recurrence_count: int = 3
    recurrence_window_days: int = 180
    created_by: int | None = None
    created_at: datetime
    category_name: str | None = None
    department_name: str | None = None



class OverdueComplaintItem(CamelModel):
    complaint_id: int
    docket_number: str
    days_open: int
    threshold_days: int


class ChronicComplaintItem(CamelModel):
    root_docket_number: str
    occurrence_count: int
    window_days: int
