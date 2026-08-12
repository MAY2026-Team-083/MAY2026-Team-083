from app.db.enums import UserRole
from tests.conftest import create_category, create_citizen, create_department, create_officer, make_headers


async def _submit_complaint(client, citizen, category=None):
    body = {
        "title": "Broken streetlight",
        "description": "The streetlight on Main St has been out for a week.",
        "location": {"latitude": 12.9716, "longitude": 77.5946, "isGpsCaptured": True},
    }
    if category is not None:
        body["categoryId"] = category.category_id
    return await client.post("/api/v1/complaints", json=body, headers=make_headers(citizen.user_id, UserRole.CITIZEN))


async def test_create_complaint_generates_docket_number(client, db_session):
    citizen = await create_citizen(db_session)
    resp = await _submit_complaint(client, citizen)
    assert resp.status_code == 201, resp.text
    body = resp.json()["data"]
    assert body["status"] == "SUBMITTED"
    assert body["docketNumber"].startswith("CS-")


async def test_get_own_complaint(client, db_session):
    citizen = await create_citizen(db_session)
    created = (await _submit_complaint(client, citizen)).json()["data"]
    resp = await client.get(
        f"/api/v1/complaints/{created['complaintId']}", headers=make_headers(citizen.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 200


async def test_cannot_view_another_citizens_complaint(client, db_session):
    citizen_a = await create_citizen(db_session, email="cita@example.com")
    citizen_b = await create_citizen(db_session, email="citb@example.com")
    created = (await _submit_complaint(client, citizen_a)).json()["data"]
    resp = await client.get(
        f"/api/v1/complaints/{created['complaintId']}", headers=make_headers(citizen_b.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 403


async def test_patch_only_allowed_while_submitted(client, db_session):
    citizen = await create_citizen(db_session)
    created = (await _submit_complaint(client, citizen)).json()["data"]
    resp = await client.patch(
        f"/api/v1/complaints/{created['complaintId']}",
        json={"title": "Updated title"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["title"] == "Updated title"


async def test_confirm_then_patch_conflicts(client, db_session):
    citizen = await create_citizen(db_session)
    officer_dept = await create_department(db_session)
    officer = await create_officer(db_session, department=officer_dept)
    created = (await _submit_complaint(client, citizen)).json()["data"]

    confirm = await client.post(
        f"/api/v1/complaints/{created['complaintId']}/confirm",
        json={},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert confirm.status_code == 200
    assert confirm.json()["data"]["status"] == "CONFIRMED"

    patch = await client.patch(
        f"/api/v1/complaints/{created['complaintId']}",
        json={"title": "Too late"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert patch.status_code == 409


async def test_history_records_submission(client, db_session):
    citizen = await create_citizen(db_session)
    created = (await _submit_complaint(client, citizen)).json()["data"]
    resp = await client.get(
        f"/api/v1/complaints/{created['complaintId']}/history", headers=make_headers(citizen.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 200
    entries = resp.json()["data"]
    assert len(entries) == 1
    assert entries[0]["newStatus"] == "SUBMITTED"


async def test_list_complaints_scoped_to_citizen(client, db_session):
    citizen_a = await create_citizen(db_session, email="lista@example.com")
    citizen_b = await create_citizen(db_session, email="listb@example.com")
    await _submit_complaint(client, citizen_a)
    await _submit_complaint(client, citizen_b)

    resp = await client.get("/api/v1/complaints", headers=make_headers(citizen_a.user_id, UserRole.CITIZEN))
    assert resp.status_code == 200
    body = resp.json()
    assert body["meta"]["totalItems"] == 1
    assert body["data"][0]["citizenId"] == citizen_a.user_id


async def test_list_my_complaints_endpoint(client, db_session):
    citizen = await create_citizen(db_session, email="mya@example.com")
    await _submit_complaint(client, citizen)
    await _submit_complaint(client, await create_citizen(db_session, email="myb@example.com"))

    resp = await client.get("/api/v1/complaints/my", headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    assert resp.status_code == 200
    body = resp.json()
    assert body["meta"]["totalItems"] == 1
    assert body["data"][0]["citizenId"] == citizen.user_id


async def test_put_complaint_updates_record(client, db_session):
    citizen = await create_citizen(db_session, email="put@example.com")
    created = (await _submit_complaint(client, citizen)).json()["data"]

    resp = await client.put(
        f"/api/v1/complaints/{created['complaintId']}",
        json={"title": "Updated via PUT", "description": "Description updated", "categoryId": None},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )

    assert resp.status_code == 200
    assert resp.json()["data"]["title"] == "Updated via PUT"
    assert resp.json()["data"]["description"] == "Description updated"
async def test_create_complaint_with_nonexistent_category_returns_useful_error(client, db_session):
    citizen = await create_citizen(db_session)
    body = {
        "title": "Broken streetlight",
        "description": "The streetlight on Main St has been out for a week.",
        "categoryId": 999999,
        "location": {"latitude": 12.9716, "longitude": 77.5946, "isGpsCaptured": True},
    }
    resp = await client.post("/api/v1/complaints", json=body, headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    assert resp.status_code in (404, 422), resp.text
    assert "categor" in resp.json()["error"]["message"].lower()


async def test_officer_dashboard_summary(client, db_session):
    officer_dept = await create_department(db_session)
    officer = await create_officer(db_session, department=officer_dept)
    headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    # 1. Unauthenticated checks (Negative tests)
    unauth = await client.get("/api/v1/complaints/officer-dashboard-summary")
    assert unauth.status_code == 401

    # 2. Authenticated checks
    resp = await client.get("/api/v1/complaints/officer-dashboard-summary", headers=headers)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "pendingComplaints" in data
    assert "overdueSla" in data
