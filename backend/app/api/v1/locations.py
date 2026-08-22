from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user, get_db
from app.core.schemas import Envelope
from app.schemas.location import (
    LocationInput,
    LocationResponse,
    ReverseGeocodeRequest,
    ReverseGeocodeResponseData,
    ValidateLocationRequest,
    ValidateLocationResponseData,
)
from app.services.complaint_service import ComplaintService
from app.services.geocoding import get_geocoder

router = APIRouter(tags=["locations"])


def _to_response(location) -> LocationResponse:
    return LocationResponse(
        location_id=location.location_id,
        complaint_id=location.complaint_id,
        latitude=location.latitude,
        longitude=location.longitude,
        address=location.address,
        ward=location.ward,
        district=location.district,
        city=getattr(location, "city", None),
        state=getattr(location, "state", None),
        is_gps_captured=location.is_gps_captured,
    )


@router.get("/complaints/{complaint_id}/location", response_model=Envelope[LocationResponse])
async def get_location(
    complaint_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    location = await ComplaintService(db).get_location(complaint_id=complaint_id, requester=current_user)
    return Envelope(data=_to_response(location))


@router.put("/complaints/{complaint_id}/location", response_model=Envelope[LocationResponse])
async def update_location(
    complaint_id: int,
    body: LocationInput,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    location = await ComplaintService(db).update_location(complaint_id=complaint_id, requester=current_user, body=body)
    return Envelope(data=_to_response(location))


@router.post("/locations/reverse-geocode", response_model=Envelope[ReverseGeocodeResponseData])
async def reverse_geocode(body: ReverseGeocodeRequest, _: CurrentUser = Depends(get_current_user)):
    result = await get_geocoder().reverse_geocode(latitude=body.latitude, longitude=body.longitude)
    return Envelope(
        data=ReverseGeocodeResponseData(
            address=result.address,
            ward=result.ward,
            district=result.district,
            city=result.city,
            state=result.state,
        )
    )


@router.post("/locations/validate", response_model=Envelope[ValidateLocationResponseData])
async def validate_location(body: ValidateLocationRequest, _: CurrentUser = Depends(get_current_user)):
    # No canonical ward/district list is available to validate against (out of
    # scope of the docs provided) — accepts any non-empty values. See
    # misc/gaps/assumption_tobe_takecared.md.
    if not body.ward.strip() or not body.district.strip():
        return Envelope(data=ValidateLocationResponseData(valid=False, reason="ward and district are required."))
    return Envelope(data=ValidateLocationResponseData(valid=True))


@router.get("/locations/wards", response_model=Envelope[list[str]])
async def list_public_wards():
    wards = [
        "All Municipal Wards",
        "Ward 1 - Kempegowda",
        "Ward 2 - Malleshwaram",
        "Ward 3 - Indiranagar",
        "Ward 4 - Koramangala",
        "Ward 5 - Jayanagar",
        "Ward 6 - HSR Layout",
        "Ward 7 - Whitefield",
        "Ward 8 - Electronic City",
    ]
    return Envelope(data=wards)
