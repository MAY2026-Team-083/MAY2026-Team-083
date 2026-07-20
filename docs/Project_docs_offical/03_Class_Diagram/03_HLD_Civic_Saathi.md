# High-Level System Architecture


                          CIVICSAATHI
                 High-Level System Architecture

┌──────────────────────────────────────────────────────────────────────┐
│                      PRESENTATION LAYER                              │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Citizen     Department Officer     Execution Provider     Analyst        │
│                                                                      │
│          React Web Application / Responsive UI                       │
│                                                                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                           HTTPS / REST API
                                │
                                ▼

┌──────────────────────────────────────────────────────────────────────┐
│                  APPLICATION / BUSINESS LAYER                        │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ Authentication & Authorization                                       │
│                                                                      │
│ User Management                                                      │
│                                                                      │
│ Complaint Management                                                 │
│     ├── Location Management  (composition: owns ComplaintLocation)   │
│     └── Media Management     (composition: owns Media)               │
│                                                                      │
│ Complaint Assignment                                                 │
│                                                                      │
│ Department Management                                                │
│                                                                      │
│ Work Order Management                                                │
│                                                                      │
│ Verification & Closure                                               │
│                                                                      │
│ ────────────────────────────────────────────────────────────────     │
│ Cross-Cutting Services                                               │
│                                                                      │
│ • Notification & Communication                                       │
│ • Reporting & Analytics                                              │
│ • Escalation & Policy Management                                     │
│                                                                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼

┌──────────────────────────────────────────────────────────────────────┐
│                      DATA ACCESS LAYER                               │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ Backend Framework: FastAPI (Python)                                  │
│ Repository Layer                                                     │
│ ORM: SQLAlchemy                                                      │
│ Scheduled Job Runner: Celery + Redis (executes ReportSchedule jobs,   │
│   chronic-issue/SLA breach checks)                                   │
│                                                                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼

┌──────────────────────────────────────────────────────────────────────┐
│                       DATABASE LAYER                                 │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ PostgreSQL                                                           │
│                                                                      │
│ Users                                                                │
│ UserSessions                                                         │
│ Complaints                                                           │
│ ComplaintCategories                                                  │
│ ComplaintStatusHistory                                               │
│ Assignments                                                          │
│ Departments                                                          │
│ WorkOrders                                                           │
│ Media                                                                │
│ Locations                                                            │
│ Notifications                                                        │
│ Reports                                                              │
│ ReportSchedules                                                      │
│ SLAPolicies                                                          │
│ Tenders                                                              │
│ Projects                                                             │
│                                                                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼

┌──────────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                                 │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ Google Maps API (location capture / reverse geocoding)               │
│ Object Storage (S3-compatible) — complaint & completion-proof media  │
│ Email Service                                                        │
│ Push Notification Service                                            │
│ SMS Gateway (Future)                                                 │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘





================================================================================================================


Internal Business Flow

Citizen
    │
    ▼
Complaint Management
    │
 ┌──┴─────────────┐
 │                │
 ▼                ▼
Location      Media
 │                │
 └──────┬─────────┘
        ▼
Complaint Assignment
        │
        ▼
Department Management
        │
        ▼
Work Order Management
        │
        ▼
Verification & Closure
        │
        ▼
Complaint Closed

──────────────────────────────────────────────────────────

Reporting & Analytics
        ▲
        │
Complaint
Department
Work Orders
Verification
        │
        ▼
Escalation & Policy
        │
        ▼
Tender → Project → Execution Provider Work Order
        │
        ▼
Work Order Management

──────────────────────────────────────────────────────────

Notification & Communication

▲ Complaint Submitted
▲ Complaint Assigned
▲ Work Order Created
▲ Progress Updated
▲ Complaint Verified
▲ Complaint Closed
▲ Escalation Generated

(All business components can invoke the Notification service.)