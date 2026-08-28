from datetime import datetime
from decimal import Decimal

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Index, Integer, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import ComplaintStatus


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class ComplaintCategory(Base):
    __tablename__ = "complaint_categories"

    category_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category_name: Mapped[str] = mapped_column(String, unique=True, nullable=False)


class MunicipalWard(Base):
    __tablename__ = "municipal_wards"

    ward_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    ward_name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    ward_code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False, default="Bengaluru Urban")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)


class ComplaintIssueType(Base):
    __tablename__ = "complaint_issue_types"
    __table_args__ = (
        Index("idx_issue_types_category", "category_id"),
    )

    issue_type_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaint_categories.category_id"), nullable=False
    )
    issue_name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_field_executable: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)


class Complaint(Base):
    __tablename__ = "complaints"
    __table_args__ = (
        Index("idx_complaints_citizen_status", "citizen_id", "status"),
    )

    complaint_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    docket_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    parent_ticket_number: Mapped[str | None] = mapped_column(String, nullable=True)
    citizen_id: Mapped[int] = mapped_column(Integer, ForeignKey("citizens.user_id"), nullable=False)
    category_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("complaint_categories.category_id"), nullable=True
    )
    issue_type_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("complaint_issue_types.issue_type_id"), nullable=True
    )
    # OUT-OF-CORE-FLOW (never written by this app) — see
    # misc/gaps/assumption_tobe_takecared.md.
    ai_recommended_category: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("complaint_categories.category_id"), nullable=True
    )
    ai_category_confidence: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    title: Mapped[str | None] = mapped_column(String, nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[ComplaintStatus] = mapped_column(
        _pg_enum(ComplaintStatus, "complaint_status"), nullable=False, default=ComplaintStatus.SUBMITTED
    )
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    submission_date: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    resolution_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    response_deadline: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    resolution_deadline: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    response_completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    sla_policy_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("sla_policies.policy_id"), nullable=True)
    is_escalated: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    escalated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    escalation_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)




class ComplaintLocation(Base):
    __tablename__ = "complaint_locations"

    location_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaints.complaint_id"), unique=True, nullable=False
    )
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    address: Mapped[str | None] = mapped_column(String, nullable=True)
    ward_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("municipal_wards.ward_id", ondelete="SET NULL"), nullable=True
    )
    ward: Mapped[str | None] = mapped_column(String, nullable=True)
    district: Mapped[str | None] = mapped_column(String, nullable=True)
    is_gps_captured: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)


class ComplaintStatusHistory(Base):
    __tablename__ = "complaint_status_history"

    history_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[int] = mapped_column(Integer, ForeignKey("complaints.complaint_id"), nullable=False)
    old_status: Mapped[ComplaintStatus | None] = mapped_column(
        _pg_enum(ComplaintStatus, "complaint_status"), nullable=True
    )
    new_status: Mapped[ComplaintStatus] = mapped_column(_pg_enum(ComplaintStatus, "complaint_status"), nullable=False)
    remarks: Mapped[str | None] = mapped_column(String, nullable=True)
    updated_by: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)


class ComplaintReinforcement(Base):
    __tablename__ = "complaint_reinforcements"
    __table_args__ = (
        Index("idx_reinforcement_parent", "parent_complaint_id"),
        Index("idx_reinforcement_citizen", "citizen_id"),
    )

    reinforcement_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    parent_complaint_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("complaints.complaint_id"), nullable=False
    )
    citizen_id: Mapped[int] = mapped_column(Integer, ForeignKey("citizens.user_id"), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
