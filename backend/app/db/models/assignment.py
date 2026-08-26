from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import AssignmentRole, PriorityLevel, SeverityLevel


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class Assignment(Base):
    __tablename__ = "assignments"

    assignment_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[int] = mapped_column(Integer, ForeignKey("complaints.complaint_id"), nullable=False)
    department_id: Mapped[int] = mapped_column(Integer, ForeignKey("departments.department_id"), nullable=False)
    role: Mapped[AssignmentRole] = mapped_column(
        _pg_enum(AssignmentRole, "assignment_role"), nullable=False, default=AssignmentRole.OWNER
    )
    assigned_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("department_officers.user_id"), nullable=True
    )
    execution_provider_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("execution_providers.user_id"), nullable=True
    )
    priority: Mapped[PriorityLevel] = mapped_column(

        _pg_enum(PriorityLevel, "priority_level"), nullable=False, default=PriorityLevel.MEDIUM
    )
    severity: Mapped[SeverityLevel] = mapped_column(
        _pg_enum(SeverityLevel, "severity_level"), nullable=False, default=SeverityLevel.MODERATE
    )
    assigned_date: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    deadline: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
