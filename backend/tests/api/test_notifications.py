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


async def test_notifications_summary_and_unread_count(client, db_session):
    citizen = await create_citizen(db_session, email="summary_test@example.com")
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    # 1. Unauthenticated checks (Negative tests)
    summary_unauth = await client.get("/api/v1/notifications/summary")
    assert summary_unauth.status_code == 401

    count_unauth = await client.get("/api/v1/notifications/unread-count")

    assert count_unauth.status_code == 401

    # 2. Authenticated checks with 0 notifications
    summary_resp = await client.get("/api/v1/notifications/summary", headers=headers)
    assert summary_resp.status_code == 200
    assert summary_resp.json()["data"]["unreadCount"] == 0

    count_resp = await client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_resp.status_code == 200
    assert count_resp.json()["data"]["count"] == 0

    # Seed notifications
    await _seed_notification(db_session, citizen.user_id, "Notification 1")
    await _seed_notification(db_session, citizen.user_id, "Notification 2")

    # 3. Authenticated checks with 2 notifications
    summary_resp2 = await client.get("/api/v1/notifications/summary", headers=headers)
    assert summary_resp2.status_code == 200
    assert summary_resp2.json()["data"]["unreadCount"] == 2

    count_resp2 = await client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_resp2.status_code == 200
    assert count_resp2.json()["data"]["count"] == 2


async def test_notifications_mark_all_read_compat(client, db_session):
    citizen = await create_citizen(db_session, email="mark_all_test@example.com")
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    # Unauthenticated check
    unauth = await client.post("/api/v1/notifications/mark-all-read")
    assert unauth.status_code == 401

    # Seed
    await _seed_notification(db_session, citizen.user_id, "Notification 1")

    # Mark all read
    mark_all = await client.post("/api/v1/notifications/mark-all-read", headers=headers)
    assert mark_all.status_code == 204

    # Verify count is 0
    count_resp = await client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_resp.json()["data"]["count"] == 0
