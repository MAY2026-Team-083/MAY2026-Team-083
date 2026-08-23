from datetime import datetime

from app.core.schemas import CamelModel
from app.db.enums import DeliveryStatus, NotificationChannel, NotificationEvent


class NotificationResponse(CamelModel):
    notification_id: int
    complaint_id: int | None
    docket_number: str | None = None
    event_type: NotificationEvent
    channel: NotificationChannel
    message: str | None
    is_read: bool
    delivery_status: DeliveryStatus = DeliveryStatus.SENT
    delivery_attempts: int = 0
    last_delivery_error: str | None = None
    sent_at: datetime
