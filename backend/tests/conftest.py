from __future__ import annotations

import os
import tempfile

# Must happen before any `app.*` import: app.core.config.settings is a
# module-level singleton built at import time, so the test DATABASE_URL has
# to already be in the environment. Points at the local docker-compose
# Postgres in backend/docker-compose.test.yml, never the real Supabase DB.
if "DATABASE_URL" not in os.environ:
    env_file = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env")
    if os.path.exists(env_file):
        with open(env_file, "r", encoding="utf-8") as f:
            for line in f:
                if line.startswith("DATABASE_URL="):
                    os.environ["DATABASE_URL"] = line.strip().split("=", 1)[1]
                    break

os.environ.setdefault(
    "DATABASE_URL", "postgresql+asyncpg://civicsaathi:civicsaathi@localhost:55432/civicsaathi_test"
)
os.environ.setdefault("JWT_SECRET", "test-secret-do-not-use-in-production-32bytes")
os.environ.setdefault("STORAGE_BACKEND", "supabase")

import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.api.deps import get_db
from app.core.security import create_access_token, hash_password
from app.db import models  # noqa: F401 — registers every mapped class on Base.metadata
from app.db.base import Base
from app.db.enums import (
    AccountStatus,
    AccountType,
    AiVerdict,
    AssignmentRole,
    ComplaintStatus,
    EvidenceRole,
    EvidenceType,
    ExecutionProviderType,
    ExportFormat,
    FinalDecision,
    Frequency,
    NotificationChannel,
    NotificationEvent,
    PriorityLevel,
    ProjectStatus,
    ReportType,
    SeverityLevel,
    TenderStatus,
    UserRole,
    WorkStatus,
)
from app.db.models.complaint import ComplaintCategory
from app.db.models.department import Department
from app.db.models.user import Citizen, DepartmentOfficer, ExecutionProvider, GovernmentAnalyst, User
from app.main import app

TEST_DATABASE_URL = os.environ["DATABASE_URL"]

# One (pg_type_name, Python enum) pair per Postgres enum type — verified live
# against the real Supabase schema (see .claude/plans). Recreated fresh each
# test session against the disposable local test DB.
_ENUM_TYPES: list[tuple[str, type]] = [
    ("user_role", UserRole),
    ("account_status", AccountStatus),
    ("account_type", AccountType),
    ("complaint_status", ComplaintStatus),
    ("execution_provider_type", ExecutionProviderType),
    ("evidence_type", EvidenceType),
    ("evidence_role", EvidenceRole),
    ("priority_level", PriorityLevel),
    ("severity_level", SeverityLevel),
    ("assignment_role", AssignmentRole),
    ("work_status", WorkStatus),
    ("notification_channel", NotificationChannel),
    ("notification_event", NotificationEvent),
    ("report_type", ReportType),
    ("export_format", ExportFormat),
    ("frequency", Frequency),
    ("ai_verdict", AiVerdict),
    ("final_decision", FinalDecision),
    ("tender_status", TenderStatus),
    ("project_status", ProjectStatus),
]


@pytest_asyncio.fixture(scope="session")
async def test_engine():
    target_url = TEST_DATABASE_URL
    connect_args = {"statement_cache_size": 0, "prepared_statement_cache_size": 0} if "postgresql" in target_url else {}
    try:
        engine = create_async_engine(target_url, connect_args=connect_args)
        async with engine.begin() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception:
        from app.core.config import settings
        target_url = settings.database_url
        connect_args = {"statement_cache_size": 0, "prepared_statement_cache_size": 0} if "postgresql" in target_url else {}
        engine = create_async_engine(target_url, connect_args=connect_args)

    try:
        async with engine.begin() as conn:
            # Re-create tables on target engine
            await conn.run_sync(Base.metadata.drop_all)
            await conn.run_sync(Base.metadata.create_all)
        yield engine
        await engine.dispose()
    except Exception as exc:
        import pytest
        pytest.exit(
            f"\n\n======================================================================\n"
            f"CRITICAL INFRASTRUCTURE FAILURE: Cannot connect to PostgreSQL database.\n"
            f"Target URL: {target_url}\n"
            f"Original Exception: {exc.__class__.__name__}: {exc}\n\n"
            f"HOW TO RESOLVE:\n"
            f"1. Ensure Docker Desktop is running or valid DATABASE_URL is configured.\n"
            f"2. Start the PostgreSQL test database container:\n"
            f"     docker compose -f backend/docker-compose.test.yml up -d\n"
            f"3. Re-run `uv run pytest`.\n"
            f"======================================================================\n",
            returncode=1,
        )


import uuid
from pathlib import Path
from typing import AsyncGenerator
from app.services.storage.base import StorageBackend
from app.core.exceptions import NotFoundError


class InMemoryStorageBackend(StorageBackend):
    def __init__(self) -> None:
        self._files: dict[str, bytes] = {}

    async def save(self, *, filename: str, content: bytes, content_type: str) -> str:
        suffix = Path(filename).suffix
        key = f"{uuid.uuid4().hex}{suffix}"
        self._files[key] = content
        return key

    async def load(self, key: str) -> bytes:
        if key not in self._files:
            raise NotFoundError("Stored file not found.")
        return self._files[key]

    async def stream(self, key: str, chunk_size: int = 64 * 1024) -> AsyncGenerator[bytes, None]:
        if key not in self._files:
            raise NotFoundError("Stored file not found.")
        data = self._files[key]
        for i in range(0, len(data), chunk_size):
            yield data[i : i + chunk_size]

    async def delete(self, key: str) -> None:
        self._files.pop(key, None)


import pytest

@pytest.fixture(autouse=True)
def mock_storage_backend(monkeypatch):
    storage = InMemoryStorageBackend()
    monkeypatch.setattr("app.services.media_service.get_storage_backend", lambda: storage)


@pytest_asyncio.fixture
async def db_session(test_engine):
    """One SAVEPOINT-wrapped connection per test: application code calling
    `session.commit()` only ends the savepoint (a new one starts
    automatically), while the outer transaction is rolled back here so no
    test's writes leak into the next."""
    from app.core.cache import reference_data_cache
    reference_data_cache.clear()

    connection = await test_engine.connect()
    outer_transaction = await connection.begin()
    session_factory = async_sessionmaker(
        bind=connection, expire_on_commit=False, join_transaction_mode="create_savepoint"
    )
    session = session_factory()
    try:
        yield session
    finally:
        await session.close()
        await outer_transaction.rollback()
        await connection.close()


@pytest_asyncio.fixture
async def client(db_session):
    async def _override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


def make_headers(user_id: int, role: UserRole) -> dict[str, str]:
    token, _ = create_access_token(user_id=user_id, role=role.value, session_id="test-session")
    return {"Authorization": f"Bearer {token}"}


async def create_citizen(db_session, *, email: str = "citizen@example.com", password: str = "password123") -> User:
    user = User(full_name="Test Citizen", email=email, password_hash=hash_password(password), role=UserRole.CITIZEN)
    db_session.add(user)
    await db_session.flush()
    db_session.add(Citizen(user_id=user.user_id, customer_ref=f"CUST-{user.user_id:06d}"))
    await db_session.commit()
    return user


async def create_department(db_session, *, name: str = "Roads Department") -> Department:
    department = Department(department_name=name)
    db_session.add(department)
    await db_session.commit()
    return department


async def create_officer(db_session, *, department: Department, email: str = "officer@example.com") -> User:
    user = User(full_name="Test Officer", email=email, password_hash=hash_password("password123"), role=UserRole.DEPARTMENT_OFFICER)
    db_session.add(user)
    await db_session.flush()
    db_session.add(
        DepartmentOfficer(user_id=user.user_id, employee_id=f"EMP-{user.user_id}", department_id=department.department_id)
    )
    await db_session.commit()
    return user


async def create_provider(db_session, *, email: str = "provider@example.com") -> User:
    user = User(full_name="Test Provider", email=email, password_hash=hash_password("password123"), role=UserRole.EXECUTION_PROVIDER)
    db_session.add(user)
    await db_session.flush()
    db_session.add(
        ExecutionProvider(
            user_id=user.user_id,
            provider_id=f"EP-{user.user_id}",
            provider_type=ExecutionProviderType.IN_HOUSE,
            organization_name="In-house crew",
        )
    )
    await db_session.commit()
    return user


async def create_analyst(db_session, *, email: str = "analyst@example.com") -> User:
    user = User(full_name="Test Analyst", email=email, password_hash=hash_password("password123"), role=UserRole.GOVERNMENT_ANALYST)
    db_session.add(user)
    await db_session.flush()
    db_session.add(GovernmentAnalyst(user_id=user.user_id, employee_id=f"AN-{user.user_id}"))
    await db_session.commit()
    return user


async def create_category(db_session, *, name: str = "Potholes") -> ComplaintCategory:
    category = ComplaintCategory(category_name=name)
    db_session.add(category)
    await db_session.commit()
    return category
