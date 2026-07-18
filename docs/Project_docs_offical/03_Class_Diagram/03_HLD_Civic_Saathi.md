# High-Level System Architecture


                          CIVICSAATHI
                 High-Level System Architecture

┌──────────────────────────────────────────────────────────────────────┐
│                      PRESENTATION LAYER                              │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  Citizen     Department Officer     Execution Team     Analyst        │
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
│     ├── Location Management                                          │
│     ├── Media Management                                             │
│     └── Complaint Assignment                                         │
│               │                                                      │
│      Department Management                                           │
│               │                                                      │
│      Work Order Management                                           │
│               │                                                      │
│      Verification & Closure                                          │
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
│ Repository Layer                                                     │
│ ORM (SQLAlchemy / Django ORM)                                        │
│                                                                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼

┌──────────────────────────────────────────────────────────────────────┐
│                       DATABASE LAYER                                 │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ PostgreSQL / MySQL                                                   │
│                                                                      │
│ Users                                                                │
│ Complaints                                                           │
│ Departments                                                          │
│ Work Orders                                                          │
│ Media                                                                │
│ Locations                                                            │
│ Notifications                                                        │
│ Reports                                                              │
│                                                                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼

┌──────────────────────────────────────────────────────────────────────┐
│                    EXTERNAL SERVICES                                 │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ Google Maps API                                                      │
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
Tender / Contractor Work Order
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