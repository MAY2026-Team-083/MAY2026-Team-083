from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.services.tender_service import TenderService

router = APIRouter(prefix="/tenders", tags=["tenders"])


@router.get("", response_model=ListEnvelope[dict])
async def list_tenders(
    params: PageParams = Depends(page_params),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    items = await TenderService(db).list_tenders(current_user)
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=len(items)))


@router.get("/{tender_id}", response_model=Envelope[dict])
async def get_tender(tender_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    data = await TenderService(db).get_tender(tender_id, current_user)
    return Envelope(data=data)
