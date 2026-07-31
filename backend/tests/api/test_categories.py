from app.db.enums import UserRole
from tests.conftest import create_analyst, create_category, create_citizen, make_headers


async def test_list_categories(client, db_session):
    await create_category(db_session, name="Streetlights")
    citizen = await create_citizen(db_session)
    resp = await client.get("/api/v1/categories", headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    assert resp.status_code == 200
    names = [c["categoryName"] for c in resp.json()["data"]]
    assert "Streetlights" in names


async def test_analyst_can_create_category(client, db_session):
    analyst = await create_analyst(db_session)
    resp = await client.post(
        "/api/v1/categories",
        json={"categoryName": "Garbage Collection"},
        headers=make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST),
    )
    assert resp.status_code == 201


async def test_citizen_cannot_create_category(client, db_session):
    citizen = await create_citizen(db_session)
    resp = await client.post(
        "/api/v1/categories", json={"categoryName": "Garbage Collection"}, headers=make_headers(citizen.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 403


async def test_duplicate_category_name_conflicts(client, db_session):
    await create_category(db_session, name="Water Leakage")
    analyst = await create_analyst(db_session)
    resp = await client.post(
        "/api/v1/categories",
        json={"categoryName": "Water Leakage"},
        headers=make_headers(analyst.user_id, UserRole.GOVERNMENT_ANALYST),
    )
    assert resp.status_code == 409
