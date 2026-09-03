from datetime import datetime
from pydantic import Field

from app.core.schemas import CamelModel
from app.db.enums import TenderStatus


class TenderCreateRequest(CamelModel):
    title: str = Field(min_length=3, max_length=255)
    category: str | None = None
    department_id: int | None = None
    budget_amount: float | None = Field(default=0, ge=0)
    status: TenderStatus | None = TenderStatus.PUBLISHED
    publish_date: datetime | None = None
    closing_date: datetime | None = None


class TenderResponse(CamelModel):
    tender_id: int
    title: str
    department_name: str = "N/A"
    budget_amount: float = 0.0
    status: str
    closing_date: str = "N/A"
    days_remaining: int = 0
    bidders_count: int = 0
    category: str = "N/A"
    ward: str = "N/A"
