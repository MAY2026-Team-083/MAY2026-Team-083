from app.db.enums import UserRole
from tests.conftest import create_citizen, make_headers


async def _submit_complaint(client, citizen):
    body = {
        "title": "Flooded road",
        "description": "Water pooling near the market entrance after rain.",
        "location": {
            "latitude": 12.9,
            "longitude": 77.6,
            "address": "Market Entrance, Bengaluru",
            "city": "Bengaluru",
            "state": "Karnataka",
            "ward": "Ward 4 - Jayanagar",
            "isGpsCaptured": False,
        },
    }
    resp = await client.post("/api/v1/complaints", json=body, headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    return resp.json()["data"]


async def test_get_location(client, db_session):
    citizen = await create_citizen(db_session)
    complaint = await _submit_complaint(client, citizen)
    resp = await client.get(
        f"/api/v1/complaints/{complaint['complaintId']}/location", headers=make_headers(citizen.user_id, UserRole.CITIZEN)
    )
    assert resp.status_code == 200
    assert resp.json()["data"]["isGpsCaptured"] is False


async def test_update_location_while_submitted(client, db_session):
    citizen = await create_citizen(db_session)
    complaint = await _submit_complaint(client, citizen)
    resp = await client.put(
        f"/api/v1/complaints/{complaint['complaintId']}/location",
        json={"latitude": 13.0, "longitude": 77.7, "ward": "Ward 9", "isGpsCaptured": True},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 200
    body = resp.json()["data"]
    assert body["ward"] == "Ward 9"
    assert body["isGpsCaptured"] is True


async def test_reverse_geocode_returns_null_placeholder(client, db_session, monkeypatch):
    monkeypatch.setattr("app.services.geocoding.settings.geocoding_provider", "null")
    monkeypatch.setattr("app.services.geocoding.settings.geocoding_api_key", "")
    citizen = await create_citizen(db_session)
    resp = await client.post(
        "/api/v1/locations/reverse-geocode",
        json={"latitude": 12.9, "longitude": 77.6},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 200
    assert resp.json()["data"] == {"address": None, "ward": None, "district": None, "city": None, "state": None}


async def test_validate_location(client, db_session):
    citizen = await create_citizen(db_session)
    ok = await client.post(
        "/api/v1/locations/validate",
        json={"ward": "Ward 1", "district": "Central"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert ok.json()["data"]["valid"] is True

    bad = await client.post(
        "/api/v1/locations/validate",
        json={"ward": "", "district": "Central"},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert bad.json()["data"]["valid"] is False


async def test_reverse_geocode_endpoint_with_active_provider(client, db_session, monkeypatch):
    """Verify POST /api/v1/locations/reverse-geocode contract compatibility with active provider."""
    from app.services.geocoding import GeocodeResult, Geocoder

    class MockActiveGeocoder(Geocoder):
        async def reverse_geocode(self, *, latitude, longitude) -> GeocodeResult:
            return GeocodeResult(address="123 Main St, Bengaluru", ward="Ward 12", district="Bengaluru Urban")

    monkeypatch.setattr("app.api.v1.locations.get_geocoder", lambda: MockActiveGeocoder())

    citizen = await create_citizen(db_session)
    resp = await client.post(
        "/api/v1/locations/reverse-geocode",
        json={"latitude": 12.9716, "longitude": 77.5946},
        headers=make_headers(citizen.user_id, UserRole.CITIZEN),
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data == {
        "address": "123 Main St, Bengaluru",
        "ward": "Ward 12",
        "district": "Bengaluru Urban",
        "city": None,
        "state": None,
    }


async def test_nominatim_geocoder_unit():
    from decimal import Decimal
    from app.services.geocoding import NominatimGeocoder

    class FakeResponse:
        status_code = 200

        def json(self):
            return {
                "display_name": "MG Road, Ward 12, Bengaluru Urban",
                "address": {
                    "suburb": "Ward 12",
                    "city": "Bengaluru Urban",
                },
            }

    class FakeClient:
        async def get(self, url, params=None, headers=None, timeout=None):
            return FakeResponse()

    geocoder = NominatimGeocoder(client=FakeClient())
    res = await geocoder.reverse_geocode(latitude=Decimal("12.9716"), longitude=Decimal("77.5946"))
    assert res.address == "MG Road, Ward 12, Bengaluru Urban"
    assert res.ward == "Ward 12"
    assert res.district == "Bengaluru Urban"
