from datetime import datetime
from decimal import Decimal

from pydantic import Field

from app.core.schemas import CamelModel
from app.db.enums import ComplaintStatus
from app.schemas.location import LocationInput


class CategoryResponse(CamelModel):
    category_id: int
    category_name: str


class CategoryCreateRequest(CamelModel):
    category_name: str = Field(min_length=1)


class ComplaintCreateRequest(CamelModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=5000)
    category_id: int | None = None
    location: LocationInput


class ComplaintUpdateRequest(CamelModel):
    title: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    category_id: int | None = None


class ComplaintConfirmRequest(CamelModel):
    category_id: int | None = None
    remarks: str | None = None


class ComplaintReopenRequest(CamelModel):
    remarks: str | None = None


class ComplaintResponse(CamelModel):
    complaint_id: int
    docket_number: str
    parent_ticket_number: str | None
    citizen_id: int
    category_id: int | None
    ai_recommended_category: int | None = None
    ai_category_confidence: Decimal | float | None = None
    title: str | None
    description: str | None
    status: ComplaintStatus
    submission_date: datetime
    resolution_date: datetime | None
    category: str | None = None
    location: str | None = None
    ward: str | None = None


class ComplaintStatusHistoryItem(CamelModel):
    history_id: int
    old_status: ComplaintStatus | None
    new_status: ComplaintStatus
    remarks: str | None
    updated_by: int
    updated_at: datetime
