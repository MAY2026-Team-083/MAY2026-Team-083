import asyncio
import logging

from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams
from app.core.exceptions import ForbiddenError, NotFoundError
from app.db.enums import DeliveryStatus, NotificationChannel, NotificationEvent
from app.db.models.notification import Notification
from app.repositories.notification_repo import NotificationRepository
from app.repositories.user_repo import UserRepository
from app.schemas.notification import NotificationResponse
from app.services.notification_gateway import DeliveryResult, get_notification_gateway

logger = logging.getLogger(__name__)


def _to_response(n: Notification, docket_number: str | None = None) -> NotificationResponse:
    return NotificationResponse(
        notification_id=n.notification_id,
        complaint_id=n.complaint_id,
        docket_number=docket_number,
        event_type=n.event_type,
        channel=n.channel,
        message=n.message,
        is_read=n.is_read,
        delivery_status=getattr(n, "delivery_status", DeliveryStatus.SENT),
        delivery_attempts=getattr(n, "delivery_attempts", 0),
        last_delivery_error=getattr(n, "last_delivery_error", None),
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
    ) -> list[Notification]:
        """Internal — called by other services at trigger points.
        One row per recipient.
        """
        created_notifications: list[Notification] = []
        for user_id in recipient_user_ids:
            initial_status = DeliveryStatus.SENT if channel == NotificationChannel.IN_APP else DeliveryStatus.PENDING
            initial_attempts = 1 if channel == NotificationChannel.IN_APP else 0
            n = Notification(
                complaint_id=complaint_id,
                recipient_user_id=user_id,
                event_type=event_type,
                channel=channel,
                message=message,
                delivery_status=initial_status,
                delivery_attempts=initial_attempts,
            )
            self.notifications.add(n)
            created_notifications.append(n)

        await self.notifications.commit()

        # Handle external email/SMS gateway delivery in background
        if channel in (NotificationChannel.EMAIL, NotificationChannel.SMS):
            for n in created_notifications:
                try:
                    asyncio.create_task(self.process_delivery(n.notification_id, db=None))
                except Exception as exc:
                    logger.error("Failed to spawn background delivery task category=%s", exc.__class__.__name__)

        return created_notifications

    @staticmethod
    async def process_delivery(notification_id: int, db: AsyncSession | None = None, max_attempts: int = 3) -> bool:
        """Executes external delivery for EMAIL / SMS notifications with bounded retries."""
        if db is None:
            from app.db.session import AsyncSessionLocal
            async with AsyncSessionLocal() as fresh_db:
                return await NotificationService._execute_delivery(notification_id, fresh_db, max_attempts)
        return await NotificationService._execute_delivery(notification_id, db, max_attempts)

    @staticmethod
    async def _execute_delivery(notification_id: int, db: AsyncSession, max_attempts: int) -> bool:
        # Step 1: Atomic delivery claim (PENDING -> PROCESSING)
        # Prevents concurrent workers from initiating duplicate external sends.
        stmt = (
            update(Notification)
            .where(
                Notification.notification_id == notification_id,
                Notification.delivery_status == DeliveryStatus.PENDING,
                Notification.delivery_attempts < max_attempts,
            )
            .values(
                delivery_status=DeliveryStatus.PROCESSING,
                delivery_attempts=Notification.delivery_attempts + 1,
            )
        )
        res = await db.execute(stmt)
        if res.rowcount != 1:
            # 0 rows updated -> Notification is already claimed, PROCESSING, SENT, FAILED, or exhausted.
            return False

        # Commit atomic claim so concurrent workers/sessions observe PROCESSING
        await db.commit()

        # Re-fetch the claimed notification object
        n_repo = NotificationRepository(db)
        u_repo = UserRepository(db)

        notification = await n_repo.get_by_id(notification_id)
        if notification is None:
            return False

        user = await u_repo.get_by_id(notification.recipient_user_id)
        if user is None:
            notification.delivery_status = DeliveryStatus.FAILED
            notification.last_delivery_error = "Recipient user not found."
            await db.commit()
            return False

        gateway = get_notification_gateway()
        result: DeliveryResult

        if notification.channel == NotificationChannel.EMAIL:
            if not user.email or "@" not in user.email:
                result = DeliveryResult(
                    success=False,
                    channel=NotificationChannel.EMAIL,
                    error_message="Missing or invalid recipient email address.",
                    is_transient=False,
                )
            else:
                subject = f"CivicSaathi Notification: {notification.event_type.value.replace('_', ' ').title()}"
                result = await gateway.send_email(
                    to_email=user.email,
                    subject=subject,
                    body=notification.message or "",
                )

        elif notification.channel == NotificationChannel.SMS:
            if not user.phone_number or not user.phone_number.strip():
                result = DeliveryResult(
                    success=False,
                    channel=NotificationChannel.SMS,
                    error_message="Missing or invalid recipient phone number.",
                    is_transient=False,
                )
            else:
                result = await gateway.send_sms(
                    to_phone=user.phone_number,
                    message=notification.message or "",
                )
        else:
            result = DeliveryResult(
                success=True,
                channel=NotificationChannel.IN_APP,
            )

        if result.success:
            notification.delivery_status = DeliveryStatus.SENT
            notification.last_delivery_error = None
            await db.commit()
            return True
        else:
            notification.last_delivery_error = result.error_message
            if not result.is_transient or notification.delivery_attempts >= max_attempts:
                notification.delivery_status = DeliveryStatus.FAILED
                await db.commit()
                return False
            else:
                # Transient error with remaining attempts -> return to PENDING to allow retry claim
                notification.delivery_status = DeliveryStatus.PENDING
                await db.commit()
                return False

    async def list_for_user(
        self,
        *,
        requester: CurrentUser,
        params: PageParams,
        is_read: bool | None,
        event_type: NotificationEvent | None,
    ) -> tuple[list[NotificationResponse], int]:
        rows, total = await self.notifications.list_for_user(
            requester.user_id, params, is_read=is_read, event_type=event_type
        )
        return [_to_response(n, docket) for n, docket in rows], total

    async def get(self, *, notification_id: int, requester: CurrentUser) -> NotificationResponse:
        res = await self.notifications.get_by_id_with_docket(notification_id)
        if res is None:
            raise NotFoundError("Notification not found.")
        notification, docket_number = res
        if notification.recipient_user_id != requester.user_id:
            raise ForbiddenError("Not the recipient of this notification.")
        return _to_response(notification, docket_number)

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
