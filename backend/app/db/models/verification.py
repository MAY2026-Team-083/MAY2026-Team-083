from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, Enum, ForeignKey, Integer, Numeric, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.db.enums import AiVerdict, FinalDecision


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class ResolutionVerification(Base):
    __tablename__ = "resolution_verification"

    verification_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    complaint_id: Mapped[int] = mapped_column(Integer, ForeignKey("complaints.complaint_id"), nullable=False)
    work_order_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("work_orders.work_order_id"), nullable=True)
    before_evidence_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("evidence.evidence_id"), nullable=True
    )
    after_evidence_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("evidence.evidence_id"), nullable=True)
    # OUT-OF-CORE-FLOW (never written by this app) — see
    # misc/gaps/assumption_tobe_takecared.md.
    ai_match_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    ai_verdict: Mapped[AiVerdict | None] = mapped_column(_pg_enum(AiVerdict, "ai_verdict"), nullable=True)
    final_decision: Mapped[FinalDecision] = mapped_column(
        _pg_enum(FinalDecision, "final_decision"), nullable=False, default=FinalDecision.PENDING
    )
    decided_by: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.user_id"), nullable=True)
    decided_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
