import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import (
    ai,
    analytics,
    assignments,
    auth,
    categories,
    complaints,
    departments,
    escalations,
    locations,
    media,
    notifications,
    reports,
    tenders,
    projects,
    users,
    work_order_batches,
    work_orders,
    search,
)


from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging

logger = logging.getLogger(__name__)

configure_logging()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.demo_seed_enabled or settings.auto_seed_development_data:
        logger.info("[DEMO SEED] Automatic demonstration data seeding check enabled (version %s)", settings.demo_seed_version)
        from app.db.session import AsyncSessionLocal
        from app.services.seed_service import SeedService

        async with AsyncSessionLocal() as session:
            await SeedService(session).ensure_demo_dataset(version=settings.demo_seed_version, verbose=True)
    else:
        logger.info("[DEMO SEED] Automatic demonstration data seeding disabled (DEMO_SEED_ENABLED=false)")
    yield



app = FastAPI(title="CivicSaathi API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

API_V1_PREFIX = "/api/v1"
for router_module in (
    auth,
    users,
    departments,
    complaints,
    categories,
    locations,
    media,
    assignments,
    work_orders,
    work_order_batches,
    notifications,
    reports,
    escalations,
    ai,
    analytics,
    tenders,
    projects,
    search,
):

    app.include_router(router_module.router, prefix=API_V1_PREFIX)



@app.get("/health")
async def health_check():
    return {"status": "ok"}
