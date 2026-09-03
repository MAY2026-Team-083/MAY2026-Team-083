import asyncio
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.session import AsyncSessionLocal
from app.db.models.complaint import Complaint, ComplaintCategory, ComplaintIssueType
from sqlalchemy import select

async def main():
    async with AsyncSessionLocal() as db:
        comp = await db.scalar(select(Complaint).where(Complaint.complaint_id == 94))
        if comp:
            print("Complaint 94:")
            for col in Complaint.__table__.columns:
                print(f"  {col.name}: {getattr(comp, col.name)}")

if __name__ == "__main__":
    asyncio.run(main())
