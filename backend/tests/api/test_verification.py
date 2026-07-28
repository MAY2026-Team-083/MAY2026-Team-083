from app.db.enums import UserRole
from tests.conftest import create_citizen, create_department, create_officer, create_provider, make_headers


async def _create_work_order(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider = await create_provider(db_session)

    body = {
        "title": "Leaking pipe",
        "description": "A pipe on 3rd avenue has been leaking for two days.",
        "location": {"latitude": 12.9, "longitude": 77.6, "isGpsCaptured": False},
    }
    officer_headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)
    citizen_headers = make_headers(citizen.user_id, UserRole.CITIZEN)
    provider_headers = make_headers(provider.user_id, UserRole.EXECUTION_PROVIDER)

    complaint = (await client.post("/api/v1/complaints", json=body, headers=citizen_headers)).json()["data"]
    await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/media",
        files={"file": ("before.jpg", b"before-bytes", "image/jpeg")},
        data={"mediaType": "IMAGE"},
        headers=citizen_headers,
    )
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
    # Provider must start work (PENDING -> IN_PROGRESS) before a completion
    # proof can be submitted (IN_PROGRESS -> COMPLETED is the only legal edge).
    await client.patch(
        f"/api/v1/work-orders/{work_order['workOrderId']}", json={"workStatus": "IN_PROGRESS"}, headers=provider_headers
    )

    return {
        "citizen": citizen,
        "officer": officer,
        "provider": provider,
        "complaint": complaint,
        "work_order": work_order,
        "citizen_headers": citizen_headers,
        "officer_headers": officer_headers,
        "provider_headers": provider_headers,
    }


async def test_full_complaint_lifecycle_verify_and_close(client, db_session):
    ctx = await _create_work_order(client, db_session)

    proof = await client.post(
        f"/api/v1/work-orders/{ctx['work_order']['workOrderId']}/completion-proof",
        files={"after_file": ("after.jpg", b"after-bytes", "image/jpeg")},
        headers=ctx["provider_headers"],
    )
    assert proof.status_code == 201, proof.text
    proof_body = proof.json()["data"]
    assert proof_body["finalDecision"] == "PENDING"
    assert proof_body["beforeEvidenceId"] is not None
    assert proof_body["afterEvidenceId"] is not None

    resolved_check = await client.get(
        f"/api/v1/complaints/{ctx['complaint']['complaintId']}", headers=ctx["citizen_headers"]
    )
    assert resolved_check.json()["data"]["status"] == "RESOLVED"

    verify = await client.post(
        f"/api/v1/work-orders/{ctx['work_order']['workOrderId']}/verify", json={}, headers=ctx["officer_headers"]
    )
    assert verify.status_code == 200
    assert verify.json()["data"]["finalDecision"] == "APPROVED"

    verified_check = await client.get(
        f"/api/v1/complaints/{ctx['complaint']['complaintId']}", headers=ctx["citizen_headers"]
    )
    assert verified_check.json()["data"]["status"] == "VERIFIED"

    close = await client.post(
        f"/api/v1/complaints/{ctx['complaint']['complaintId']}/close", headers=ctx["officer_headers"]
    )
    assert close.status_code == 200
    assert close.json()["data"]["status"] == "CLOSED"
    assert close.json()["data"]["resolutionDate"] is not None


async def test_verify_requires_completed_work_order(client, db_session):
    ctx = await _create_work_order(client, db_session)
    resp = await client.post(
        f"/api/v1/work-orders/{ctx['work_order']['workOrderId']}/verify", json={}, headers=ctx["officer_headers"]
    )
    assert resp.status_code == 409


async def test_return_sends_work_back_to_in_progress(client, db_session):
    ctx = await _create_work_order(client, db_session)
    await client.post(
        f"/api/v1/work-orders/{ctx['work_order']['workOrderId']}/completion-proof",
        files={"after_file": ("after.jpg", b"after-bytes", "image/jpeg")},
        headers=ctx["provider_headers"],
    )

    returned = await client.post(
        f"/api/v1/work-orders/{ctx['work_order']['workOrderId']}/return",
        json={"remarks": "Debris still present, please redo."},
        headers=ctx["officer_headers"],
    )
    assert returned.status_code == 200
    assert returned.json()["data"]["finalDecision"] == "REWORK_REQUIRED"

    complaint_check = await client.get(
        f"/api/v1/complaints/{ctx['complaint']['complaintId']}", headers=ctx["citizen_headers"]
    )
    assert complaint_check.json()["data"]["status"] == "IN_PROGRESS"


async def test_close_requires_verified_status(client, db_session):
    ctx = await _create_work_order(client, db_session)
    resp = await client.post(f"/api/v1/complaints/{ctx['complaint']['complaintId']}/close", headers=ctx["officer_headers"])
    assert resp.status_code == 409


async def test_close_notifies_citizen(client, db_session):
    ctx = await _create_work_order(client, db_session)
    await client.post(
        f"/api/v1/work-orders/{ctx['work_order']['workOrderId']}/completion-proof",
        files={"after_file": ("after.jpg", b"after-bytes", "image/jpeg")},
        headers=ctx["provider_headers"],
    )
    await client.post(f"/api/v1/work-orders/{ctx['work_order']['workOrderId']}/verify", json={}, headers=ctx["officer_headers"])
    await client.post(f"/api/v1/complaints/{ctx['complaint']['complaintId']}/close", headers=ctx["officer_headers"])

    notifications = await client.get("/api/v1/notifications", headers=ctx["citizen_headers"])
    event_types = [n["eventType"] for n in notifications.json()["data"]]
    assert "COMPLAINT_CLOSED" in event_types
    assert "COMPLAINT_VERIFIED" in event_types
    assert "COMPLAINT_ASSIGNED" in event_types
    assert "WORK_ORDER_CREATED" not in event_types  # that one goes to the provider, not the citizen
