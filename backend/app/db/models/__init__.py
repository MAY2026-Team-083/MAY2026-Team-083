"""Import every model module so `Base.metadata` is fully populated before any
`create_all()`/mapper configuration runs (needed for cross-file ForeignKey
string references to resolve, and for tests that build the schema from these
models directly)."""

from app.db.models import (  # noqa: F401
    assignment,
    complaint,
    department,
    evidence,
    feedback,
    notification,

    policy,
    report,
    tender,
    user,
    verification,
    work_order,
    operational_template,
)
