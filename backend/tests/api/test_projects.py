from app.db.enums import UserRole, ProjectStatus
from tests.conftest import (
    create_analyst,
    create_citizen,
    create_department,
    create_officer,
    create_provider,
    make_headers,
)


async def test_list_projects_authenticated_succeeds(client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    resp = await client.get("/api/v1/projects", headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert isinstance(data, list)
    assert len(data) > 0
    assert "projectId" in data[0]


async def test_list_projects_unauthenticated_unauthorized(client):
    resp = await client.get("/api/v1/projects")
    assert resp.status_code == 401


async def test_get_project_by_id_authenticated_succeeds(client, db_session):
    officer_dept = await create_department(db_session)
    officer = await create_officer(db_session, department=officer_dept)
    headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    resp = await client.get("/api/v1/projects/1", headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["projectId"] == 1


async def test_get_nonexistent_project_returns_not_found(client, db_session):
    citizen = await create_citizen(db_session, email="citizen_p_nf@example.com")
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    resp = await client.get("/api/v1/projects/999999", headers=headers)
    assert resp.status_code == 404
    assert "Project not found." in resp.json()["error"]["message"]


async def test_create_project_officer_succeeds(client, db_session):
    dept = await create_department(db_session, name="Electrical Dept")
    officer = await create_officer(db_session, department=dept)
    headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    payload = {
        "tenderId": 1,
        "projectName": "Zone West Smart Streetlighting Project",
        "departmentId": dept.department_id,
        "targetCompletionDate": "2027-03-31",
        "budgetAmount": 5500000.0,
        "status": "IN_PROGRESS"
    }
    resp = await client.post("/api/v1/projects", json=payload, headers=headers)
    assert resp.status_code == 201, resp.text
    data = resp.json()["data"]
    assert data["projectName"] == payload["projectName"]
    assert data["departmentName"] == "Electrical Dept"
    assert data["status"] == "IN_PROGRESS"
    assert "projectId" in data


async def test_create_project_citizen_forbidden(client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    payload = {"tenderId": 1, "projectName": "Citizen Project"}
    resp = await client.post("/api/v1/projects", json=payload, headers=headers)
    assert resp.status_code == 403


async def test_create_project_missing_tender_id_validation_error(client, db_session):
    dept = await create_department(db_session, name="Civil Works")
    officer = await create_officer(db_session, department=dept)
    headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    resp = await client.post("/api/v1/projects", json={"projectName": "No Tender"}, headers=headers)
    assert resp.status_code == 422


async def test_create_project_nonexistent_tender_not_found(client, db_session):
    dept = await create_department(db_session, name="Sanitation Dept")
    officer = await create_officer(db_session, department=dept)
    headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    payload = {"tenderId": 999999, "projectName": "Valid Name"}
    resp = await client.post("/api/v1/projects", json=payload, headers=headers)
    assert resp.status_code == 404
