from pydantic import Field

from app.core.schemas import CamelModel


class DepartmentClassificationRequest(CamelModel):
    complaint_message: str = Field(..., min_length=1, description="Raw citizen complaint text to classify")


class DepartmentClassificationResponse(CamelModel):
    department_id: int | None = Field(None, description="Null if the model's answer didn't match a known department")
    department_name: str
    confidence_percentage: float = Field(..., ge=0, le=100)
    reasoning: str
    matched_known_department: bool = Field(
        ..., description="False means the model returned a name outside the current departments table — treat with suspicion"
    )


class FieldObservation(CamelModel):
    is_genuine: bool | None = Field(None, description="Null if it can't be determined from the given input")
    missing_or_unclear: str | None = Field(
        None, description="What couldn't be verified, e.g. bad angle, no context clues, vague wording"
    )


class ResolutionVerificationResponse(CamelModel):
    confidence_percentage: float = Field(
        ..., ge=0, le=100, description="Confidence that the reported issue was genuinely resolved"
    )
    observation_message: str
    before_photo: FieldObservation
    after_photo: FieldObservation
    clearance_message: FieldObservation


class EvidenceAnalysisItem(CamelModel):
    index: int
    is_relevant: bool
    confidence: float = Field(ge=0, le=1)
    reason: str


class ClassificationAnalysis(CamelModel):
    matches_selected_category: bool | None = None
    matches_selected_issue_type: bool | None = None
    recommended_category_id: int | None = None
    recommended_category_name: str | None = None
    recommended_issue_type_id: int | None = None
    recommended_issue_name: str | None = None
    confidence: float | None = Field(default=None, ge=0, le=1)
    reason: str


class TextSuggestion(CamelModel):
    available: bool
    suggestion: str | None = None
    reason: str | None = None


class ComplaintAnalysisResponse(CamelModel):
    is_ai_available: bool = True
    model_used: str | None = None
    used_fallback: bool = False
    evidence: list[EvidenceAnalysisItem] = Field(default_factory=list)
    classification: ClassificationAnalysis
    title_suggestion: TextSuggestion
    description_suggestion: TextSuggestion
