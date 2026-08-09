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
