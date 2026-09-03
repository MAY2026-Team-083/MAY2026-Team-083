from app.db.enums import UserRole
from tests.conftest import create_citizen, create_department, create_officer, create_provider, make_headers


async def test_list_tenders_authenticated_succeeds(client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    resp = await client.get("/api/v1/tenders", headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert isinstance(data, list)
    assert len(data) > 0
    assert "tenderId" in data[0]


async def test_list_tenders_unauthenticated_unauthorized(client):
    resp = await client.get("/api/v1/tenders")
    assert resp.status_code == 401


async def test_get_tender_by_id_authenticated_succeeds(client, db_session):
    officer_dept = await create_department(db_session)
    officer = await create_officer(db_session, department=officer_dept)
    headers = make_headers(officer.user_id, UserRole.DEPARTMENT_OFFICER)

    resp = await client.get("/api/v1/tenders/1", headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()["data"]
    assert data["tenderId"] == 1


async def test_get_tender_by_id_unauthenticated_unauthorized(client):
    resp = await client.get("/api/v1/tenders/1")
    assert resp.status_code == 401


async def test_list_tenders_accessible_by_all_authenticated_roles(client, db_session):
    provider = await create_provider(db_session)
    headers = make_headers(provider.user_id, UserRole.EXECUTION_PROVIDER)

    resp = await client.get("/api/v1/tenders", headers=headers)
    assert resp.status_code == 200
    assert len(resp.json()["data"]) > 0


async def test_get_nonexistent_tender_returns_not_found(client, db_session):
    citizen = await create_citizen(db_session, email="citizen_notfound@example.com")
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    resp = await client.get("/api/v1/tenders/999999", headers=headers)
    assert resp.status_code == 404
    assert "Tender not found." in resp.json()["error"]["message"]


async def test_create_tender_analyst_succeeds(client, db_session):
    from tests.conftest import create_analyst
    analyst = await create_analyst(db_session)
    dept = await create_department(db_session, name="Public Works")
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    payload = {
        "title": "Smart City SCADA Water Grid Notice",
        "category": "Water Supply & Drainage",
        "departmentId": dept.department_id,
        "budgetAmount": 12500000.0,
        "status": "PUBLISHED"
    }
    resp = await client.post("/api/v1/tenders", json=payload, headers=headers)
    assert resp.status_code == 201, resp.text
    data = resp.json()["data"]
    assert data["title"] == payload["title"]
    assert data["departmentName"] == "Public Works"
    assert data["budgetAmount"] == 12500000.0
    assert data["status"] == "PUBLISHED"
    assert "tenderId" in data


async def test_create_tender_citizen_forbidden(client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    payload = {"title": "Citizen Trying to Publish Tender"}
    resp = await client.post("/api/v1/tenders", json=payload, headers=headers)
    assert resp.status_code == 403


async def test_create_tender_unauthenticated_unauthorized(client):
    payload = {"title": "Unauthenticated Tender"}
    resp = await client.post("/api/v1/tenders", json=payload)
    assert resp.status_code == 401


async def test_create_tender_missing_title_validation_error(client, db_session):
    from tests.conftest import create_analyst
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    resp = await client.post("/api/v1/tenders", json={"budgetAmount": 5000}, headers=headers)
    assert resp.status_code == 422


async def test_create_tender_invalid_department_not_found(client, db_session):
    from tests.conftest import create_analyst
    analyst = await create_analyst(db_session)
    headers = make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST)

    payload = {"title": "Valid Tender Title", "departmentId": 999999}
    resp = await client.post("/api/v1/tenders", json=payload, headers=headers)
    assert resp.status_code == 404
