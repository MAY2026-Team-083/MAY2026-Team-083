from app.db.enums import UserRole
from tests.conftest import create_analyst, create_citizen, create_department, create_officer, make_headers


async def test_analyst_can_create_department(client, db_session):
    analyst = await create_analyst(db_session)
    resp = await client.post(
        "/api/v1/departments",
        json={"departmentName": "Water Works"},
        headers=make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST),
    )
    assert resp.status_code == 201, resp.text
    assert resp.json()["data"]["departmentName"] == "Water Works"


async def test_citizen_cannot_create_department(client, db_session):
    citizen = await create_citizen(db_session)
    resp = await client.post(
        "/api/v1/departments", json={"departmentName": "Water Works"}, headers=make_headers(citizen.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 403


async def test_list_and_get_department(client, db_session):
    department = await create_department(db_session)
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    listed = await client.get("/api/v1/departments", headers=headers)
    assert listed.status_code == 200
    assert listed.json()["meta"]["totalItems"] >= 1

    got = await client.get(f"/api/v1/departments/{department.department_id}", headers=headers)
    assert got.status_code == 200
    assert got.json()["data"]["departmentId"] == department.department_id


async def test_add_and_list_officers(client, db_session):
    department = await create_department(db_session)
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    added = await client.post(
        f"/api/v1/departments/{department.department_id}/officers",
        json={
            "fullName": "New Officer",
            "email": "newofficer@example.com",
            "phoneNumber": "+15559990000",
            "employeeId": "EMP-100",
            "temporaryPassword": "temporarypass1",
        },
        headers=headers,
    )
    assert added.status_code == 201, added.text

    roster = await client.get(f"/api/v1/departments/{department.department_id}/officers", headers=headers)
    assert roster.status_code == 200
    assert len(roster.json()["data"]) == 1


async def test_officer_cannot_view_another_departments_roster(client, db_session):
    dept_a = await create_department(db_session, name="Dept A")
    dept_b = await create_department(db_session, name="Dept B")
    officer_a = await create_officer(db_session, department=dept_a)

    resp = await client.get(
        f"/api/v1/departments/{dept_b.department_id}/officers",
        headers=make_headers(officer_a.user_id, UserRole.DEPARTMENT_OFFICER),
    )
    assert resp.status_code == 403


async def test_remove_officer_deactivates_account(client, db_session):
    department = await create_department(db_session)
    officer = await create_officer(db_session, department=department)
    analyst = await create_analyst(db_session)

    resp = await client.delete(
        f"/api/v1/departments/{department.department_id}/officers/{officer.user_id}",
        headers=make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST),
    )
    assert resp.status_code == 204

    login = await client.post("/api/v1/auth/login", json={"email": officer.email, "password": "password123"})
    assert login.status_code == 403
