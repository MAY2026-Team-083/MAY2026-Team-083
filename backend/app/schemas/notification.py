from datetime import datetime

from app.core.schemas import CamelModel
from app.db.enums import NotificationChannel, NotificationEvent


class NotificationResponse(CamelModel):
    notification_id: int
    complaint_id: int | None
    event_type: NotificationEvent
    channel: NotificationChannel
    message: str | None
    is_read: bool
    sent_at: datetime
