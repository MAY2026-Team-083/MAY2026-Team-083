// Mirrors 04_LLD_and_Class_Diagram/CivicSaathi_class_diagram.md 00-enums.md
// These are the canonical enum values used across the entire frontend, matching the backend database.

export enum UserRole {
  CITIZEN             = "CITIZEN",
  DEPARTMENT_OFFICER  = "DEPARTMENT_OFFICER",
  EXECUTION_PROVIDER  = "EXECUTION_PROVIDER",
  GOVERNMENT_ANALYST  = "GOVERNMENT_ANALYST",
  ADMIN               = "ADMIN",
}

export enum AccountStatus {
  ACTIVE               = "ACTIVE",
  INACTIVE             = "INACTIVE",
  SUSPENDED            = "SUSPENDED",
  PENDING_VERIFICATION = "PENDING_VERIFICATION",
}

export enum AccountType {
  INDIVIDUAL   = "INDIVIDUAL",
  ORGANIZATION = "ORGANIZATION",
  NON_PROFIT   = "NON_PROFIT",
}

export enum ComplaintStatus {
  SUBMITTED    = "SUBMITTED",
  ACKNOWLEDGED = "ACKNOWLEDGED",
  UNDER_REVIEW = "UNDER_REVIEW",
  CONFIRMED    = "CONFIRMED",
  ASSIGNED     = "ASSIGNED",
  IN_PROGRESS  = "IN_PROGRESS",
  RESOLVED     = "RESOLVED",
  VERIFIED     = "VERIFIED",
  CLOSED       = "CLOSED",
  REJECTED     = "REJECTED",
  REOPENED     = "REOPENED",
}

export enum PriorityLevel {
  LOW      = "LOW",
  MEDIUM   = "MEDIUM",
  HIGH     = "HIGH",
  CRITICAL = "CRITICAL",
}

export enum SeverityLevel {
  MINOR    = "MINOR",
  MODERATE = "MODERATE",
  SEVERE   = "SEVERE",
  HAZARDOUS= "HAZARDOUS",
}

export enum WorkStatus {
  PENDING     = "PENDING",
  SCHEDULED   = "SCHEDULED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED   = "COMPLETED",
  RETURNED    = "RETURNED",
  CANCELLED   = "CANCELLED",
}

export enum AssignmentRole {
  OWNER       = "OWNER",
  CONTRIBUTOR = "CONTRIBUTOR",
}

export enum NotificationEvent {
  COMPLAINT_SUBMITTED  = "COMPLAINT_SUBMITTED",
  COMPLAINT_ASSIGNED   = "COMPLAINT_ASSIGNED",
  WORK_ORDER_CREATED   = "WORK_ORDER_CREATED",
  PROGRESS_UPDATED     = "PROGRESS_UPDATED",
  COMPLAINT_VERIFIED   = "COMPLAINT_VERIFIED",
  COMPLAINT_CLOSED     = "COMPLAINT_CLOSED",
  ESCALATION_GENERATED = "ESCALATION_GENERATED",
}

export enum NotificationChannel {
  EMAIL  = "EMAIL",
  SMS    = "SMS",
  PUSH   = "PUSH",
  IN_APP = "IN_APP",
}

export enum ReportType {
  KPI_DASHBOARD          = "KPI_DASHBOARD",
  COMPLAINT_SUMMARY      = "COMPLAINT_SUMMARY",
  DEPARTMENT_PERFORMANCE = "DEPARTMENT_PERFORMANCE",
  WARD_ANALYSIS          = "WARD_ANALYSIS",
  TREND_REPORT           = "TREND_REPORT",
  SLA_COMPLIANCE         = "SLA_COMPLIANCE",
  ACCOUNTABILITY_REPORT  = "ACCOUNTABILITY_REPORT",
  CHRONIC_ISSUE_REPORT   = "CHRONIC_ISSUE_REPORT",
}

export enum ExportFormat {
  PDF  = "PDF",
  CSV  = "CSV",
  XLSX = "XLSX",
}

export enum Frequency {
  DAILY     = "DAILY",
  WEEKLY    = "WEEKLY",
  MONTHLY   = "MONTHLY",
  QUARTERLY = "QUARTERLY",
}

export enum EvidenceType {
  TEXT     = "TEXT",
  IMAGE    = "IMAGE",
  VIDEO    = "VIDEO",
  DOCUMENT = "DOCUMENT",
  AUDIO    = "AUDIO",
}

export enum EvidenceRole {
  SUBMISSION        = "SUBMISSION",
  BEFORE_RESOLUTION = "BEFORE_RESOLUTION",
  AFTER_RESOLUTION  = "AFTER_RESOLUTION",
  PROGRESS_PROOF    = "PROGRESS_PROOF",
  COMMENT           = "COMMENT",
}

export enum AiVerdict {
  MATCH         = "MATCH",
  PARTIAL_MATCH = "PARTIAL_MATCH",
  MISMATCH      = "MISMATCH",
}

export enum FinalDecision {
  PENDING         = "PENDING",
  APPROVED        = "APPROVED",
  REJECTED        = "REJECTED",
  REWORK_REQUIRED = "REWORK_REQUIRED",
}

export enum TenderStatus {
  DRAFT     = "DRAFT",
  PUBLISHED = "PUBLISHED",
  CLOSED    = "CLOSED",
  AWARDED   = "AWARDED",
  CANCELLED = "CANCELLED",
}

export enum ProjectStatus {
  NOT_STARTED = "NOT_STARTED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED   = "COMPLETED",
  ON_HOLD     = "ON_HOLD",
  CANCELLED   = "CANCELLED",
}

export enum ExecutionProviderType {
  IN_HOUSE   = "IN_HOUSE",
  CONTRACTED = "CONTRACTED",
}
