from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import NotificationEvent
from app.db.models.notification import Notification
from app.schemas.notification import NotificationResponse
from app.services.notification_service import NotificationService

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=ListEnvelope[NotificationResponse])
async def list_notifications(
    params: PageParams = Depends(page_params),
    is_read: bool | None = Query(default=None, alias="isRead"),
    event_type: NotificationEvent | None = Query(default=None, alias="eventType"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items, total = await NotificationService(db).list_for_user(
        requester=current_user, params=params, is_read=is_read, event_type=event_type
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))


@router.patch("/read-all", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_notifications_read(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    await NotificationService(db).mark_all_read(requester=current_user)


@router.get("/summary")
async def get_notification_summary(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    unread_count = await db.scalar(
        select(func.count()).select_from(Notification).where(Notification.recipient_user_id == current_user.user_id, Notification.is_read.is_(False))
    ) or 0
    type_counts_stmt = (
        select(Notification.event_type, func.count(Notification.notification_id))
        .where(Notification.recipient_user_id == current_user.user_id)
        .group_by(Notification.event_type)
    )
    rows = (await db.execute(type_counts_stmt)).all()
    by_type = {event_type.value if hasattr(event_type, "value") else str(event_type): int(count) for event_type, count in rows}
    return Envelope(data={"unreadCount": int(unread_count), "byType": by_type})



@router.get("/unread-count")
async def get_unread_count(current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    unread_count = await db.scalar(
        select(func.count()).select_from(Notification).where(Notification.recipient_user_id == current_user.user_id, Notification.is_read.is_(False))
    ) or 0
    return Envelope(data={"count": int(unread_count)})


@router.post("/mark-all-read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_notifications_read_compat(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    await NotificationService(db).mark_all_read(requester=current_user)


@router.get("/{notification_id}", response_model=Envelope[NotificationResponse])
async def get_notification(
    notification_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await NotificationService(db).get(notification_id=notification_id, requester=current_user)
    return Envelope(data=data)


@router.patch("/{notification_id}/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_notification_read(
    notification_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    await NotificationService(db).mark_read(notification_id=notification_id, requester=current_user)
