from sqlalchemy import DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Complaint(Base):
    __tablename__ = "complaints"

    complaint_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    docket_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    parent_ticket_number: Mapped[str] = mapped_column(String, nullable=True)
    citizen_id: Mapped[int] = mapped_column(Integer, nullable=False)
    category_id: Mapped[int] = mapped_column(Integer, nullable=True)
    ai_recommended_category: Mapped[int] = mapped_column(Integer, nullable=True)
    title: Mapped[str] = mapped_column(String, nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String, default="SUBMITTED", nullable=False)
    submission_date: Mapped[DateTime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
