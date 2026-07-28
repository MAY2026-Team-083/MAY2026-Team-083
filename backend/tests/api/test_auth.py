from tests.conftest import create_citizen, make_headers


async def test_register_then_login(client):
    resp = await client.post(
        "/api/v1/users/register",
        json={
            "fullName": "Jane Doe",
            "email": "jane@example.com",
            "phoneNumber": "+15551234567",
            "password": "supersecret1",
        },
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()["data"]
    assert body["customerRef"] == f"CUST-{body['userId']:06d}"
    assert body["role"] == "CITIZEN"

    login_resp = await client.post(
        "/api/v1/auth/login", json={"email": "jane@example.com", "password": "supersecret1"}
    )
    assert login_resp.status_code == 200, login_resp.text
    login_body = login_resp.json()["data"]
    assert "accessToken" in login_body and "refreshToken" in login_body
    assert login_body["user"]["email"] == "jane@example.com"


async def test_register_duplicate_email_conflicts(client):
    payload = {
        "fullName": "Jane Doe",
        "email": "dup@example.com",
        "phoneNumber": "+15551234567",
        "password": "supersecret1",
    }
    first = await client.post("/api/v1/users/register", json=payload)
    assert first.status_code == 201
    second = await client.post("/api/v1/users/register", json=payload)
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "CONFLICT"


async def test_login_wrong_password_is_unauthorized(client, db_session):
    await create_citizen(db_session, email="wrongpw@example.com", password="correct-password")
    resp = await client.post(
        "/api/v1/auth/login", json={"email": "wrongpw@example.com", "password": "incorrect"}
    )
    assert resp.status_code == 401


async def test_refresh_and_logout_flow(client, db_session):
    await create_citizen(db_session, email="refresh@example.com", password="password123")
    login = await client.post(
        "/api/v1/auth/login", json={"email": "refresh@example.com", "password": "password123"}
    )
    tokens = login.json()["data"]

    refreshed = await client.post("/api/v1/auth/token/refresh", json={"refreshToken": tokens["refreshToken"]})
    assert refreshed.status_code == 200
    new_access_token = refreshed.json()["data"]["accessToken"]

    me = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {new_access_token}"})
    assert me.status_code == 200
    assert me.json()["data"]["email"] == "refresh@example.com"

    logout = await client.post("/api/v1/auth/logout", headers={"Authorization": f"Bearer {new_access_token}"})
    assert logout.status_code == 204


async def test_me_requires_auth(client):
    resp = await client.get("/api/v1/auth/me")
    assert resp.status_code == 401


async def test_forgot_and_reset_password(client, db_session):
    from app.core.security import generate_reset_token, hash_refresh_token
    from app.services.auth_service import _reset_tokens

    user = await create_citizen(db_session, email="forgot@example.com", password="oldpassword1")

    forgot = await client.post("/api/v1/auth/password/forgot", json={"email": "forgot@example.com"})
    assert forgot.status_code == 202

    # Simulate having received the reset token out-of-band (no real email
    # dispatch exists — see misc/gaps/assumption_tobe_takecared.md).
    raw_token = generate_reset_token()
    _reset_tokens[hash_refresh_token(raw_token)] = user.user_id

    reset = await client.post(
        "/api/v1/auth/password/reset", json={"resetToken": raw_token, "newPassword": "newpassword1"}
    )
    assert reset.status_code == 204

    login = await client.post(
        "/api/v1/auth/login", json={"email": "forgot@example.com", "password": "newpassword1"}
    )
    assert login.status_code == 200


async def test_forgot_password_no_enumeration_for_unknown_email(client):
    resp = await client.post("/api/v1/auth/password/forgot", json={"email": "nobody@example.com"})
    assert resp.status_code == 202
