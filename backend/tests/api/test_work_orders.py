from app.db.enums import UserRole
from tests.conftest import create_citizen, create_department, create_officer, create_provider, make_headers


async def _create_assigned_complaint(client, citizen, officer, department):
    body = {
        "title": "Fallen tree",
        "description": "A tree fell across the footpath after last night's storm.",
        "location": {"latitude": 12.9, "longitude": 77.6, "isGpsCaptured": False},
    }
    created = (
        await client.post("/api/v1/complaints", json=body, headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    ).json()["data"]
    officer_headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)
    await client.post(f"/api/v1/complaints/{created['complaintId']}/confirm", json={}, headers=officer_headers)
    assignment = (
        await client.post(
            f"/api/v1/complaints/{created['complaintId']}/assignments",
            json={"departmentId": department.department_id, "role": "OWNER", "priority": "HIGH", "severity": "MODERATE"},
            headers=officer_headers,
        )
    ).json()["data"]
    return created, assignment


async def test_create_work_order_moves_complaint_in_progress(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider = await create_provider(db_session)
    complaint, assignment = await _create_assigned_complaint(client, citizen, officer, department)

    resp = await client.post(
        f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
        json={"executionProviderId": provider.user_id, "instructions": "Clear the tree ASAP."},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 201, resp.text
    assert resp.json()["data"]["workStatus"] == "PENDING"

    check = await client.get(
        f"/api/v1/complaints/{complaint['complaintId']}", headers=make_headers(citizen.user_id, UserRole.CITIZEN)
    )
    assert check.json()["data"]["status"] == "IN_PROGRESS"


async def test_provider_can_patch_to_in_progress_but_not_completed(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider = await create_provider(db_session)
    _, assignment = await _create_assigned_complaint(client, citizen, officer, department)

    work_order = (
        await client.post(
            f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
            json={"executionProviderId": provider.user_id},
            headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
        )
    ).json()["data"]

    provider_headers = make_headers(provider.user_id, UserRole.EXECUTION_PROVIDER)
    ok = await client.patch(
        f"/api/v1/work-orders/{work_order['workOrderId']}", json={"workStatus": "IN_PROGRESS"}, headers=provider_headers
    )
    assert ok.status_code == 200

    rejected = await client.patch(
        f"/api/v1/work-orders/{work_order['workOrderId']}", json={"workStatus": "COMPLETED"}, headers=provider_headers
    )
    assert rejected.status_code == 409


async def test_provider_sees_only_own_work_orders(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider_a = await create_provider(db_session, email="providera@example.com")
    provider_b = await create_provider(db_session, email="providerb@example.com")
    _, assignment = await _create_assigned_complaint(client, citizen, officer, department)

    await client.post(
        f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
        json={"executionProviderId": provider_a.user_id},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )

    resp = await client.get(
        "/api/v1/work-orders", headers=make_headers(provider_b.user_id, UserRole.EXECUTION_PROVIDER)
    )
    assert resp.status_code == 200
    assert resp.json()["meta"]["totalItems"] == 0


async def test_work_order_batches(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider = await create_provider(db_session)
    _, assignment = await _create_assigned_complaint(client, citizen, officer, department)
    officer_headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    work_order = (
        await client.post(
            f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
            json={"executionProviderId": provider.user_id},
            headers=officer_headers,
        )
    ).json()["data"]

    batch = (
        await client.post(
            "/api/v1/work-order-batches",
            json={"centerLatitude": 12.9, "centerLongitude": 77.6, "radiusMeters": 500},
            headers=officer_headers,
        )
    ).json()["data"]

    add = await client.put(
        f"/api/v1/work-order-batches/{batch['batchId']}/work-orders/{work_order['workOrderId']}", headers=officer_headers
    )
    assert add.status_code == 204

    fetched = await client.get(f"/api/v1/work-order-batches/{batch['batchId']}", headers=officer_headers)
    assert len(fetched.json()["data"]["workOrders"]) == 1

    remove = await client.delete(
        f"/api/v1/work-order-batches/{batch['batchId']}/work-orders/{work_order['workOrderId']}", headers=officer_headers
    )
    assert remove.status_code == 204


async def test_create_work_order_with_nonexistent_execution_provider(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    _, assignment = await _create_assigned_complaint(client, citizen, officer, department)

    resp = await client.post(
        f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
        json={"executionProviderId": 999999},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code in (404, 422), resp.text


async def test_work_order_dashboard_summary(client, db_session):
    provider = await create_provider(db_session)
    headers = make_headers(provider.user_id, UserRole.EXECUTION_PROVIDER)

    # 1. Unauthenticated checks (Negative tests)
    unauth = await client.get("/api/v1/work-orders/dashboard-summary")
    assert unauth.status_code == 401

    # 2. Authenticated checks
    resp = await client.get("/api/v1/work-orders/dashboard-summary", headers=headers)
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "assigned" in data
    assert "dueToday" in data
    assert "overdue" in data
    assert "efficiencyPct" in data
