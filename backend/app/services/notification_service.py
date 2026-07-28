from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.exceptions import ForbiddenError, NotFoundError
from app.db.enums import NotificationChannel, NotificationEvent
from app.db.models.notification import Notification
from app.repositories.notification_repo import NotificationRepository
from app.schemas.notification import NotificationResponse


def _to_response(n: Notification) -> NotificationResponse:
    return NotificationResponse(
        notification_id=n.notification_id,
        complaint_id=n.complaint_id,
        event_type=n.event_type,
        channel=n.channel,
        message=n.message,
        is_read=n.is_read,
        sent_at=n.sent_at,
    )


class NotificationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.notifications = NotificationRepository(db)

    async def notify_event(
        self,
        *,
        event_type: NotificationEvent,
        complaint_id: int | None,
        recipient_user_ids: list[int],
        message: str,
        channel: NotificationChannel = NotificationChannel.IN_APP,
    ) -> None:
        """Internal — called by other services at the 7 documented trigger
        points (see docs/.../10-notification-communication-apis.md's trigger
        table). One row per recipient, since a single event (e.g.
        COMPLAINT_VERIFIED) can fan out to multiple people.

        `channel` defaults to IN_APP: no email/SMS gateway is configured in
        this project (see misc/gaps/assumption_tobe_takecared.md), so IN_APP
        is the only channel this build can actually deliver on.
        """
        for user_id in recipient_user_ids:
            self.notifications.add(
                Notification(
                    complaint_id=complaint_id,
                    recipient_user_id=user_id,
                    event_type=event_type,
                    channel=channel,
                    message=message,
                )
            )
        await self.notifications.commit()

    async def list_for_user(
        self,
        *,
        requester: CurrentUser,
        params: PageParams,
        is_read: bool | None,
        event_type: NotificationEvent | None,
    ) -> tuple[list[NotificationResponse], int]:
        items, total = await self.notifications.list_for_user(
            requester.user_id, params, is_read=is_read, event_type=event_type
        )
        return [_to_response(n) for n in items], total

    async def get(self, *, notification_id: int, requester: CurrentUser) -> NotificationResponse:
        notification = await self.notifications.get_by_id(notification_id)
        if notification is None:
            raise NotFoundError("Notification not found.")
        if notification.recipient_user_id != requester.user_id:
            raise ForbiddenError("Not the recipient of this notification.")
        return _to_response(notification)

    async def mark_read(self, *, notification_id: int, requester: CurrentUser) -> None:
        notification = await self.notifications.get_by_id(notification_id)
        if notification is None:
            raise NotFoundError("Notification not found.")
        if notification.recipient_user_id != requester.user_id:
            raise ForbiddenError("Not the recipient of this notification.")
        await self.notifications.mark_read(notification_id)
        await self.db.commit()

    async def mark_all_read(self, *, requester: CurrentUser) -> None:
        await self.notifications.mark_all_read(requester.user_id)
        await self.db.commit()
