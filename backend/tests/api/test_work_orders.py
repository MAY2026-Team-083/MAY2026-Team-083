from app.db.enums import UserRole
from tests.conftest import create_citizen, create_department, create_officer, create_provider, make_headers


async def _create_assigned_complaint(db_session, citizen, officer, department):
    from app.db.enums import AssignmentRole, ComplaintStatus, PriorityLevel, SeverityLevel
    from app.db.models.assignment import Assignment
    from app.db.models.complaint import Complaint, ComplaintLocation
    from app.services.docket import next_candidate

    docket = await next_candidate(db_session)
    c = Complaint(
        docket_number=docket,
        citizen_id=citizen.user_id,
        title="Fallen tree",
        description="A tree fell across the footpath after last night's storm.",
        status=ComplaintStatus.CONFIRMED,
    )
    db_session.add(c)
    await db_session.flush()

    loc = ComplaintLocation(complaint_id=c.complaint_id, latitude=12.9, longitude=77.6, is_gps_captured=False)
    db_session.add(loc)

    asgn = Assignment(
        complaint_id=c.complaint_id,
        department_id=department.department_id,
        assigned_by=officer.user_id,
        role=AssignmentRole.OWNER,
        priority=PriorityLevel.HIGH,
        severity=SeverityLevel.MODERATE,
    )
    db_session.add(asgn)
    await db_session.flush()

    c.status = ComplaintStatus.ASSIGNED
    await db_session.commit()

    return {"complaintId": c.complaint_id, "docketNumber": c.docket_number}, {"assignmentId": asgn.assignment_id}


async def test_create_work_order_moves_complaint_in_progress(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider = await create_provider(db_session)
    complaint, assignment = await _create_assigned_complaint(db_session, citizen, officer, department)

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
    _, assignment = await _create_assigned_complaint(db_session, citizen, officer, department)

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
    _, assignment = await _create_assigned_complaint(db_session, citizen, officer, department)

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
    _, assignment = await _create_assigned_complaint(db_session, citizen, officer, department)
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
    _, assignment = await _create_assigned_complaint(db_session, citizen, officer, department)

    resp = await client.post(
        f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
        json={"executionProviderId": 999999},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code in (404, 422), resp.text


async def test_create_work_order_wrong_department_officer_forbidden(client, db_session):
    dept_a = await create_department(db_session, name="Dept A")
    dept_b = await create_department(db_session, name="Dept B")
    officer_a = await create_officer(db_session, department=dept_a, email="officera@example.com")
    officer_b = await create_officer(db_session, department=dept_b, email="officerb@example.com")
    citizen = await create_citizen(db_session, email="citizen2@example.com")
    provider = await create_provider(db_session, email="provider2@example.com")

    # Complaint and assignment belong to Dept A (officer_a)
    _, assignment = await _create_assigned_complaint(db_session, citizen, officer_a, dept_a)

    # Officer B (Dept B) attempts to create a work order for Dept A's assignment
    resp = await client.post(
        f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
        json={"executionProviderId": provider.user_id, "instructions": "Unauthorized dispatch attempt"},
        headers=make_headers(officer_b.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 403, resp.text
    assert "Only an officer in the owning department" in resp.json()["error"]["message"]


async def test_create_work_order_non_officer_role_forbidden(client, db_session):
    dept = await create_department(db_session, name="Sanitation Dept")
    officer = await create_officer(db_session, department=dept, email="officer_sanitation@example.com")
    citizen = await create_citizen(db_session, email="citizen3@example.com")
    provider = await create_provider(db_session, email="provider3@example.com")

    _, assignment = await _create_assigned_complaint(db_session, citizen, officer, dept)

    # Citizen attempts to create work order directly
    resp = await client.post(
        f"/api/v1/assignments/{assignment['assignmentId']}/work-orders",
        json={"executionProviderId": provider.user_id},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 403


async def test_create_work_order_nonexistent_assignment_not_found(client, db_session):
    dept = await create_department(db_session, name="Water Dept")
    officer = await create_officer(db_session, department=dept, email="officer_water@example.com")

    resp = await client.post(
        "/api/v1/assignments/999999/work-orders",
        json={"executionProviderId": 1},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 404
    assert "Assignment not found." in resp.json()["error"]["message"]
