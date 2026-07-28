from datetime import datetime

from pydantic import Field

from app.core.schemas import CamelModel
from app.db.enums import ComplaintStatus, FinalDecision


class VerificationResponse(CamelModel):
    verification_id: int
    work_order_id: int | None
    complaint_id: int
    before_evidence_id: int | None
    after_evidence_id: int | None
    final_decision: FinalDecision
    decided_by: int | None
    decided_at: datetime | None
    created_at: datetime


class VerifyRequest(CamelModel):
    remarks: str | None = None


class ReturnWorkOrderRequest(CamelModel):
    remarks: str = Field(min_length=1)


class CloseComplaintResponseData(CamelModel):
    complaint_id: int
    status: ComplaintStatus
    resolution_date: datetime | None
