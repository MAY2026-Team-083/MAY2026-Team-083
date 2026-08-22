from tests.conftest import create_analyst, create_citizen, make_headers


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


async def test_register_invalid_payloads_rejected(client):
    # 1. Missing phone number
    resp1 = await client.post(
        "/api/v1/users/register",
        json={"fullName": "Jane Doe", "email": "missingphone@example.com", "password": "supersecret1"},
    )
    assert resp1.status_code == 422

    # 2. Empty phone number
    resp2 = await client.post(
        "/api/v1/users/register",
        json={"fullName": "Jane Doe", "email": "emptyphone@example.com", "phoneNumber": "", "password": "supersecret1"},
    )
    assert resp2.status_code == 422

    # 3. Whitespace phone number
    resp3 = await client.post(
        "/api/v1/users/register",
        json={"fullName": "Jane Doe", "email": "spacephone@example.com", "phoneNumber": "   ", "password": "supersecret1"},
    )
    assert resp3.status_code == 422

    # 4. Whitespace full name
    resp4 = await client.post(
        "/api/v1/users/register",
        json={"fullName": "   ", "email": "spacename@example.com", "phoneNumber": "+15551234567", "password": "supersecret1"},
    )
    assert resp4.status_code == 422

    # 5. Invalid email format
    resp5 = await client.post(
        "/api/v1/users/register",
        json={"fullName": "Jane Doe", "email": "invalid-email", "phoneNumber": "+15551234567", "password": "supersecret1"},
    )
    assert resp5.status_code == 422

    # 7. Numeric-only full name
    resp7 = await client.post(
        "/api/v1/users/register",
        json={"fullName": "12345", "email": "numname@example.com", "phoneNumber": "+15551234567", "password": "supersecret1"},
    )
    assert resp7.status_code == 422

    # 8. Symbol-only full name
    resp8 = await client.post(
        "/api/v1/users/register",
        json={"fullName": "@@@@", "email": "symbolname@example.com", "phoneNumber": "+15551234567", "password": "supersecret1"},
    )
    assert resp8.status_code == 422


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


async def test_first_login_officer_flow(client, db_session):
    from tests.conftest import create_department
    department = await create_department(db_session)
    analyst = await create_analyst(db_session, email="analyst1@example.com")
    analyst_headers = make_headers(analyst.user_id, analyst.role)

    # 1. Create officer via department API (marked with must_change_password=True)
    resp = await client.post(
        f"/api/v1/departments/{department.department_id}/officers",
        json={
            "fullName": "New Officer",
            "email": "newofficer@example.com",
            "phoneNumber": "+15559990000",
            "employeeId": "EMP-9999",
            "designation": "Inspector",
            "temporaryPassword": "tempPassword123!",
        },
        headers=analyst_headers,
    )
    assert resp.status_code == 201

    # 2. Login returns mustChangePassword = True in AuthUser schema
    login_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "newofficer@example.com", "password": "tempPassword123!"},
    )
    assert login_resp.status_code == 200
    token_data = login_resp.json()["data"]
    assert token_data["user"]["mustChangePassword"] is True

    officer_token = token_data["accessToken"]
    officer_id = token_data["user"]["userId"]
    officer_headers = {"Authorization": f"Bearer {officer_token}"}

    # 3. Accessing a protected endpoint before password change is denied (403 Forbidden)
    protected_resp = await client.get("/api/v1/users/me", headers=officer_headers)
    assert protected_resp.status_code == 403
    assert "Password change required" in protected_resp.json()["error"]["message"]

    # 4. Change password clears requirement
    pwd_resp = await client.patch(
        f"/api/v1/users/{officer_id}/password",
        json={"currentPassword": "tempPassword123!", "newPassword": "newPassword123!"},
        headers=officer_headers,
    )
    assert pwd_resp.status_code == 204

    # 5. Protected endpoint access now succeeds
    me_resp = await client.get("/api/v1/users/me", headers=officer_headers)
    assert me_resp.status_code == 200
    assert me_resp.json()["data"]["email"] == "newofficer@example.com"

    # 6. Re-login / refresh reflects updated mustChangePassword=False
    relogin_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "newofficer@example.com", "password": "newPassword123!"},
    )
    assert relogin_resp.status_code == 200
    assert relogin_resp.json()["data"]["user"]["mustChangePassword"] is False


async def test_register_execution_provider_flow(client):
    resp = await client.post(
        "/api/v1/users/register/execution-provider",
        json={
            "companyName": "Apex Infra Solutions",
            "licenseNumber": "MUNI-LIC-2026-889",
            "contactPerson": "Rajesh Sharma",
            "email": "apex@infra.com",
            "phoneNumber": "+919876543210",
            "serviceCategory": "Road Repair & Potholes",
            "operatingWards": "Ward 1 - Kempegowda",
            "password": "supersecret1",
        },
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()["data"]
    assert body["customerRef"].startswith("EP-")
    assert body["role"] == "EXECUTION_PROVIDER"

    # Duplicate email attempt must return 409
    dup_resp = await client.post(
        "/api/v1/users/register/execution-provider",
        json={
            "companyName": "Apex Infra Solutions",
            "licenseNumber": "MUNI-LIC-2026-889",
            "contactPerson": "Rajesh Sharma",
            "email": "apex@infra.com",
            "phoneNumber": "+919876543210",
            "serviceCategory": "Road Repair & Potholes",
            "password": "supersecret1",
        },
    )
    assert dup_resp.status_code == 409


async def test_register_execution_provider_validations(client):
    # Numbers-only company name
    resp1 = await client.post(
        "/api/v1/users/register/execution-provider",
        json={
            "companyName": "123456",
            "licenseNumber": "LIC-123",
            "contactPerson": "Rajesh Sharma",
            "email": "badcompany1@example.com",
            "phoneNumber": "+919876543210",
            "password": "supersecret1",
        },
    )
    assert resp1.status_code == 422

    # Symbols-only company name
    resp2 = await client.post(
        "/api/v1/users/register/execution-provider",
        json={
            "companyName": "@@@@@",
            "licenseNumber": "LIC-123",
            "contactPerson": "Rajesh Sharma",
            "email": "badcompany2@example.com",
            "phoneNumber": "+919876543210",
            "password": "supersecret1",
        },
    )
    assert resp2.status_code == 422

    # Symbols-only license number
    resp3 = await client.post(
        "/api/v1/users/register/execution-provider",
        json={
            "companyName": "Apex Infra Ltd",
            "licenseNumber": "---",
            "contactPerson": "Rajesh Sharma",
            "email": "badlic@example.com",
            "phoneNumber": "+919876543210",
            "password": "supersecret1",
        },
    )
    assert resp3.status_code == 422


async def test_public_categories_and_wards(client):
    cat_resp = await client.get("/api/v1/categories/public")
    assert cat_resp.status_code == 200
    assert isinstance(cat_resp.json()["data"], list)

    ward_resp = await client.get("/api/v1/locations/wards")
    assert ward_resp.status_code == 200
    assert isinstance(ward_resp.json()["data"], list)
    assert "Ward 1 - Kempegowda" in ward_resp.json()["data"]


async def seed_four_test_accounts(db_session):
    from app.db.models.user import User, Citizen, DepartmentOfficer, ExecutionProvider, GovernmentAnalyst
    from app.db.models.department import Department
    from app.db.enums import UserRole, ExecutionProviderType
    from app.core.security import hash_password
    from sqlalchemy import select

    pwd = hash_password("TestPass123!")

    dept_stmt = select(Department).where(Department.department_name == "Roads & Infrastructure")
    dept = (await db_session.execute(dept_stmt)).scalar_one_or_none()
    if not dept:
        dept = Department(department_name="Roads & Infrastructure")
        db_session.add(dept)
        await db_session.flush()

    accounts = [
        ("citizen.test@civicsaathi.gov.in", UserRole.CITIZEN, "Citizen User"),
        ("officer.test@civicsaathi.gov.in", UserRole.DEPARTMENT_OFFICER, "Officer User"),
        ("provider.test@civicsaathi.gov.in", UserRole.EXECUTION_PROVIDER, "Provider User"),
        ("analyst.test@civicsaathi.gov.in", UserRole.GOVERNMENT_ANALYST, "Analyst User"),
    ]

    for email, role, name in accounts:
        user_stmt = select(User).where(User.email == email)
        user = (await db_session.execute(user_stmt)).scalar_one_or_none()
        if not user:
            user = User(full_name=name, email=email, password_hash=pwd, role=role)
            db_session.add(user)
            await db_session.flush()

            if role == UserRole.CITIZEN:
                db_session.add(Citizen(user_id=user.user_id, customer_ref=f"CUST-{user.user_id:06d}"))
            elif role == UserRole.DEPARTMENT_OFFICER:
                db_session.add(DepartmentOfficer(user_id=user.user_id, employee_id=f"EMP-{user.user_id:06d}", department_id=dept.department_id))
            elif role == UserRole.EXECUTION_PROVIDER:
                db_session.add(ExecutionProvider(user_id=user.user_id, provider_id=f"EP-{user.user_id:06d}", provider_type=ExecutionProviderType.IN_HOUSE, organization_name="Test Provider Corp"))
            elif role == UserRole.GOVERNMENT_ANALYST:
                db_session.add(GovernmentAnalyst(user_id=user.user_id, employee_id=f"ANA-{user.user_id:06d}"))

    await db_session.commit()


async def test_four_test_accounts_login_and_roles(client, db_session):
    """Verifies that all 4 seeded test accounts authenticate correctly and return exact backend database roles."""
    await seed_four_test_accounts(db_session)

    test_cases = [
        ("citizen.test@civicsaathi.gov.in", "CITIZEN"),
        ("officer.test@civicsaathi.gov.in", "DEPARTMENT_OFFICER"),
        ("provider.test@civicsaathi.gov.in", "EXECUTION_PROVIDER"),
        ("analyst.test@civicsaathi.gov.in", "GOVERNMENT_ANALYST"),
    ]

    for email, expected_role in test_cases:
        resp = await client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "TestPass123!"},
        )
        assert resp.status_code == 200, f"Failed login for {email}: {resp.text}"
        data = resp.json()["data"]
        assert data["user"]["role"] == expected_role
        assert data["accessToken"] is not None


async def test_password_reuse_prevention(client, db_session):
    """Verifies backend rule: user cannot reuse immediate previous password during password reset or change."""
    await seed_four_test_accounts(db_session)
    from app.services.auth_service import _reset_tokens
    from app.core.security import hash_refresh_token, generate_reset_token

    # Obtain user_id for citizen test user
    login_resp = await client.post(
        "/api/v1/auth/login",
        json={"email": "citizen.test@civicsaathi.gov.in", "password": "TestPass123!"},
    )
    assert login_resp.status_code == 200
    user_id = login_resp.json()["data"]["user"]["userId"]

    # 1. Setup reset token for same-password attempt
    raw_token_1 = generate_reset_token()
    _reset_tokens[hash_refresh_token(raw_token_1)] = user_id

    same_pwd_resp = await client.post(
        "/api/v1/auth/password/reset",
        json={"resetToken": raw_token_1, "newPassword": "TestPass123!"},
    )
    assert same_pwd_resp.status_code == 400
    msg = same_pwd_resp.json().get("detail") or same_pwd_resp.json()["error"]["message"]
    assert "different from your previous password" in msg

    # 2. Setup new reset token for genuinely new password ("NewStrongPass456!")
    raw_token_2 = generate_reset_token()
    _reset_tokens[hash_refresh_token(raw_token_2)] = user_id

    new_pwd_resp = await client.post(
        "/api/v1/auth/password/reset",
        json={"resetToken": raw_token_2, "newPassword": "NewStrongPass456!"},
    )
    assert new_pwd_resp.status_code == 204

    # 3. Old password no longer works
    old_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "citizen.test@civicsaathi.gov.in", "password": "TestPass123!"},
    )
    assert old_login.status_code == 401

    # 4. New password works
    new_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "citizen.test@civicsaathi.gov.in", "password": "NewStrongPass456!"},
    )
    assert new_login.status_code == 200

    # 5. Token single-use check: attempting reuse of used token must fail with 400
    reuse_resp = await client.post(
        "/api/v1/auth/password/reset",
        json={"resetToken": raw_token_2, "newPassword": "AnotherPassword789!"},
    )
    assert reuse_resp.status_code == 400
