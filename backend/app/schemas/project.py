from datetime import date
from pydantic import Field

from app.core.schemas import CamelModel
from app.db.enums import ProjectStatus


class ProjectCreateRequest(CamelModel):
    tender_id: int
    project_name: str = Field(min_length=3, max_length=255)
    department_id: int | None = None
    execution_provider_id: int | None = None
    execution_team_id: int | None = None
    ward_id: int | None = None
    project_manager: str | None = None
    budget_amount: float | None = Field(default=0, ge=0)
    start_date: date | None = None
    target_completion: date | None = None
    target_completion_date: date | None = None
    status: ProjectStatus | None = ProjectStatus.NOT_STARTED


class ProjectResponse(CamelModel):
    project_id: int
    project_name: str
    associated_tender_id: str = "N/A"
    department_name: str = "N/A"
    team_name: str = "N/A"
    budget_amount: float = 0.0
    budget_spent: float = 0.0
    progress_percentage: int = 0
    completed_milestones: int = 0
    total_milestones: int = 0
    status: str
    priority: str = "MEDIUM"
    current_phase: str = "NOT_STARTED"
    start_date: str = "N/A"
    target_completion: str = "N/A"
    days_remaining: int = 0
    ward: str = "N/A"
    project_manager: str = "N/A"
