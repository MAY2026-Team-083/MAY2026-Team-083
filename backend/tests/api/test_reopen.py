from app.db.enums import UserRole
from tests.conftest import create_citizen, create_department, create_officer, create_provider, make_headers


async def _close_a_complaint(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider = await create_provider(db_session)
    citizen_headers = make_headers(citizen.user_id, UserRole.CITIZEN)
    officer_headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)
    provider_headers = make_headers(provider.user_id, UserRole.EXECUTION_PROVIDER)

    body = {
        "title": "Broken traffic light",
        "description": "Traffic light at the main junction is not working.",
        "location": {"latitude": 12.9, "longitude": 77.6, "isGpsCaptured": False},
    }
    complaint = (await client.post("/api/v1/complaints", json=body, headers=citizen_headers)).json()["data"]
    await client.post(f"/api/v1/complaints/{complaint['complaintId']}/confirm", json={}, headers=officer_headers)
    assignment = (
        await client.post(
            f"/api/v1/complaints/{complaint['complaintId']}/assignments",
            json={"departmentId": department.department_id, "role": "OWNER", "priority": "HIGH", "severity": "MODERATE"},
            headers=officer_headers,
        )
    ).json()["data"]
    work_order = (
        await client.post(
            f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
            json={"executionProviderId": provider.user_id},
            headers=officer_headers,
        )
    ).json()["data"]
    await client.patch(
        f"/api/v1/work-orders/{work_order['workOrderId']}", json={"workStatus": "IN_PROGRESS"}, headers=provider_headers
    )
    await client.post(
        f"/api/v1/work-orders/{work_order['workOrderId']}/completion-proof",
        files={"after_file": ("after.jpg", b"after-bytes", "image/jpeg")},
        headers=provider_headers,
    )
    await client.post(f"/api/v1/work-orders/{work_order['workOrderId']}/verify", json={}, headers=officer_headers)
    await client.post(f"/api/v1/complaints/{complaint['complaintId']}/close", headers=officer_headers)

    return complaint, citizen, department, citizen_headers


async def test_reopen_creates_new_complaint_linked_to_original(client, db_session):
    complaint, citizen, department, citizen_headers = await _close_a_complaint(client, db_session)

    reopened = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/reopen",
        json={"remarks": "Issue came back."},
        headers=citizen_headers,
    )
    assert reopened.status_code == 201, reopened.text
    new_complaint = reopened.json()["data"]
    assert new_complaint["status"] == "ASSIGNED"
    assert new_complaint["parentTicketNumber"] == complaint["docketNumber"]
    assert new_complaint["complaintId"] != complaint["complaintId"]

    original_check = await client.get(f"/api/v1/complaints/{complaint['complaintId']}", headers=citizen_headers)
    assert original_check.json()["data"]["status"] == "REOPENED"

    assignments = await client.get(
        f"/api/v1/complaints/{new_complaint['complaintId']}/assignments", headers=citizen_headers
    )
    assert len(assignments.json()["data"]) == 1
    assert assignments.json()["data"][0]["departmentId"] == department.department_id


async def test_reopen_requires_closed_status(client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)
    body = {
        "title": "Still open complaint",
        "description": "This one hasn't been closed yet.",
        "location": {"latitude": 12.9, "longitude": 77.6, "isGpsCaptured": False},
    }
    complaint = (await client.post("/api/v1/complaints", json=body, headers=headers)).json()["data"]

    resp = await client.post(f"/api/v1/complaints/{complaint['complaintId']}/reopen", json={}, headers=headers)
    assert resp.status_code == 409
