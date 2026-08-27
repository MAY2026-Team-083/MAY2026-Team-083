"""Single source of truth for the two state machines the API docs describe:
complaint_status (docs/.../03,06,08,09-*.md) and work_status
(docs/.../08,09-*.md). Every service that transitions either field goes
through here so the legal-transition rules live in exactly one place.

Some edges below (SUBMITTED->ACKNOWLEDGED->UNDER_REVIEW, *->REJECTED,
WorkStatus.CANCELLED) are documented in the ERD/API docs' state-machine
comments but have no endpoint that actually triggers them anywhere in the
12-file spec — see misc/gaps/assumption_tobe_takecared.md. They're kept as
valid graph edges (not reachable today, but the state machine already
understands them) rather than removed, per the "stable interface" gap
convention: a future endpoint just needs to call assert_*_transition(), not
redesign this table.
"""

from app.core.exceptions import ConflictError
from app.db.enums import ComplaintStatus, WorkStatus

COMPLAINT_TRANSITIONS: dict[ComplaintStatus, set[ComplaintStatus]] = {
    ComplaintStatus.SUBMITTED: {ComplaintStatus.ACKNOWLEDGED, ComplaintStatus.CONFIRMED, ComplaintStatus.ASSIGNED, ComplaintStatus.REJECTED},
    ComplaintStatus.ACKNOWLEDGED: {ComplaintStatus.UNDER_REVIEW, ComplaintStatus.CONFIRMED, ComplaintStatus.ASSIGNED, ComplaintStatus.REJECTED},
    ComplaintStatus.UNDER_REVIEW: {ComplaintStatus.CONFIRMED, ComplaintStatus.ASSIGNED, ComplaintStatus.REJECTED},
    ComplaintStatus.CONFIRMED: {ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS, ComplaintStatus.REJECTED},
    ComplaintStatus.ASSIGNED: {ComplaintStatus.IN_PROGRESS, ComplaintStatus.CONFIRMED, ComplaintStatus.REJECTED},
    ComplaintStatus.IN_PROGRESS: {ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED},
    ComplaintStatus.RESOLVED: {ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED, ComplaintStatus.IN_PROGRESS},
    ComplaintStatus.VERIFIED: {ComplaintStatus.CLOSED, ComplaintStatus.RESOLVED},
    ComplaintStatus.CLOSED: {ComplaintStatus.REOPENED},
    ComplaintStatus.REJECTED: set(),
    ComplaintStatus.REOPENED: set(),
}


WORK_ORDER_TRANSITIONS: dict[WorkStatus, set[WorkStatus]] = {
    WorkStatus.PENDING: {WorkStatus.SCHEDULED, WorkStatus.IN_PROGRESS, WorkStatus.CANCELLED},
    WorkStatus.SCHEDULED: {WorkStatus.IN_PROGRESS, WorkStatus.CANCELLED},
    WorkStatus.IN_PROGRESS: {WorkStatus.COMPLETED, WorkStatus.CANCELLED},
    WorkStatus.COMPLETED: {WorkStatus.RETURNED},
    WorkStatus.RETURNED: {WorkStatus.IN_PROGRESS, WorkStatus.CANCELLED},
    WorkStatus.CANCELLED: set(),
}


def assert_complaint_transition(current: ComplaintStatus, target: ComplaintStatus) -> None:
    if target not in COMPLAINT_TRANSITIONS.get(current, set()):
        raise ConflictError(f"Cannot move complaint from {current.value} to {target.value}.")


def assert_work_order_transition(current: WorkStatus, target: WorkStatus) -> None:
    if target not in WORK_ORDER_TRANSITIONS.get(current, set()):
        raise ConflictError(f"Cannot move work order from {current.value} to {target.value}.")
