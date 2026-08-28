from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class OperationalTemplate(Base):
    __tablename__ = "operational_templates"
    __table_args__ = (
        Index("idx_op_templates_issue_type", "issue_type_id"),
        Index("idx_op_templates_category_dept", "category_id", "department_id"),
    )

    template_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    template_code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    short_description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    category_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaint_categories.category_id"), nullable=False
    )
    issue_type_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaint_issue_types.issue_type_id"), nullable=False
    )
    department_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("departments.department_id"), nullable=False
    )
    work_type: Mapped[str] = mapped_column(String(100), nullable=False)
    execution_duration_hours: Mapped[int] = mapped_column(Integer, nullable=False, default=24)
    default_instructions: Mapped[str] = mapped_column(Text, nullable=False)
    icon_name: Mapped[str | None] = mapped_column(String(50), nullable=True, default="construction")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
