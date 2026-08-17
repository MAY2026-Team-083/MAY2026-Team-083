from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import CurrentUser


class TenderService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def list_tenders(self, requester: CurrentUser) -> list[dict]:
        return [
            {
                "tenderId": 1,
                "title": "Smart Grid LED Pole Retrofit — Sector 4",
                "department": "Electrical & Lighting",
                "category": "Street Lighting",
                "budget": 1500000,
                "deadline": "2026-08-30",
                "status": "OPEN",
                "description": "Supply and installation of 500 smart photocell LED light fixtures across Ward 174.",
            },
            {
                "tenderId": 2,
                "title": "Drainage RCC Box Culvert Construction",
                "department": "Public Works Dept (PWD)",
                "category": "Drainage & Flooding",
                "budget": 4200000,
                "deadline": "2026-09-15",
                "status": "OPEN",
                "description": "Constructing 2.4km reinforced cement concrete box culvert for monsoon flood relief.",
            },
            {
                "tenderId": 3,
                "title": "Pothole Milling & Hot-Mix Asphalt Resurfacing",
                "department": "Public Works Dept (PWD)",
                "category": "Roads & Potholes",
                "budget": 2800000,
                "deadline": "2026-08-25",
                "status": "OPEN",
                "description": "Heavy machinery milling and hot asphalt paving for 8.5km primary corridor.",
            },
        ]

    async def get_tender(self, tender_id: int, requester: CurrentUser) -> dict:
        tenders = await self.list_tenders(requester)
        for t in tenders:
            if t["tenderId"] == tender_id:
                return t
        from app.core.exceptions import NotFoundError
        raise NotFoundError("Tender not found.")
