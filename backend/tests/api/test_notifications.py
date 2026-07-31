from app.db.enums import NotificationEvent, UserRole
from app.services.notification_service import NotificationService
from tests.conftest import create_citizen, make_headers


async def _seed_notification(db_session, user_id: int, message: str = "Test notification"):
    await NotificationService(db_session).notify_event(
        event_type=NotificationEvent.COMPLAINT_SUBMITTED,
        complaint_id=None,
        recipient_user_ids=[user_id],
        message=message,
    )


async def test_list_notifications_scoped_to_recipient(client, db_session):
    citizen_a = await create_citizen(db_session, email="na@example.com")
    citizen_b = await create_citizen(db_session, email="nb@example.com")
    await _seed_notification(db_session, citizen_a.user_id)

    resp_a = await client.get("/api/v1/notifications", headers=make_headers(citizen_a.user_id, UserRole.CITIZEN))
    assert resp_a.json()["meta"]["totalItems"] == 1

    resp_b = await client.get("/api/v1/notifications", headers=make_headers(citizen_b.user_id, UserRole.CITIZEN))
    assert resp_b.json()["meta"]["totalItems"] == 0


async def test_get_notification_forbidden_for_non_recipient(client, db_session):
    citizen_a = await create_citizen(db_session, email="nc@example.com")
    citizen_b = await create_citizen(db_session, email="nd@example.com")
    await _seed_notification(db_session, citizen_a.user_id)

    listing = await client.get("/api/v1/notifications", headers=make_headers(citizen_a.user_id, UserRole.CITIZEN))
    notification_id = listing.json()["data"][0]["notificationId"]

    resp = await client.get(
        f"/api/v1/notifications/{notification_id}", headers=make_headers(citizen_b.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 403


async def test_mark_read_and_mark_all_read(client, db_session):
    citizen = await create_citizen(db_session, email="ne@example.com")
    await _seed_notification(db_session, citizen.user_id, "first")
    await _seed_notification(db_session, citizen.user_id, "second")
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    listing = (await client.get("/api/v1/notifications", headers=headers)).json()["data"]
    first_id = listing[0]["notificationId"]

    mark_one = await client.patch(f"/api/v1/notifications/{first_id}/read", headers=headers)
    assert mark_one.status_code == 204

    mark_all = await client.patch("/api/v1/notifications/read-all", headers=headers)
    assert mark_all.status_code == 204

    after = (await client.get("/api/v1/notifications", headers=headers, params={"isRead": "true"})).json()["data"]
    assert len(after) == 2
