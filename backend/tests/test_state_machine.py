import pytest

from app.core.exceptions import ConflictError
from app.db.enums import ComplaintStatus, WorkStatus
from app.services.state_machine import assert_complaint_transition, assert_work_order_transition


def test_complaint_happy_path_transitions_allowed():
    assert_complaint_transition(ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED)
    assert_complaint_transition(ComplaintStatus.CONFIRMED, ComplaintStatus.ASSIGNED)
    assert_complaint_transition(ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS)
    assert_complaint_transition(ComplaintStatus.IN_PROGRESS, ComplaintStatus.RESOLVED)
    assert_complaint_transition(ComplaintStatus.RESOLVED, ComplaintStatus.VERIFIED)
    assert_complaint_transition(ComplaintStatus.VERIFIED, ComplaintStatus.CLOSED)
    assert_complaint_transition(ComplaintStatus.CLOSED, ComplaintStatus.REOPENED)


def test_complaint_return_to_in_progress_allowed():
    assert_complaint_transition(ComplaintStatus.RESOLVED, ComplaintStatus.IN_PROGRESS)


@pytest.mark.parametrize(
    "current,target",
    [
        (ComplaintStatus.SUBMITTED, ComplaintStatus.ASSIGNED),
        (ComplaintStatus.SUBMITTED, ComplaintStatus.CLOSED),
        (ComplaintStatus.CLOSED, ComplaintStatus.VERIFIED),
        (ComplaintStatus.REJECTED, ComplaintStatus.SUBMITTED),
        (ComplaintStatus.VERIFIED, ComplaintStatus.IN_PROGRESS),
    ],
)
def test_complaint_illegal_transitions_rejected(current, target):
    with pytest.raises(ConflictError):
        assert_complaint_transition(current, target)


def test_work_order_happy_path_transitions_allowed():
    assert_work_order_transition(WorkStatus.PENDING, WorkStatus.SCHEDULED)
    assert_work_order_transition(WorkStatus.SCHEDULED, WorkStatus.IN_PROGRESS)
    assert_work_order_transition(WorkStatus.IN_PROGRESS, WorkStatus.COMPLETED)
    assert_work_order_transition(WorkStatus.COMPLETED, WorkStatus.RETURNED)
    assert_work_order_transition(WorkStatus.RETURNED, WorkStatus.IN_PROGRESS)


@pytest.mark.parametrize(
    "current,target",
    [
        (WorkStatus.PENDING, WorkStatus.COMPLETED),
        (WorkStatus.COMPLETED, WorkStatus.IN_PROGRESS),
        (WorkStatus.CANCELLED, WorkStatus.PENDING),
    ],
)
def test_work_order_illegal_transitions_rejected(current, target):
    with pytest.raises(ConflictError):
        assert_work_order_transition(current, target)
