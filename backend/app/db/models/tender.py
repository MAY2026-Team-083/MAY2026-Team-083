"""OUT-OF-CORE-FLOW (see misc/gaps/assumption_tobe_takecared.md). These
tables exist in the live schema and are modeled here for FK/metadata
completeness only — no repository, service, or router touches them. Do not
add endpoints for these without the team scoping a Tender/Project feature
first (`api/v1/tenders.py` stays an empty, unmounted stub)."""

from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import ProjectStatus, TenderStatus


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class Tender(Base):
    __tablename__ = "tenders"

    tender_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    created_by: Mapped[int] = mapped_column(Integer, ForeignKey("government_analysts.user_id"), nullable=False)
    title: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[TenderStatus] = mapped_column(
        _pg_enum(TenderStatus, "tender_status"), nullable=False, default=TenderStatus.DRAFT
    )
    publish_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    closing_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class Project(Base):
    __tablename__ = "projects"

    project_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tender_id: Mapped[int] = mapped_column(Integer, ForeignKey("tenders.tender_id"), nullable=False)
    execution_provider_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("execution_providers.user_id"), nullable=True
    )
    department_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("departments.department_id"), nullable=True)
    project_name: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[ProjectStatus] = mapped_column(
        _pg_enum(ProjectStatus, "project_status"), nullable=False, default=ProjectStatus.NOT_STARTED
    )
    progress_percentage: Mapped[int | None] = mapped_column(Integer, default=0)
