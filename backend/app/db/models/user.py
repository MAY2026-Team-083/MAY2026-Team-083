from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, String, func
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
    email_notifications: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    push_notifications: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sla_warnings: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    previous_login_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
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
    department_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("departments.department_id"), nullable=True)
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


class UserActivityLog(Base):
    __tablename__ = "user_activity_logs"

    log_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False)
    action: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    user: Mapped[User] = relationship(User, lazy="joined")


class SystemFeedback(Base):
    __tablename__ = "system_feedback"

    feedback_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    message: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    user: Mapped[User] = relationship(User, lazy="joined")
