from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import EvidenceRole, EvidenceType


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class Evidence(Base):
    __tablename__ = "evidence"

    evidence_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[int] = mapped_column(Integer, ForeignKey("complaints.complaint_id"), nullable=False)
    work_order_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("work_orders.work_order_id"), nullable=True)
    evidence_type: Mapped[EvidenceType] = mapped_column(_pg_enum(EvidenceType, "evidence_type"), nullable=False)
    evidence_role: Mapped[EvidenceRole] = mapped_column(
        _pg_enum(EvidenceRole, "evidence_role"), nullable=False, default=EvidenceRole.SUBMISSION
    )
    media_url: Mapped[str | None] = mapped_column(String, nullable=True)
    content_type: Mapped[str | None] = mapped_column(
        String, nullable=True, comment="MIME type of the stored file; NULL when evidence_type = TEXT"
    )
    text_content: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Nullable in the DB, but the app enforces NOT NULL whenever
    # evidence_role == COMMENT (fix 8.6 in the ERD — DBML can't express
    # conditional NOT NULL) — see MediaService.add_comment.
    uploaded_by: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.user_id"), nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
