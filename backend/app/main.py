from fastapi import Depends, FastAPI
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.complaint import Complaint
from app.db.session import get_db

app = FastAPI(title="CivicSaathi API")


@app.get("/complaints")
async def get_all_complaints(db: AsyncSession = Depends(get_db)):
    # Create an async query
    query = select(Complaint)

    # Execute the query
    result = await db.execute(query)

    # Extract the rows
    complaints = result.scalars().all()
    return complaints
