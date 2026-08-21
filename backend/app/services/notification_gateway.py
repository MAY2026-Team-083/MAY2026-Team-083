import asyncio
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from email.message import EmailMessage
import logging
import smtplib

import httpx

from app.core.config import settings
from app.db.enums import NotificationChannel

logger = logging.getLogger(__name__)


@dataclass
class DeliveryResult:
    success: bool
    channel: NotificationChannel
    error_message: str | None = None
    is_transient: bool = False


class NotificationGateway(ABC):
    @abstractmethod
    async def send_email(self, *, to_email: str, subject: str, body: str) -> DeliveryResult:
        """Send an email notification."""
        pass

    @abstractmethod
    async def send_sms(self, *, to_phone: str, message: str) -> DeliveryResult:
        """Send an SMS notification."""
        pass


class SmtpEmailGateway(NotificationGateway):
    def __init__(
        self,
        *,
        host: str,
        port: int,
        username: str,
        password: str,
        from_address: str,
        use_tls: bool = True,
        timeout: float = 5.0,
    ) -> None:
        self.host = host
        self.port = port
        self.username = username
        self.password = password
        self.from_address = from_address
        self.use_tls = use_tls
        self.timeout = timeout

    async def send_email(self, *, to_email: str, subject: str, body: str) -> DeliveryResult:
        if not to_email or "@" not in to_email:
            logger.warning("Email delivery skipped: invalid recipient address format.")
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                error_message="Invalid recipient email address.",
                is_transient=False,
            )

        if not self.host:
            logger.warning("Email delivery skipped: SMTP host is unconfigured.")
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                error_message="SMTP host unconfigured.",
                is_transient=False,
            )

        def _send_sync() -> None:
            msg = EmailMessage()
            msg["Subject"] = subject
            msg["From"] = self.from_address
            msg["To"] = to_email
            msg.set_content(body)

            if self.port == 465:
                with smtplib.SMTP_SSL(self.host, self.port, timeout=self.timeout) as server:
                    if self.username and self.password:
                        server.login(self.username, self.password)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(self.host, self.port, timeout=self.timeout) as server:
                    if self.use_tls:
                        server.starttls()
                    if self.username and self.password:
                        server.login(self.username, self.password)
                    server.send_message(msg)

        try:
            await asyncio.to_thread(_send_sync)
            logger.info("Email notification delivered successfully to domain %s", to_email.split("@")[-1])
            return DeliveryResult(success=True, channel=NotificationChannel.EMAIL)
        except (smtplib.SMTPException, TimeoutError, OSError) as exc:
            logger.error("SMTP email delivery failed category=%s", exc.__class__.__name__)
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                error_message=f"SMTP error: {exc.__class__.__name__}",
                is_transient=True,
            )
        except Exception as exc:
            logger.error("Unexpected email delivery error category=%s", exc.__class__.__name__)
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                error_message=f"Email error: {exc.__class__.__name__}",
                is_transient=False,
            )

    async def send_sms(self, *, to_phone: str, message: str) -> DeliveryResult:
        return DeliveryResult(
            success=False,
            channel=NotificationChannel.SMS,
            error_message="Email gateway does not support SMS.",
            is_transient=False,
        )


class TwilioSmsGateway(NotificationGateway):
    def __init__(
        self,
        *,
        account_sid: str,
        auth_token: str,
        from_phone: str,
        timeout: float = 5.0,
    ) -> None:
        self.account_sid = account_sid
        self.auth_token = auth_token
        self.from_phone = from_phone
        self.timeout = timeout

    async def send_sms(self, *, to_phone: str, message: str) -> DeliveryResult:
        if not to_phone or not to_phone.strip():
            logger.warning("SMS delivery skipped: missing recipient phone number.")
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.SMS,
                error_message="Invalid recipient phone number.",
                is_transient=False,
            )

        if not self.account_sid or not self.auth_token:
            logger.warning("SMS delivery skipped: Twilio credentials unconfigured.")
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.SMS,
                error_message="Twilio credentials unconfigured.",
                is_transient=False,
            )

        url = f"https://api.twilio.com/2010-04-01/Accounts/{self.account_sid}/Messages.json"
        data = {
            "From": self.from_phone,
            "To": to_phone,
            "Body": message,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                resp = await client.post(
                    url,
                    data=data,
                    auth=(self.account_sid, self.auth_token),
                )
                if resp.status_code in (200, 201):
                    logger.info("SMS notification delivered successfully via Twilio.")
                    return DeliveryResult(success=True, channel=NotificationChannel.SMS)
                
                is_transient = resp.status_code in (429, 500, 502, 503, 504)
                logger.error("Twilio SMS API rejected request status_code=%d", resp.status_code)
                return DeliveryResult(
                    success=False,
                    channel=NotificationChannel.SMS,
                    error_message=f"Twilio HTTP {resp.status_code}",
                    is_transient=is_transient,
                )
        except (httpx.TimeoutException, httpx.NetworkError) as exc:
            logger.error("Twilio SMS delivery network error category=%s", exc.__class__.__name__)
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.SMS,
                error_message=f"Network error: {exc.__class__.__name__}",
                is_transient=True,
            )
        except Exception as exc:
            logger.error("Unexpected SMS delivery failure category=%s", exc.__class__.__name__)
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.SMS,
                error_message=f"SMS error: {exc.__class__.__name__}",
                is_transient=False,
            )

    async def send_email(self, *, to_email: str, subject: str, body: str) -> DeliveryResult:
        return DeliveryResult(
            success=False,
            channel=NotificationChannel.EMAIL,
            error_message="SMS gateway does not support email.",
            is_transient=False,
        )


class MockNotificationGateway(NotificationGateway):
    def __init__(self) -> None:
        self.sent_emails: list[dict] = []
        self.sent_sms: list[dict] = []
        self.simulate_email_failure: bool = False
        self.simulate_sms_failure: bool = False
        self.simulate_transient_failure: bool = False

    async def send_email(self, *, to_email: str, subject: str, body: str) -> DeliveryResult:
        if not to_email or "@" not in to_email:
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                error_message="Invalid recipient email address.",
                is_transient=False,
            )
        if self.simulate_email_failure:
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.EMAIL,
                error_message="Simulated email provider failure",
                is_transient=self.simulate_transient_failure,
            )
        self.sent_emails.append({"to_email": to_email, "subject": subject, "body": body})
        return DeliveryResult(success=True, channel=NotificationChannel.EMAIL)

    async def send_sms(self, *, to_phone: str, message: str) -> DeliveryResult:
        if not to_phone or not to_phone.strip():
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.SMS,
                error_message="Invalid recipient phone number.",
                is_transient=False,
            )
        if self.simulate_sms_failure:
            return DeliveryResult(
                success=False,
                channel=NotificationChannel.SMS,
                error_message="Simulated SMS provider failure",
                is_transient=self.simulate_transient_failure,
            )
        self.sent_sms.append({"to_phone": to_phone, "message": message})
        return DeliveryResult(success=True, channel=NotificationChannel.SMS)


class NullNotificationGateway(NotificationGateway):
    async def send_email(self, *, to_email: str, subject: str, body: str) -> DeliveryResult:
        logger.warning("Email delivery skipped: gateway unconfigured.")
        return DeliveryResult(
            success=False,
            channel=NotificationChannel.EMAIL,
            error_message="Email gateway unconfigured.",
            is_transient=False,
        )

    async def send_sms(self, *, to_phone: str, message: str) -> DeliveryResult:
        logger.warning("SMS delivery skipped: gateway unconfigured.")
        return DeliveryResult(
            success=False,
            channel=NotificationChannel.SMS,
            error_message="SMS gateway unconfigured.",
            is_transient=False,
        )


_active_mock_gateway: MockNotificationGateway | None = None


def set_active_mock_gateway(gateway: MockNotificationGateway | None) -> None:
    global _active_mock_gateway
    _active_mock_gateway = gateway


def get_notification_gateway() -> NotificationGateway:
    if _active_mock_gateway is not None:
        return _active_mock_gateway

    email_gw: NotificationGateway = NullNotificationGateway()
    sms_gw: NotificationGateway = NullNotificationGateway()

    if settings.email_provider.lower() == "smtp":
        email_gw = SmtpEmailGateway(
            host=settings.email_host,
            port=settings.email_port,
            username=settings.email_username,
            password=settings.email_password,
            from_address=settings.email_from,
            use_tls=settings.email_use_tls,
            timeout=settings.email_timeout_seconds,
        )

    if settings.sms_provider.lower() == "twilio":
        sms_gw = TwilioSmsGateway(
            account_sid=settings.sms_account_sid,
            auth_token=settings.sms_auth_token,
            from_phone=settings.sms_from,
            timeout=settings.sms_timeout_seconds,
        )

    class CompositeNotificationGateway(NotificationGateway):
        def __init__(self, email: NotificationGateway, sms: NotificationGateway) -> None:
            self._email = email
            self._sms = sms

        async def send_email(self, *, to_email: str, subject: str, body: str) -> DeliveryResult:
            return await self._email.send_email(to_email=to_email, subject=subject, body=body)

        async def send_sms(self, *, to_phone: str, message: str) -> DeliveryResult:
            return await self._sms.send_sms(to_phone=to_phone, message=message)

    return CompositeNotificationGateway(email_gw, sms_gw)
