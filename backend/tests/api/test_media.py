from app.db.enums import UserRole
from tests.conftest import create_citizen, make_headers


async def _submit_complaint(client, citizen):
    body = {
        "title": "Overflowing drain",
        "description": "The drain outside house 12 has been overflowing for days.",
        "location": {
            "latitude": 12.9,
            "longitude": 77.6,
            "address": "House 12, Bengaluru",
            "city": "Bengaluru",
            "state": "Karnataka",
            "ward": "Ward 4 - Jayanagar",
            "isGpsCaptured": False,
        },
    }
    resp = await client.post("/api/v1/complaints", json=body, headers=make_headers(citizen.user_id, UserRole.CITIZEN))
    return resp.json()["data"]


async def test_upload_and_list_media(client, db_session):
    citizen = await create_citizen(db_session)
    complaint = await _submit_complaint(client, citizen)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    upload = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/media",
        files={"file": ("photo.jpg", b"fake-image-bytes", "image/jpeg")},
        data={"mediaType": "IMAGE"},
        headers=headers,
    )
    assert upload.status_code == 201, upload.text
    media_id = upload.json()["data"]["mediaId"]

    listing = await client.get(f"/api/v1/complaints/{complaint['complaintId']}/media", headers=headers)
    assert listing.status_code == 200
    assert len(listing.json()["data"]) == 1

    single = await client.get(f"/api/v1/media/{media_id}", headers=headers)
    assert single.status_code == 200

    # Stream media content
    content_resp = await client.get(f"/api/v1/media/{media_id}/content", headers=headers)
    assert content_resp.status_code == 200
    assert content_resp.content == b"fake-image-bytes"
    assert content_resp.headers["content-type"] == "image/jpeg"


async def test_get_media_content_forbidden_for_other_citizen(client, db_session):
    citizen1 = await create_citizen(db_session, email="c1@example.com")
    citizen2 = await create_citizen(db_session, email="c2@example.com")
    complaint = await _submit_complaint(client, citizen1)

    headers1 = make_headers(citizen1.user_id, UserRole.CITIZEN)
    upload = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/media",
        files={"file": ("photo.jpg", b"secret-bytes", "image/jpeg")},
        data={"mediaType": "IMAGE"},
        headers=headers1,
    )
    media_id = upload.json()["data"]["mediaId"]

    headers2 = make_headers(citizen2.user_id, UserRole.CITIZEN)
    content_resp = await client.get(f"/api/v1/media/{media_id}/content", headers=headers2)
    assert content_resp.status_code == 403


async def test_delete_media_while_submitted(client, db_session):
    citizen = await create_citizen(db_session)
    complaint = await _submit_complaint(client, citizen)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    upload = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/media",
        files={"file": ("photo.jpg", b"fake-image-bytes", "image/jpeg")},
        data={"mediaType": "IMAGE"},
        headers=headers,
    )
    media_id = upload.json()["data"]["mediaId"]

    delete_resp = await client.delete(f"/api/v1/media/{media_id}", headers=headers)
    assert delete_resp.status_code == 204


async def test_upload_rejects_invalid_media_type(client, db_session):
    citizen = await create_citizen(db_session)
    complaint = await _submit_complaint(client, citizen)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    resp = await client.post(
        f"/api/v1/complaints/{complaint['complaintId']}/media",
        files={"file": ("note.txt", b"hello", "text/plain")},
        data={"mediaType": "TEXT"},
        headers=headers,
    )
    assert resp.status_code == 400
