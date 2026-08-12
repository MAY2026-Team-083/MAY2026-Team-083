from tests.conftest import create_analyst, create_citizen, make_headers
from app.db.enums import UserRole


async def test_get_own_profile(client, db_session):
    citizen = await create_citizen(db_session, email="me@example.com")
    resp = await client.get("/api/v1/users/me", headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    assert resp.status_code == 200
    body = resp.json()["data"]
    assert body["email"] == "me@example.com"
    assert body["customerRef"] == f"CUST-{citizen.user_id:06d}"


async def test_citizen_cannot_view_another_citizens_profile(client, db_session):
    citizen_a = await create_citizen(db_session, email="a@example.com")
    citizen_b = await create_citizen(db_session, email="b@example.com")
    resp = await client.get(
        f"/api/v1/users/{citizen_b.user_id}", headers=make_headers(citizen_a.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 403


async def test_analyst_can_view_any_profile(client, db_session):
    citizen = await create_citizen(db_session, email="c@example.com")
    analyst = await create_analyst(db_session)
    resp = await client.get(
        f"/api/v1/users/{citizen.user_id}", headers=make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)
    )
    assert resp.status_code == 200


async def test_update_own_profile(client, db_session):
    citizen = await create_citizen(db_session)
    resp = await client.patch(
        f"/api/v1/users/{citizen.user_id}",
        json={"fullName": "Updated Name", "ward": "Ward 5"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 200
    body = resp.json()["data"]
    assert body["fullName"] == "Updated Name"
    assert body["ward"] == "Ward 5"


async def test_non_analyst_cannot_set_status(client, db_session):
    citizen = await create_citizen(db_session)
    resp = await client.patch(
        f"/api/v1/users/{citizen.user_id}",
        json={"status": "SUSPENDED"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 403


async def test_change_password(client, db_session):
    citizen = await create_citizen(db_session, password="originalpass1")
    resp = await client.patch(
        f"/api/v1/users/{citizen.user_id}/password",
        json={"currentPassword": "originalpass1", "newPassword": "brandnewpass1"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 204

    login = await client.post(
        "/api/v1/auth/login", json={"email": citizen.email, "password": "brandnewpass1"}
    )
    assert login.status_code == 200


async def test_change_password_wrong_current_password(client, db_session):
    citizen = await create_citizen(db_session, password="originalpass1")
    resp = await client.patch(
        f"/api/v1/users/{citizen.user_id}/password",
        json={"currentPassword": "wrongpassword", "newPassword": "brandnewpass1"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 401


async def test_analyst_can_change_another_users_password(client, db_session):
    citizen = await create_citizen(db_session, password="originalpass1")
    analyst = await create_analyst(db_session)
    resp = await client.patch(
        f"/api/v1/users/{citizen.user_id}/password",
        json={"currentPassword": "originalpass1", "newPassword": "brandnewpass1"},
        headers=make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST),
    )
    assert resp.status_code == 204, resp.text


async def test_list_execution_providers(client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    # 1. Unauthenticated checks (Negative tests)
    unauth = await client.get("/api/v1/users/execution-providers")
    assert unauth.status_code == 401

    # 2. Authenticated checks
    resp = await client.get("/api/v1/users/execution-providers", headers=headers)
    assert resp.status_code == 200
    providers = resp.json()["data"]
    assert isinstance(providers, list)
    # The database has seed data or stub default return:
    if len(providers) > 0:
        assert "userId" in providers[0]
        assert "providerId" in providers[0]
        assert "organizationName" in providers[0]
