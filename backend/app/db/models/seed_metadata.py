from datetime import datetime
from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class DemoSeedMetadata(Base):
    __tablename__ = "demo_seed_metadata"

    seed_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    seed_key: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    seed_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    seeded_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
