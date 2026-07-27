from fastapi import FastAPI, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database import get_db
from models import Complaint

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