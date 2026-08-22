from app.db.enums import UserRole
from tests.conftest import create_citizen, create_department, create_officer, create_provider, make_headers


async def _close_a_complaint(client, db_session):
    from app.db.enums import AssignmentRole, ComplaintStatus, PriorityLevel, SeverityLevel, WorkStatus
    from app.db.models.assignment import Assignment
    from app.db.models.complaint import Complaint, ComplaintLocation
    from app.db.models.verification import ResolutionVerification
    from app.db.models.work_order import WorkOrder
    from app.services.docket import next_candidate

    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    provider = await create_provider(db_session)
    citizen_headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    docket = await next_candidate(db_session)
    c = Complaint(
        docket_number=docket,
        citizen_id=citizen.user_id,
        title="Broken traffic light",
        description="Traffic light at the main junction is not working.",
        status=ComplaintStatus.CLOSED,
    )
    db_session.add(c)
    await db_session.flush()

    loc = ComplaintLocation(complaint_id=c.complaint_id, latitude=12.9, longitude=77.6, city="Bengaluru", state="Karnataka", ward="Ward 4 - Jayanagar", is_gps_captured=False)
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

    wo = WorkOrder(
        assignment_id=asgn.assignment_id,
        execution_provider_id=provider.user_id,
        work_status=WorkStatus.COMPLETED,
    )
    db_session.add(wo)
    await db_session.flush()

    v = ResolutionVerification(
        complaint_id=c.complaint_id,
        work_order_id=wo.work_order_id,
    )
    db_session.add(v)
    await db_session.commit()

    complaint_dict = {"complaintId": c.complaint_id, "docketNumber": c.docket_number}
    return complaint_dict, citizen, department, citizen_headers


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
        "location": {
            "latitude": 12.9,
            "longitude": 77.6,
            "address": "Main Street, Bengaluru",
            "city": "Bengaluru",
            "state": "Karnataka",
            "ward": "Ward 4 - Jayanagar",
            "isGpsCaptured": False,
        },
    }
    complaint = (await client.post("/api/v1/complaints", json=body, headers=headers)).json()["data"]

    resp = await client.post(f"/api/v1/complaints/{complaint['complaintId']}/reopen", json={}, headers=headers)
    assert resp.status_code == 409
