from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, Enum, ForeignKey, Index, Integer, Numeric, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import WorkStatus


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class WorkOrderBatch(Base):
    __tablename__ = "work_order_batches"

    batch_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    center_latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    center_longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    radius_meters: Mapped[int | None] = mapped_column(Integer, nullable=True)
    planned_visit_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_by: Mapped[int | None] = mapped_column(Integer, ForeignKey("department_officers.user_id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)


class WorkOrder(Base):
    __tablename__ = "work_orders"
    __table_args__ = (
        Index("idx_work_orders_provider_status", "execution_provider_id", "work_status"),
    )

    work_order_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    assignment_id: Mapped[int] = mapped_column(Integer, ForeignKey("assignments.assignment_id"), nullable=False)
    execution_provider_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("execution_providers.user_id"), nullable=True
    )
    work_order_batch_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("work_order_batches.batch_id"), nullable=True
    )
    work_status: Mapped[WorkStatus] = mapped_column(
        _pg_enum(WorkStatus, "work_status"), nullable=False, default=WorkStatus.PENDING
    )
    scheduled_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    completion_deadline: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
