import pytest
from sqlalchemy import select

from app.core.config import Settings
from app.core.security import verify_password
from app.db.enums import AccountStatus, UserRole
from app.db.models.complaint import ComplaintCategory
from app.db.models.department import Department
from app.db.models.policy import SLAPolicy
from app.db.models.user import User
from app.services.seed_service import SeedService


@pytest.mark.asyncio
async def test_seed_empty_database(db_session):
    service = SeedService(db_session)
    summary = await service.ensure_development_data(verbose=False)

    assert summary["departments_created"] == 5
    assert summary["categories_created"] == 5
    assert summary["sla_policies_created"] == 5
    assert summary["users_created"] == 4

    depts = (await db_session.scalars(select(Department))).all()
    cats = (await db_session.scalars(select(ComplaintCategory))).all()
    users = (await db_session.scalars(select(User))).all()

    assert len(depts) == 5
    assert len(cats) == 5
    assert len(users) == 4


@pytest.mark.asyncio
async def test_seed_fully_seeded_database_idempotent(db_session):
    service = SeedService(db_session)
    summary1 = await service.ensure_development_data(verbose=False)
    assert summary1["users_created"] == 4

    summary2 = await service.ensure_development_data(verbose=False)
    assert summary2["departments_created"] == 0
    assert summary2["categories_created"] == 0
    assert summary2["sla_policies_created"] == 0
    assert summary2["users_created"] == 0

    assert summary2["departments_skipped"] == 5
    assert summary2["categories_skipped"] == 5
    assert summary2["sla_policies_skipped"] == 5
    assert summary2["users_skipped"] == 4


@pytest.mark.asyncio
async def test_seed_partially_seeded_database(db_session):
    # Pre-create 1 department and 1 category
    dept = Department(department_name="Roads & Transport Department", description="Pre-existing dept")
    cat = ComplaintCategory(category_name="Roads & Infrastructure")
    db_session.add_all([dept, cat])
    await db_session.commit()

    service = SeedService(db_session)
    summary = await service.ensure_development_data(verbose=False)

    assert summary["departments_created"] == 4
    assert summary["departments_skipped"] == 1
    assert summary["categories_created"] == 4
    assert summary["categories_skipped"] == 1
    assert summary["users_created"] == 4


@pytest.mark.asyncio
async def test_existing_user_password_not_overwritten(db_session):
    # Pre-create test citizen with custom password hash
    custom_pwd_hash = "$2b$04$preExistingCustomHashForTest123"
    pre_user = User(
        full_name="Custom Citizen Name",
        email="citizen.test@civicsaathi.gov.in",
        password_hash=custom_pwd_hash,
        role=UserRole.CITIZEN,
        status=AccountStatus.ACTIVE,
    )
    db_session.add(pre_user)
    await db_session.commit()

    service = SeedService(db_session)
    summary = await service.ensure_development_data(verbose=False)

    assert summary["users_skipped"] >= 1

    user_check = await db_session.scalar(select(User).where(User.email == "citizen.test@civicsaathi.gov.in"))
    assert user_check.password_hash == custom_pwd_hash
    assert user_check.full_name == "Custom Citizen Name"


@pytest.mark.asyncio
async def test_existing_user_role_not_overwritten(db_session):
    pre_user = User(
        full_name="Custom Officer Role User",
        email="officer.test@civicsaathi.gov.in",
        password_hash="custom_hash",
        role=UserRole.GOVERNMENT_ANALYST,
        status=AccountStatus.ACTIVE,
    )
    db_session.add(pre_user)
    await db_session.commit()

    service = SeedService(db_session)
    summary = await service.ensure_development_data(verbose=False)

    user_check = await db_session.scalar(select(User).where(User.email == "officer.test@civicsaathi.gov.in"))
    assert user_check.role == UserRole.GOVERNMENT_ANALYST


@pytest.mark.asyncio
async def test_existing_department_details_not_overwritten(db_session):
    dept = Department(
        department_name="Roads & Transport Department",
        description="Custom description that must not be overwritten",
    )
    db_session.add(dept)
    await db_session.commit()

    service = SeedService(db_session)
    summary = await service.ensure_development_data(verbose=False)

    dept_check = await db_session.scalar(select(Department).where(Department.department_name == "Roads & Transport Department"))
    assert dept_check.description == "Custom description that must not be overwritten"


@pytest.mark.asyncio
async def test_existing_category_not_overwritten(db_session):
    cat = ComplaintCategory(category_name="Roads & Infrastructure")
    db_session.add(cat)
    await db_session.commit()

    service = SeedService(db_session)
    summary = await service.ensure_development_data(verbose=False)

    cats = (await db_session.scalars(select(ComplaintCategory).where(ComplaintCategory.category_name == "Roads & Infrastructure"))).all()
    assert len(cats) == 1


@pytest.mark.asyncio
async def test_email_case_insensitivity_handling(db_session):
    pre_user = User(
        full_name="Test Citizen",
        email="citizen.test@civicsaathi.gov.in",
        password_hash="hash_abc",
        role=UserRole.CITIZEN,
        status=AccountStatus.ACTIVE,
    )
    db_session.add(pre_user)
    await db_session.commit()

    service = SeedService(db_session)
    summary = await service.ensure_development_data(verbose=False)

    matching_users = (await db_session.scalars(select(User).where(User.email == "citizen.test@civicsaathi.gov.in"))).all()
    assert len(matching_users) == 1


@pytest.mark.asyncio
async def test_config_defaults_safe_for_production(monkeypatch):
    monkeypatch.delenv("AUTO_SEED_DEVELOPMENT_DATA", raising=False)
    s = Settings(_env_file=None)
    assert s.auto_seed_development_data is False
    assert s.environment == "development"


@pytest.mark.asyncio
async def test_environment_safety_guard(monkeypatch):
    from app.main import lifespan
    from fastapi import FastAPI

    # Mock environment as production
    s = Settings()
    s.auto_seed_development_data = True
    s.environment = "production"

    monkeypatch.setattr("app.main.settings", s)

    ran_seed = False

    def _fake_seed(*args, **kwargs):
        nonlocal ran_seed
        ran_seed = True

    monkeypatch.setattr("app.services.seed_service.SeedService.ensure_development_data", _fake_seed)

    app = FastAPI(lifespan=lifespan)
    async with lifespan(app):
        pass

    assert ran_seed is False
