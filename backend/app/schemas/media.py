from datetime import datetime

from app.core.schemas import CamelModel
from app.db.enums import EvidenceType


class MediaResponse(CamelModel):
    media_id: int
    complaint_id: int
    media_url: str | None
    media_type: EvidenceType
    uploaded_at: datetime
    uploaded_by: int | None
