from datetime import datetime
from decimal import Decimal

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.enums import AccountStatus, AccountType, ExecutionProviderType, UserRole


def _pg_enum(enum_cls: type, name: str):
    return Enum(enum_cls, name=name, create_type=False, values_callable=lambda e: [m.value for m in e])


class User(Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str | None] = mapped_column(String, nullable=True)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    phone_number: Mapped[str | None] = mapped_column(String, nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String, nullable=True)
    role: Mapped[UserRole] = mapped_column(_pg_enum(UserRole, "user_role"), nullable=False)
    status: Mapped[AccountStatus] = mapped_column(
        _pg_enum(AccountStatus, "account_status"), nullable=False, default=AccountStatus.ACTIVE
    )
    must_change_password: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)


class Citizen(Base):
    __tablename__ = "citizens"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id"), primary_key=True)
    customer_ref: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    is_guest: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    account_type: Mapped[AccountType] = mapped_column(
        _pg_enum(AccountType, "account_type"), nullable=False, default=AccountType.INDIVIDUAL
    )
    organization_name: Mapped[str | None] = mapped_column(String, nullable=True)
    address: Mapped[str | None] = mapped_column(String, nullable=True)
    ward: Mapped[str | None] = mapped_column(String, nullable=True)
    city: Mapped[str | None] = mapped_column(String, nullable=True)
    state: Mapped[str | None] = mapped_column(String, nullable=True)
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6), nullable=True)

    user: Mapped[User] = relationship(User, lazy="joined")


class DepartmentOfficer(Base):
    __tablename__ = "department_officers"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id"), primary_key=True)
    employee_id: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    designation: Mapped[str | None] = mapped_column(String, nullable=True)
    department_id: Mapped[int] = mapped_column(Integer, ForeignKey("departments.department_id"), nullable=False)

    user: Mapped[User] = relationship(User, lazy="joined")


class ExecutionProvider(Base):
    __tablename__ = "execution_providers"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id"), primary_key=True)
    provider_id: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    provider_type: Mapped[ExecutionProviderType] = mapped_column(
        _pg_enum(ExecutionProviderType, "execution_provider_type"), nullable=False
    )
    organization_name: Mapped[str] = mapped_column(String, nullable=False)
    specialization: Mapped[str | None] = mapped_column(String, nullable=True)
    current_workload: Mapped[int | None] = mapped_column(Integer, default=0)

    user: Mapped[User] = relationship(User, lazy="joined")


class GovernmentAnalyst(Base):
    __tablename__ = "government_analysts"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id"), primary_key=True)
    employee_id: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    jurisdiction: Mapped[str | None] = mapped_column(String, nullable=True)

    user: Mapped[User] = relationship(User, lazy="joined")


class UserSession(Base):
    __tablename__ = "user_sessions"

    session_id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id"), nullable=False)
    token: Mapped[str] = mapped_column(String, nullable=False)
    login_time: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    expiry_time: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
