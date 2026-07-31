"""Docket number generation: `CS-{year}-{6-digit sequence}`, e.g.
CS-2026-000501 (format taken from the example in
docs/.../03-complaint-management-apis.md). Sequence resets per calendar year
— not specified explicitly by the docs, but the year appearing in the format
strongly implies a per-year counter rather than a single global one.

Race safety: `next_candidate` is a best-effort next-in-sequence guess (a
SELECT, not a lock), so under concurrent submissions two requests could
compute the same candidate. Callers must retry on a unique-constraint
violation against `complaints.docket_number` — see
ComplaintService.create_complaint's retry loop.
"""

from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.complaint import Complaint

MAX_GENERATION_ATTEMPTS = 5


async def next_candidate(db: AsyncSession, *, attempt: int = 0) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"CS-{year}-"
    count = await db.scalar(
        select(func.count()).select_from(Complaint).where(Complaint.docket_number.like(f"{prefix}%"))
    )
    sequence = (count or 0) + 1 + attempt
    return f"{prefix}{sequence:06d}"
