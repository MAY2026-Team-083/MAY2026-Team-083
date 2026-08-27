from datetime import datetime
from decimal import Decimal

from app.core.schemas import CamelModel
from app.db.enums import WorkStatus


class WorkOrderCreateRequest(CamelModel):
    execution_provider_id: int
    scheduled_date: datetime | None = None
    completion_deadline: datetime | None = None
    instructions: str | None = None


class WorkOrderUpdateRequest(CamelModel):
    work_status: WorkStatus | None = None
    scheduled_date: datetime | None = None


class WorkOrderResponse(CamelModel):
    work_order_id: int
    assignment_id: int
    execution_provider_id: int | None
    work_order_batch_id: int | None
    work_status: WorkStatus
    scheduled_date: datetime | None
    completion_deadline: datetime | None
    instructions: str | None
    completed_at: datetime | None
    docket_number: str | None = None
    title: str | None = None
    category: str | None = None
    description: str | None = None
    location: str | None = None
    complaint_id: int | None = None
    priority: str | None = None
    provider_name: str | None = None


class WorkOrderBatchCreateRequest(CamelModel):
    center_latitude: Decimal
    center_longitude: Decimal
    radius_meters: int
    planned_visit_date: datetime | None = None


class WorkOrderBatchResponse(CamelModel):
    batch_id: int
    center_latitude: Decimal | None
    center_longitude: Decimal | None
    radius_meters: int | None
    planned_visit_date: datetime | None
    work_orders: list[WorkOrderResponse] = []


class WorkOrderDashboardSummary(CamelModel):
    assigned: int = 0
    due_today: int = 0
    overdue: int = 0
    completed_this_week: int = 0
    total_all: int = 0
    avg_dispatch_days: float | None = None
    efficiency_pct: float = 100.0
    on_track_pct: float = 100.0
    queue_counts: dict[str, int] = {}
