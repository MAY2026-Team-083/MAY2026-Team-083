from app.db.enums import UserRole
from tests.conftest import create_citizen, create_department, create_officer, make_headers


async def _submit_and_confirm(client, citizen, officer):
    body = {
        "title": "Broken bench",
        "description": "Park bench is broken near the entrance.",
        "location": {
            "latitude": 12.9,
            "longitude": 77.6,
            "address": "Park Entrance, Bengaluru",
            "city": "Bengaluru",
            "state": "Karnataka",
            "ward": "Ward 4 - Jayanagar",
            "isGpsCaptured": False,
        },
    }
    created = (
        await client.post("/api/v1/complaints", json=body, headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    ).json()["data"]
    await client.post(
        f"/api/v1/complaints/{created['complaintId']}/confirm",
        json={},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    return created


async def test_first_assignment_must_be_owner(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    complaint = await _submit_and_confirm(client, citizen, officer)

    resp = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments",
        json={"departmentId": department.department_id, "role": "CONTRIBUTOR", "priority": "HIGH", "severity": "MODERATE"},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 409


async def test_create_owner_assignment_moves_complaint_to_assigned(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    complaint = await _submit_and_confirm(client, citizen, officer)

    resp = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments",
        json={"departmentId": department.department_id, "role": "OWNER", "priority": "HIGH", "severity": "MODERATE"},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 201, resp.text

    check = await client.get(
        f"/api/v1/complaints/{complaint['complaintId']}", headers=make_headers(citizen.user_id, UserRole.CITIZEN)
    )
    assert check.json()["data"]["status"] == "ASSIGNED"


async def test_second_owner_assignment_conflicts(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    department2 = await create_department(db_session, name="Second Dept")
    officer = await create_officer(db_session, department=department)
    complaint = await _submit_and_confirm(client, citizen, officer)

    await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments",
        json={"departmentId": department.department_id, "role": "OWNER", "priority": "HIGH", "severity": "MODERATE"},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    second = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments",
        json={"departmentId": department2.department_id, "role": "OWNER", "priority": "HIGH", "severity": "MODERATE"},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert second.status_code == 409


async def test_delete_owner_assignment_rejected(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    complaint = await _submit_and_confirm(client, citizen, officer)

    created = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments",
        json={"departmentId": department.department_id, "role": "OWNER", "priority": "HIGH", "severity": "MODERATE"},
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assignment_id = created.json()["data"]["assignmentId"]

    resp = await client.delete(
        f"/api/v1/assignments/{assignment_id}", headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)
    )
    assert resp.status_code == 409


async def test_officer_cannot_assign_a_department_they_do_not_belong_to(client, db_session):
    citizen = await create_citizen(db_session)
    own_department = await create_department(db_session, name="Own Dept")
    other_department = await create_department(db_session, name="Other Dept")
    officer = await create_officer(db_session, department=own_department)
    complaint = await _submit_and_confirm(client, citizen, officer)

    resp = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments",
        json={
            "departmentId": other_department.department_id,
            "role": "OWNER",
            "priority": "HIGH",
            "severity": "MODERATE",
        },
        headers=make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 403


async def test_patch_cannot_reassign_into_a_duplicate_department(client, db_session):
    citizen = await create_citizen(db_session)
    department = await create_department(db_session)
    department2 = await create_department(db_session, name="Second Dept")
    officer = await create_officer(db_session, department=department)
    complaint = await _submit_and_confirm(client, citizen, officer)
    officer_headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    owner = (
        await client.post(
            f"/api/v1/complaints/{complaint['complaintId']}/assignments",
            json={"departmentId": department.department_id, "role": "OWNER", "priority": "HIGH", "severity": "MODERATE"},
            headers=officer_headers,
        )
    ).json()["data"]

    officer2 = await create_officer(db_session, department=department2, email="officer2@example.com")
    contributor_resp = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments",
        json={"departmentId": department2.department_id, "role": "CONTRIBUTOR", "priority": "HIGH", "severity": "MODERATE"},
        headers=make_headers(officer2.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert contributor_resp.status_code == 201, contributor_resp.text
    contributor = contributor_resp.json()["data"]

    resp = await client.patch(
        f"/api/v1/assignments/{contributor['assignmentId']}",
        json={"departmentId": department.department_id},
        headers=make_headers(officer2.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 409

    listing = await client.get(
        f"/api/v1/complaints/{complaint['complaintId']}/assignments", headers=officer_headers
    )
    departments_on_complaint = [a["departmentId"] for a in listing.json()["data"]]
    assert departments_on_complaint.count(department.department_id) == 1
