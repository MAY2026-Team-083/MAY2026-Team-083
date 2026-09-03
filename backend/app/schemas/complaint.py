from datetime import datetime
from decimal import Decimal
import re
from pydantic import Field, field_validator

from app.core.schemas import CamelModel
from app.db.enums import ComplaintStatus
from app.schemas.location import LocationInput


def validate_meaningful_text(v: str, field_name: str, min_len: int, max_len: int) -> str:
    if not isinstance(v, str):
        raise ValueError(f"{field_name} must be text.")

    trimmed = v.strip()
    if not trimmed:
        raise ValueError(f"{field_name} cannot be empty or whitespace only.")

    if len(trimmed) < min_len:
        raise ValueError(f"{field_name} must be at least {min_len} characters long.")

    if len(trimmed) > max_len:
        raise ValueError(f"{field_name} cannot exceed {max_len} characters.")

    # Must contain at least one alphabetic letter (rejects numbers-only, symbols-only, whitespace-only)
    if not any(c.isalpha() for c in trimmed):
        raise ValueError(f"{field_name} must contain meaningful text with letters.")

    # Reject strings composed entirely of a single repeated character (e.g. "aaaaaaa", "!!!!!!", "......")
    if len(trimmed) >= 3 and len(set(trimmed.lower())) == 1:
        raise ValueError(f"Please provide a meaningful {field_name.lower()} without excessive repeated characters.")

    # Reject 5+ consecutive identical punctuation/symbol characters
    if re.search(r'([!@#$%^&*()_+=\-\[\]{}|;:\'",.<>/?\\~`])\1{4,}', trimmed):
        raise ValueError(f"{field_name} contains excessive repeated symbols.")

    return trimmed


class CategoryResponse(CamelModel):
    category_id: int
    category_name: str


class IssueTypeResponse(CamelModel):
    issue_type_id: int
    category_id: int
    issue_name: str
    description: str | None = None
    is_active: bool = True
    display_order: int = 0


class CategoryCreateRequest(CamelModel):
    category_name: str = Field(min_length=1)


class ComplaintCreateRequest(CamelModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    category_id: int | None = None
    issue_type_id: int | None = None
    location: LocationInput

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str) -> str:
        return validate_meaningful_text(v, "Title", min_len=5, max_len=200)

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        return validate_meaningful_text(v, "Description", min_len=10, max_len=5000)


class ComplaintUpdateRequest(CamelModel):
    title: str | None = Field(default=None, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    category_id: int | None = None
    issue_type_id: int | None = None
    ward_id: int | None = None
    ward: str | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return validate_meaningful_text(v, "Title", min_len=5, max_len=200)

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str | None) -> str | None:
        if v is None:
            return None
        return validate_meaningful_text(v, "Description", min_len=10, max_len=5000)


class ComplaintWardUpdateRequest(CamelModel):
    ward_id: int

    @field_validator("ward_id")
    @classmethod
    def validate_ward_id(cls, v: int) -> int:
        if v is None or v <= 0:
            raise ValueError("A valid municipal ward ID is required.")
        return v


class ComplaintConfirmRequest(CamelModel):
    category_id: int | None = None
    remarks: str | None = None
    ward_id: int | None = None
    ward: str | None = None


class ComplaintReopenRequest(CamelModel):
    remarks: str | None = None


class ComplaintResponse(CamelModel):
    complaint_id: int
    docket_number: str
    parent_ticket_number: str | None
    citizen_id: int
    citizen_name: str | None = None
    citizen_phone: str | None = None
    category_id: int | None

    issue_type_id: int | None = None
    ai_recommended_category: int | None = None
    ai_category_confidence: Decimal | float | None = None
    title: str | None
    description: str | None
    status: ComplaintStatus
    submission_date: datetime
    resolution_date: datetime | None
    category: str | None = None
    issue_type: str | None = None
    location: str | None = None
    landmark: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    district: str | None = None
    ward_id: int | None = None
    ward: str | None = None
    priority: str | None = None
    updated_at: datetime | None = None
    reinforcement_count: int = 0
    department_name: str | None = None
    department_phone: str | None = None
    officer_name: str | None = None
    officer_employee_id: str | None = None
    officer_designation: str | None = None
    officer_ward: str | None = None
    contractor_name: str | None = None
    contractor_phone: str | None = None
    execution_provider_id: int | None = None
    provider_type: str | None = None
    assignment_id: int | None = None


    work_order_number: str | None = None
    work_order_status: str | None = None
    sla_target_hours: int | float | None = None


    sla_deadline: datetime | None = None
    sla_elapsed_hours: float | None = None
    sla_remaining_hours: float | None = None
    sla_health: str | None = None
    is_field_executable: bool = True
    requires_assignment: bool = False

    sla_elapsed_pct: float | None = None
    sla_health: str | None = None

    response_target_hours: float | None = None
    response_deadline: datetime | None = None
    response_remaining_hours: float | None = None
    response_sla_health: str | None = None

    resolution_target_hours: float | None = None
    resolution_deadline: datetime | None = None
    resolution_remaining_hours: float | None = None
    resolution_sla_health: str | None = None
    sla_policy_name: str | None = None

    is_escalated: bool = False
    escalated_at: datetime | None = None
    escalation_reason: str | None = None

    ai_summary: str | None = None

    ai_verified: bool = False
    user_feedback_status: "UserFeedbackStatus | None" = None



class UserFeedbackStatus(CamelModel):
    has_flagged: bool = False
    flag_category: str | None = None
    governance_feedback: str | None = None
    governance_reason: str | None = None


class ComplaintStatusHistoryItem(CamelModel):
    history_id: int
    old_status: ComplaintStatus | None
    new_status: ComplaintStatus
    remarks: str | None
    updated_by: int
    actor_name: str | None = None
    actor_role: str | None = None
    updated_at: datetime


class ComplaintDuplicateCheckRequest(CamelModel):
    category_id: int
    issue_type_id: int
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    title: str | None = None
    description: str | None = None


class CandidateDuplicateItem(CamelModel):
    complaint_id: int
    docket_number: str
    distance_meters: float
    category_match: bool
    issue_type_match: bool
    similarity_score: float | None = None
    status: str
    confidence: str
    recommendation: str
    reason: str
    title: str | None = None
    description: str | None = None
    submission_date: str | None = None
    reinforcement_count: int = 0


class ComplaintDuplicateCheckResponse(CamelModel):
    has_potential_duplicates: bool
    is_ai_available: bool = True
    model_used: str | None = None
    used_fallback: bool = False
    candidates: list[CandidateDuplicateItem] = Field(default_factory=list)


class ComplaintReinforceRequest(CamelModel):
    parent_complaint_id: int
    description: str | None = None
    latitude: float | None = None
    longitude: float | None = None


class ComplaintReinforceResponse(CamelModel):
    reinforcement_id: int
    parent_complaint_id: int
    docket_number: str
    message: str
    total_reinforcements: int


class ComplaintFlagRequest(CamelModel):
    category: str
    details: str | None = None
    reason: str | None = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        clean = v.strip() if v else ""
        if not clean:
            raise ValueError("Category is required")
        return clean

    @field_validator("details")
    @classmethod
    def validate_details(cls, v: str | None) -> str | None:
        if v is None:
            return None
        clean = v.strip()
        if not clean:
            return None
        return clean


class ComplaintGovernanceFeedbackRequest(CamelModel):
    is_accurate: bool
    reason_category: str | None = None
    details: str | None = None
    comments: str | None = None

    @field_validator("reason_category")
    @classmethod
    def validate_reason_category(cls, v: str | None) -> str | None:
        if v is None:
            return None
        clean = v.strip()
        if not clean:
            return None
        return clean

    @field_validator("details")
    @classmethod
    def validate_details(cls, v: str | None) -> str | None:
        if v is None:
            return None
        clean = v.strip()
        if not clean:
            return None
        return clean


class ComplaintAssignmentRequest(CamelModel):
    ward_id: int = Field(gt=0)
    priority: str = Field(min_length=3)
    department_id: int = Field(gt=0)
    category_id: int | None = None
    execution_provider_id: int | None = None
    verification_confirmed: bool = True
    notes: str | None = None


    @field_validator("priority")
    @classmethod
    def validate_priority_val(cls, v: str) -> str:
        from app.db.enums import PriorityLevel
        clean = v.strip().upper()
        allowed = {p.value for p in PriorityLevel}
        if clean not in allowed:
            raise ValueError(f"Priority must be one of: {', '.join(allowed)}")
        return clean
