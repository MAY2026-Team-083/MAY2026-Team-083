import asyncio
import logging
from sqlalchemy import text
from app.db.session import AsyncSessionLocal

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def run_migration():
    logger.info("Starting transactional location architecture schema migration...")
    async with AsyncSessionLocal() as session:
        async with session.begin():
            # 1. Add additive columns to citizens
            await session.execute(text("ALTER TABLE public.citizens ADD COLUMN IF NOT EXISTS city VARCHAR;"))
            await session.execute(text("ALTER TABLE public.citizens ADD COLUMN IF NOT EXISTS state VARCHAR;"))
            await session.execute(text("ALTER TABLE public.citizens ADD COLUMN IF NOT EXISTS latitude NUMERIC(9,6);"))
            await session.execute(text("ALTER TABLE public.citizens ADD COLUMN IF NOT EXISTS longitude NUMERIC(9,6);"))
            logger.info("  + Added additive columns (city, state, latitude, longitude) to public.citizens")

            # 2. Add additive columns to complaint_locations
            await session.execute(text("ALTER TABLE public.complaint_locations ADD COLUMN IF NOT EXISTS city VARCHAR;"))
            await session.execute(text("ALTER TABLE public.complaint_locations ADD COLUMN IF NOT EXISTS state VARCHAR;"))
            logger.info("  + Added additive columns (city, state) to public.complaint_locations")

            # 3. Backfill existing NULL city records to Bengaluru / Karnataka
            res_c = await session.execute(
                text("UPDATE public.citizens SET city = 'Bengaluru', state = 'Karnataka' WHERE city IS NULL;")
            )
            res_loc = await session.execute(
                text("UPDATE public.complaint_locations SET city = 'Bengaluru', state = 'Karnataka' WHERE city IS NULL;")
            )
            logger.info("  + Backfilled citizens: %d rows updated", res_c.rowcount)
            logger.info("  + Backfilled complaint_locations: %d rows updated", res_loc.rowcount)

    logger.info("Migration committed successfully!")


if __name__ == "__main__":
    asyncio.run(run_migration())
