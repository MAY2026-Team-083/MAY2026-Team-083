"""Python mirrors of the 20 Postgres enum types already live in Supabase.

Verified by direct read-only introspection of the live database (see the plan
at .claude/plans — schema matches docs/Project_docs_offical/04_ERD/civicsaath_erd.dbml
exactly, member-for-member). Used both as SQLAlchemy column types
(`create_type=False` since the Postgres types already exist) and directly as
Pydantic field types so the wire format matches the enum member names.
"""

from enum import Enum


class UserRole(str, Enum):
    CITIZEN = "CITIZEN"
    DEPARTMENT_OFFICER = "DEPARTMENT_OFFICER"
    EXECUTION_PROVIDER = "EXECUTION_PROVIDER"
    GOVERNMENT_ANALYST = "GOVERNMENT_ANALYST"
    ADMIN = "ADMIN"


class AccountStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    SUSPENDED = "SUSPENDED"
    PENDING_VERIFICATION = "PENDING_VERIFICATION"


class AccountType(str, Enum):
    INDIVIDUAL = "INDIVIDUAL"
    ORGANIZATION = "ORGANIZATION"
    NON_PROFIT = "NON_PROFIT"


class ComplaintStatus(str, Enum):
    SUBMITTED = "SUBMITTED"
    ACKNOWLEDGED = "ACKNOWLEDGED"
    UNDER_REVIEW = "UNDER_REVIEW"
    CONFIRMED = "CONFIRMED"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    VERIFIED = "VERIFIED"
    CLOSED = "CLOSED"
    REJECTED = "REJECTED"
    REOPENED = "REOPENED"


class ExecutionProviderType(str, Enum):
    IN_HOUSE = "IN_HOUSE"
    CONTRACTED = "CONTRACTED"


class EvidenceType(str, Enum):
    TEXT = "TEXT"
    IMAGE = "IMAGE"
    VIDEO = "VIDEO"
    DOCUMENT = "DOCUMENT"
    AUDIO = "AUDIO"


class EvidenceRole(str, Enum):
    SUBMISSION = "SUBMISSION"
    BEFORE_RESOLUTION = "BEFORE_RESOLUTION"
    AFTER_RESOLUTION = "AFTER_RESOLUTION"
    PROGRESS_PROOF = "PROGRESS_PROOF"
    COMMENT = "COMMENT"


class PriorityLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class SeverityLevel(str, Enum):
    MINOR = "MINOR"
    MODERATE = "MODERATE"
    SEVERE = "SEVERE"
    HAZARDOUS = "HAZARDOUS"


class AssignmentRole(str, Enum):
    OWNER = "OWNER"
    CONTRIBUTOR = "CONTRIBUTOR"


class WorkStatus(str, Enum):
    PENDING = "PENDING"
    SCHEDULED = "SCHEDULED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    RETURNED = "RETURNED"
    CANCELLED = "CANCELLED"


class NotificationChannel(str, Enum):
    EMAIL = "EMAIL"
    SMS = "SMS"
    PUSH = "PUSH"
    IN_APP = "IN_APP"


class DeliveryStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    SENT = "SENT"
    FAILED = "FAILED"


class NotificationEvent(str, Enum):
    COMPLAINT_SUBMITTED = "COMPLAINT_SUBMITTED"
    COMPLAINT_ASSIGNED = "COMPLAINT_ASSIGNED"
    WORK_ORDER_CREATED = "WORK_ORDER_CREATED"
    PROGRESS_UPDATED = "PROGRESS_UPDATED"
    COMPLAINT_VERIFIED = "COMPLAINT_VERIFIED"
    COMPLAINT_CLOSED = "COMPLAINT_CLOSED"
    ESCALATION_GENERATED = "ESCALATION_GENERATED"


class ReportType(str, Enum):
    KPI_DASHBOARD = "KPI_DASHBOARD"
    COMPLAINT_SUMMARY = "COMPLAINT_SUMMARY"
    DEPARTMENT_PERFORMANCE = "DEPARTMENT_PERFORMANCE"
    WARD_ANALYSIS = "WARD_ANALYSIS"
    TREND_REPORT = "TREND_REPORT"
    SLA_COMPLIANCE = "SLA_COMPLIANCE"
    ACCOUNTABILITY_REPORT = "ACCOUNTABILITY_REPORT"
    CHRONIC_ISSUE_REPORT = "CHRONIC_ISSUE_REPORT"


class ExportFormat(str, Enum):
    PDF = "PDF"
    CSV = "CSV"
    XLSX = "XLSX"


class JobStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class Frequency(str, Enum):
    DAILY = "DAILY"
    WEEKLY = "WEEKLY"
    MONTHLY = "MONTHLY"
    QUARTERLY = "QUARTERLY"


class AiVerdict(str, Enum):
    MATCH = "MATCH"
    PARTIAL_MATCH = "PARTIAL_MATCH"
    MISMATCH = "MISMATCH"


class FinalDecision(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    REWORK_REQUIRED = "REWORK_REQUIRED"


class TenderStatus(str, Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    CLOSED = "CLOSED"
    AWARDED = "AWARDED"
    CANCELLED = "CANCELLED"


class ProjectStatus(str, Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    ON_HOLD = "ON_HOLD"
    CANCELLED = "CANCELLED"
