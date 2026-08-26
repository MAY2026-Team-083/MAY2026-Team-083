from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import CurrentUser, get_current_user, get_db
from app.core.schemas import Envelope
from app.services.search_service import SearchService

router = APIRouter(prefix="/search", tags=["search"])


@router.get("", response_model=Envelope[dict])
async def global_search(
    q: str = Query(default="", description="Search query string"),
    limit: int = Query(default=5, ge=1, le=20),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    results = await SearchService(db).global_search(q=q, limit=limit)
    return Envelope(data=results)
