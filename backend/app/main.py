from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import (
    ai,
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
    users,
    work_order_batches,
    work_orders,
)
from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging

configure_logging()

app = FastAPI(title="CivicSaathi API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_exception_handlers(app)

# tenders.py (Tender/Project management) is intentionally NOT mounted here —
# OUT-OF-CORE-FLOW, see misc/gaps/assumption_tobe_takecared.md.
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
):
    app.include_router(router_module.router, prefix=API_V1_PREFIX)


@app.get("/health")
async def health_check():
    return {"status": "ok"}
