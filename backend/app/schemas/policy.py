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
    category_id: int
    threshold_days: int
    recurrence_count: int
    recurrence_window_days: int
    created_by: int | None
    created_at: datetime


class OverdueComplaintItem(CamelModel):
    complaint_id: int
    docket_number: str
    days_open: int
    threshold_days: int


class ChronicComplaintItem(CamelModel):
    root_docket_number: str
    occurrence_count: int
    window_days: int
