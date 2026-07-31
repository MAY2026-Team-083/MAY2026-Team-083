from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Integer, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class SLAPolicy(Base):
    __tablename__ = "sla_policies"

    policy_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category_id: Mapped[int] = mapped_column(Integer, ForeignKey("complaint_categories.category_id"), nullable=False)
    threshold_days: Mapped[int] = mapped_column(Integer, nullable=False)
    recurrence_count: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    recurrence_window_days: Mapped[int] = mapped_column(Integer, nullable=False, default=180)
    created_by: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("government_analysts.user_id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
