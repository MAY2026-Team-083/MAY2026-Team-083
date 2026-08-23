from sqlalchemy import func, select, update

from app.core.pagination import PageParams
from app.db.enums import NotificationEvent
from app.db.models.complaint import Complaint
from app.db.models.notification import Notification
from app.repositories.base import BaseRepository


class NotificationRepository(BaseRepository):
    async def get_by_id(self, notification_id: int) -> Notification | None:
        return await self.db.scalar(select(Notification).where(Notification.notification_id == notification_id))

    async def get_by_id_with_docket(self, notification_id: int) -> tuple[Notification, str | None] | None:
        res = await self.db.execute(
            select(Notification, Complaint.docket_number)
            .outerjoin(Complaint, Notification.complaint_id == Complaint.complaint_id)
            .where(Notification.notification_id == notification_id)
        )
        row = res.first()
        if row is None:
            return None
        return row[0], row[1]

    async def list_for_user(
        self,
        user_id: int,
        params: PageParams,
        *,
        is_read: bool | None = None,
        event_type: NotificationEvent | None = None,
    ) -> tuple[list[tuple[Notification, str | None]], int]:
        base_stmt = select(Notification).where(Notification.recipient_user_id == user_id)
        if is_read is not None:
            base_stmt = base_stmt.where(Notification.is_read == is_read)
        if event_type is not None:
            base_stmt = base_stmt.where(Notification.event_type == event_type)

        total = await self.db.scalar(select(func.count()).select_from(base_stmt.subquery()))

        stmt = (
            select(Notification, Complaint.docket_number)
            .outerjoin(Complaint, Notification.complaint_id == Complaint.complaint_id)
            .where(Notification.recipient_user_id == user_id)
        )
        if is_read is not None:
            stmt = stmt.where(Notification.is_read == is_read)
        if event_type is not None:
            stmt = stmt.where(Notification.event_type == event_type)

        stmt = stmt.order_by(Notification.sent_at.desc()).offset(params.offset).limit(params.limit)
        result = await self.db.execute(stmt)
        rows = [(row[0], row[1]) for row in result.all()]
        return rows, int(total or 0)

    def add(self, notification: Notification) -> None:
        self.db.add(notification)

    async def commit(self) -> None:
        await self.db.commit()

    async def mark_read(self, notification_id: int) -> None:
        await self.db.execute(
            update(Notification).where(Notification.notification_id == notification_id).values(is_read=True)
        )

    async def mark_all_read(self, user_id: int) -> None:
        await self.db.execute(
            update(Notification).where(Notification.recipient_user_id == user_id).values(is_read=True)
        )
