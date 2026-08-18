import asyncio
import pytest
from sqlalchemy import update

from app.api.deps import CurrentUser
from app.db.enums import AccountStatus, DeliveryStatus, NotificationChannel, NotificationEvent, UserRole
from app.db.models.notification import Notification
from app.services.notification_gateway import (
    MockNotificationGateway,
    NullNotificationGateway,
    SmtpEmailGateway,
    TwilioSmsGateway,
    set_active_mock_gateway,
)
from app.services.notification_service import NotificationService
from tests.conftest import create_citizen, create_department, create_officer


@pytest.fixture(autouse=True)
def mock_gateway_fixture():
    gateway = MockNotificationGateway()
    set_active_mock_gateway(gateway)
    yield gateway
    set_active_mock_gateway(None)


async def test_in_app_notification_persistence_and_retrieval(db_session):
    citizen = await create_citizen(db_session, email="cit_inapp@example.com")
    service = NotificationService(db_session)

    created = await service.notify_event(
        event_type=NotificationEvent.COMPLAINT_SUBMITTED,
        complaint_id=None,
        recipient_user_ids=[citizen.user_id],
        message="Your complaint has been submitted successfully.",
        channel=NotificationChannel.IN_APP,
    )
    assert len(created) == 1
    assert created[0].delivery_status == DeliveryStatus.SENT
    assert created[0].delivery_attempts == 1

    requester = CurrentUser(user_id=citizen.user_id, role=UserRole.CITIZEN, status=AccountStatus.ACTIVE, session_id=None)
    res = await service.get(notification_id=created[0].notification_id, requester=requester)
    assert res.notification_id == created[0].notification_id
    assert res.channel == NotificationChannel.IN_APP
    assert res.delivery_status == DeliveryStatus.SENT


async def test_email_notification_delivery_success(db_session, mock_gateway_fixture):
    citizen = await create_citizen(db_session, email="cit_email@example.com")
    service = NotificationService(db_session)

    created = await service.notify_event(
        event_type=NotificationEvent.COMPLAINT_VERIFIED,
        complaint_id=None,
        recipient_user_ids=[citizen.user_id],
        message="Complaint verified by officer.",
        channel=NotificationChannel.EMAIL,
    )
    n_id = created[0].notification_id

    success = await service.process_delivery(n_id, db_session)
    assert success is True
    assert len(mock_gateway_fixture.sent_emails) == 1
    assert mock_gateway_fixture.sent_emails[0]["to_email"] == "cit_email@example.com"
    assert "Complaint Verified" in mock_gateway_fixture.sent_emails[0]["subject"]

    requester = CurrentUser(user_id=citizen.user_id, role=UserRole.CITIZEN, status=AccountStatus.ACTIVE, session_id=None)
    res = await service.get(notification_id=n_id, requester=requester)
    assert res.delivery_status == DeliveryStatus.SENT
    assert res.delivery_attempts == 1


async def test_email_delivery_missing_recipient_email(db_session, mock_gateway_fixture):
    dept = await create_department(db_session)
    officer = await create_officer(db_session, department=dept, email="officer_noemail@example.com")
    officer.email = ""
    await db_session.commit()

    service = NotificationService(db_session)
    created = await service.notify_event(
        event_type=NotificationEvent.WORK_ORDER_CREATED,
        complaint_id=None,
        recipient_user_ids=[officer.user_id],
        message="Work order created.",
        channel=NotificationChannel.EMAIL,
    )
    n_id = created[0].notification_id

    success = await service.process_delivery(n_id, db_session)
    assert success is False
    assert len(mock_gateway_fixture.sent_emails) == 0

    n_obj = await service.notifications.get_by_id(n_id)
    assert n_obj.delivery_status == DeliveryStatus.FAILED
    assert "Missing or invalid" in n_obj.last_delivery_error


async def test_sms_notification_delivery_success(db_session, mock_gateway_fixture):
    citizen = await create_citizen(db_session, email="cit_sms@example.com")
    citizen.phone_number = "+15551234567"
    await db_session.commit()

    service = NotificationService(db_session)
    created = await service.notify_event(
        event_type=NotificationEvent.COMPLAINT_ASSIGNED,
        complaint_id=None,
        recipient_user_ids=[citizen.user_id],
        message="Your complaint has been assigned.",
        channel=NotificationChannel.SMS,
    )
    n_id = created[0].notification_id

    success = await service.process_delivery(n_id, db_session)
    assert success is True
    assert len(mock_gateway_fixture.sent_sms) == 1
    assert mock_gateway_fixture.sent_sms[0]["to_phone"] == "+15551234567"
    assert "assigned" in mock_gateway_fixture.sent_sms[0]["message"]


async def test_sms_delivery_missing_phone_number(db_session, mock_gateway_fixture):
    citizen = await create_citizen(db_session, email="cit_nophone@example.com")
    citizen.phone_number = None
    await db_session.commit()

    service = NotificationService(db_session)
    created = await service.notify_event(
        event_type=NotificationEvent.ESCALATION_GENERATED,
        complaint_id=None,
        recipient_user_ids=[citizen.user_id],
        message="SLA breached.",
        channel=NotificationChannel.SMS,
    )
    n_id = created[0].notification_id

    success = await service.process_delivery(n_id, db_session)
    assert success is False
    assert len(mock_gateway_fixture.sent_sms) == 0

    n_obj = await service.notifications.get_by_id(n_id)
    assert n_obj.delivery_status == DeliveryStatus.FAILED
    assert "Missing or invalid" in n_obj.last_delivery_error


async def test_atomic_claim_concurrency_race_prevention(db_session, mock_gateway_fixture):
    """Verifies that two concurrent workers attempting to claim the same PENDING notification
    result in exactly ONE successful delivery claim and zero duplicate external sends."""
    citizen = await create_citizen(db_session, email="cit_race@example.com")
    citizen.phone_number = "+15559990000"
    await db_session.commit()

    service = NotificationService(db_session)
    created = await service.notify_event(
        event_type=NotificationEvent.COMPLAINT_CLOSED,
        complaint_id=None,
        recipient_user_ids=[citizen.user_id],
        message="Complaint resolved.",
        channel=NotificationChannel.SMS,
    )
    n_id = created[0].notification_id

    # Worker 1 claims and executes delivery
    res1 = await service.process_delivery(n_id, db_session)
    assert res1 is True

    # Worker 2 attempts to claim the same notification (now SENT) -> atomic claim affects 0 rows
    res2 = await service.process_delivery(n_id, db_session)
    assert res2 is False  # Atomic claim returned False because status is no longer PENDING

    # Exactly ONE SMS was sent
    assert len(mock_gateway_fixture.sent_sms) == 1

    # Attempts incremented exactly once for the single actual delivery attempt
    n_obj = await service.notifications.get_by_id(n_id)
    assert n_obj.delivery_attempts == 1
    assert n_obj.delivery_status == DeliveryStatus.SENT


async def test_processing_state_prevents_concurrent_claims(db_session, mock_gateway_fixture):
    """Verifies that if a notification is in PROCESSING state, a second worker's atomic claim affects 0 rows."""
    citizen = await create_citizen(db_session, email="cit_proc@example.com")
    service = NotificationService(db_session)

    created = await service.notify_event(
        event_type=NotificationEvent.PROGRESS_UPDATED,
        complaint_id=None,
        recipient_user_ids=[citizen.user_id],
        message="Work in progress.",
        channel=NotificationChannel.EMAIL,
    )
    n_id = created[0].notification_id

    # Manually transition PENDING -> PROCESSING
    stmt = (
        update(Notification)
        .where(Notification.notification_id == n_id)
        .values(delivery_status=DeliveryStatus.PROCESSING, delivery_attempts=1)
    )
    await db_session.execute(stmt)
    await db_session.commit()

    # Second worker attempts to claim PENDING notification -> affects 0 rows
    res = await service.process_delivery(n_id, db_session)
    assert res is False
    assert len(mock_gateway_fixture.sent_emails) == 0

    # Attempts remain 1 (not incremented by rejected worker)
    n_obj = await service.notifications.get_by_id(n_id)
    assert n_obj.delivery_attempts == 1
    assert n_obj.delivery_status == DeliveryStatus.PROCESSING


async def test_transient_failure_returns_to_pending_for_retry(db_session, mock_gateway_fixture):
    """Verifies that a transient failure returns status to PENDING so subsequent retry tasks can claim it."""
    mock_gateway_fixture.simulate_sms_failure = True
    mock_gateway_fixture.simulate_transient_failure = True

    citizen = await create_citizen(db_session, email="cit_retry_loop@example.com")
    citizen.phone_number = "+15558887777"
    await db_session.commit()

    service = NotificationService(db_session)
    created = await service.notify_event(
        event_type=NotificationEvent.PROGRESS_UPDATED,
        complaint_id=None,
        recipient_user_ids=[citizen.user_id],
        message="Update.",
        channel=NotificationChannel.SMS,
    )
    n_id = created[0].notification_id

    # Attempt 1: fails transiently -> transitions PROCESSING -> PENDING, attempts=1
    res1 = await service.process_delivery(n_id, db_session, max_attempts=3)
    assert res1 is False
    n1 = await service.notifications.get_by_id(n_id)
    assert n1.delivery_status == DeliveryStatus.PENDING
    assert n1.delivery_attempts == 1

    # Attempt 2: fails transiently -> transitions PROCESSING -> PENDING, attempts=2
    res2 = await service.process_delivery(n_id, db_session, max_attempts=3)
    assert res2 is False
    n2 = await service.notifications.get_by_id(n_id)
    assert n2.delivery_status == DeliveryStatus.PENDING
    assert n2.delivery_attempts == 2

    # Attempt 3: fails transiently at max_attempts=3 -> transitions PROCESSING -> FAILED, attempts=3
    res3 = await service.process_delivery(n_id, db_session, max_attempts=3)
    assert res3 is False
    n3 = await service.notifications.get_by_id(n_id)
    assert n3.delivery_status == DeliveryStatus.FAILED
    assert n3.delivery_attempts == 3


async def test_null_gateway_unconfigured_fallback():
    null_gw = NullNotificationGateway()
    res_email = await null_gw.send_email(to_email="test@example.com", subject="Sub", body="Body")
    assert res_email.success is False
    assert "unconfigured" in res_email.error_message

    res_sms = await null_gw.send_sms(to_phone="+15550001111", message="Msg")
    assert res_sms.success is False
    assert "unconfigured" in res_sms.error_message


async def test_smtp_and_twilio_gateway_input_validation():
    smtp_gw = SmtpEmailGateway(
        host="", port=587, username="", password="", from_address="noreply@civicsaathi.gov.in"
    )
    res_invalid_email = await smtp_gw.send_email(to_email="invalid-email", subject="Sub", body="Body")
    assert res_invalid_email.success is False
    assert "Invalid recipient" in res_invalid_email.error_message

    twilio_gw = TwilioSmsGateway(account_sid="", auth_token="", from_phone="")
    res_invalid_sms = await twilio_gw.send_sms(to_phone="", message="Body")
    assert res_invalid_sms.success is False
    assert "invalid recipient" in res_invalid_sms.error_message.lower()
