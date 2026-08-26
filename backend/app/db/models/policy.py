from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import PriorityLevel


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class SLAPolicy(Base):
    __tablename__ = "sla_policies"

    policy_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    department_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("departments.department_id"), nullable=True)
    category_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("complaint_categories.category_id"), nullable=True)
    issue_type_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("complaint_issue_types.issue_type_id"), nullable=True)
    priority: Mapped[PriorityLevel | None] = mapped_column(
        _pg_enum(PriorityLevel, "priority_level"), nullable=True
    )
    response_target_hours: Mapped[float] = mapped_column(Float, nullable=False, default=24.0)
    resolution_target_hours: Mapped[float] = mapped_column(Float, nullable=False, default=72.0)
    escalation_threshold_pct: Mapped[float] = mapped_column(Float, nullable=False, default=80.0)
    is_business_hours: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    threshold_days: Mapped[int | None] = mapped_column(Integer, nullable=True, default=3)
    recurrence_count: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    recurrence_window_days: Mapped[int] = mapped_column(Integer, nullable=False, default=180)

    created_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("government_analysts.user_id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    effective_from: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    effective_until: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class ComplaintSLAHistory(Base):
    __tablename__ = "complaint_sla_history"

    history_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[int] = mapped_column(Integer, ForeignKey("complaints.complaint_id"), nullable=False)
    previous_policy_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("sla_policies.policy_id"), nullable=True)
    previous_priority: Mapped[str | None] = mapped_column(String, nullable=True)
    previous_response_deadline: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    previous_resolution_deadline: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    new_policy_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("sla_policies.policy_id"), nullable=True)
    new_priority: Mapped[str] = mapped_column(String, nullable=False)
    new_response_deadline: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    new_resolution_deadline: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    changed_by: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.user_id"), nullable=True)
    changed_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
