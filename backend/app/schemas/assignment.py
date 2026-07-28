from datetime import datetime

from app.core.schemas import CamelModel
from app.db.enums import AssignmentRole, PriorityLevel, SeverityLevel


class AssignmentCreateRequest(CamelModel):
    department_id: int
    role: AssignmentRole
    priority: PriorityLevel
    severity: SeverityLevel
    completion_deadline: datetime | None = None


class AssignmentUpdateRequest(CamelModel):
    department_id: int | None = None
    priority: PriorityLevel | None = None
    severity: SeverityLevel | None = None
    completion_deadline: datetime | None = None


class AssignmentResponse(CamelModel):
    assignment_id: int
    complaint_id: int
    department_id: int
    role: AssignmentRole
    priority: PriorityLevel
    severity: SeverityLevel
    assigned_by: int | None
    assigned_date: datetime
    completion_deadline: datetime | None
