from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import ExportFormat, Frequency, ReportType


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class Report(Base):
    __tablename__ = "reports"

    report_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    generated_by: Mapped[int] = mapped_column(Integer, ForeignKey("government_analysts.user_id"), nullable=False)
    report_type: Mapped[ReportType] = mapped_column(_pg_enum(ReportType, "report_type"), nullable=False)
    time_period: Mapped[str | None] = mapped_column(String, nullable=True)
    export_format: Mapped[ExportFormat | None] = mapped_column(_pg_enum(ExportFormat, "export_format"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)


class ReportSchedule(Base):
    __tablename__ = "report_schedules"

    schedule_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    report_id: Mapped[int] = mapped_column(Integer, ForeignKey("reports.report_id"), nullable=False)
    frequency: Mapped[Frequency] = mapped_column(_pg_enum(Frequency, "frequency"), nullable=False)
    next_run: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
