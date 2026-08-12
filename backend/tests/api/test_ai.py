from unittest.mock import patch
from app.db.enums import UserRole
from app.schemas.ai import (
    DepartmentClassificationResponse,
    FieldObservation,
    ResolutionVerificationResponse,
)
from tests.conftest import create_citizen, make_headers


@patch("app.services.gemini_service.GeminiService.classify_department")
async def test_classify_department_success(mock_classify, client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    # Setup mock return value
    mock_classify.return_value = DepartmentClassificationResponse(
        department_id=1,
        department_name="Sanitation",
        confidence_percentage=95.0,
        reasoning="Complaint mentions garbage accumulation.",
        matched_known_department=True,
    )

    # 1. Unauthenticated request (Negative test)
    unauth = await client.post(
        "/api/v1/ai/classify-department",
        json={"complaintMessage": "There is a pile of garbage on Main St."}
    )
    assert unauth.status_code == 401

    # 2. Authenticated success request
    resp = await client.post(
        "/api/v1/ai/classify-department",
        json={"complaintMessage": "There is a pile of garbage on Main St."},
        headers=headers,
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert data["departmentName"] == "Sanitation"
    assert data["confidencePercentage"] == 95.0
    assert data["matchedKnownDepartment"] is True


@patch("app.services.gemini_service.GeminiService.verify_resolution")
async def test_verify_resolution_success(mock_verify, client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    # Setup mock return value
    mock_verify.return_value = ResolutionVerificationResponse(
        confidence_percentage=98.0,
        observation_message="The debris has been cleared.",
        before_photo=FieldObservation(is_genuine=True, missing_or_unclear=None),
        after_photo=FieldObservation(is_genuine=True, missing_or_unclear=None),
        clearance_message=FieldObservation(is_genuine=True, missing_or_unclear=None),
    )

    # Dummy images (must start with image/ MIME type or similar)
    files = {
        "image_complaint": ("before.jpg", b"fakebeforebytes", "image/jpeg"),
        "image_resolution": ("after.jpg", b"fakeafterbytes", "image/jpeg"),
    }
    data = {
        "complaint_message": "Fallen tree blocking street",
        "clearance_message": "Tree has been sawed and removed",
    }

    # 1. Unauthenticated request (Negative test)
    unauth = await client.post(
        "/api/v1/ai/verify-resolution",
        data=data,
        files=files,
    )
    assert unauth.status_code == 401

    # 2. Authenticated success request
    resp = await client.post(
        "/api/v1/ai/verify-resolution",
        data=data,
        files=files,
        headers=headers,
    )
    assert resp.status_code == 200
    resp_data = resp.json()["data"]
    assert resp_data["confidencePercentage"] == 98.0
    assert resp_data["observationMessage"] == "The debris has been cleared."
    assert resp_data["beforePhoto"]["isGenuine"] is True


async def test_verify_resolution_validation_error(client, db_session):
    citizen = await create_citizen(db_session)
    headers = make_headers(citizen.user_id, UserRole.CITIZEN)

    # Invalid MIME type - raising BadRequestError (Mime type must be image/*)
    files = {
        "image_complaint": ("before.txt", b"plain text", "text/plain"),
        "image_resolution": ("after.jpg", b"fakeafterbytes", "image/jpeg"),
    }
    data = {
        "complaint_message": "Fallen tree blocking street",
    }

    resp = await client.post(
        "/api/v1/ai/verify-resolution",
        data=data,
        files=files,
        headers=headers,
    )
    assert resp.status_code == 400
    assert "must be an image file" in resp.json()["error"]["message"]
