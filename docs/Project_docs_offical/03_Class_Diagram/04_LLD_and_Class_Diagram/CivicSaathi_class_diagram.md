Class Diagram/

├── 00-enums.md
├── 01-user-domain.md
├── 02-complaint-domain.md
├── 03-analytics-domain.md
├── 04-complete-class-diagram.md
├── 05-drawio-layout-guide.md
└── 06-component-to-class-mapping.md


#00-enums.md

# Enumerations

Every enum referenced as a field type across the class diagrams is defined here. This is the
authoritative source for valid values and legal transitions — no other document should redefine
these.

## ComplaintStatus

Governs `Complaint.status`. Reconciled with `04_ERD/civicsaath_erd.dbml` (Stage 8, fix 8.4) — this
is now the richer, closer-to-implementation version; the ERD is the authoritative source and this
section mirrors it.

```
SUBMITTED → ACKNOWLEDGED → UNDER_REVIEW → CONFIRMED → ASSIGNED → IN_PROGRESS
   → RESOLVED → VERIFIED → CLOSED
                                         │
   ACKNOWLEDGED / UNDER_REVIEW / CONFIRMED ──→ REJECTED (invalid, duplicate, or out-of-scope)
                                         │
                            CLOSED ──→ REOPENED → ASSIGNED (recurring issue; linked via
                                                   Complaint.parentTicketNumber)
```

- `SUBMITTED` — citizen has created the complaint.
- `ACKNOWLEDGED` — system/officer has confirmed receipt (auto or manual).
- `UNDER_REVIEW` — officer is reviewing before routing.
- `CONFIRMED` — officer has validated the complaint is legitimate and in-scope.
- `ASSIGNED` — officer has routed it to a Department (Assignment created).
- `IN_PROGRESS` — a WorkOrder exists and the Execution Provider has started work.
- `RESOLVED` — Execution Provider has uploaded completion proof, awaiting officer verification.
- `VERIFIED` — officer has approved the completion proof.
- `CLOSED` — terminal state after verification.
- `REJECTED` — officer rejected the complaint itself as invalid/duplicate/out-of-scope during
  review (distinct from a *WorkOrder* being returned for correction, see `WorkStatus.RETURNED`
  below).
- `REOPENED` — citizen or officer reopens a closed complaint because the issue recurred; becomes
  the parent of a new complaint via `parentTicketNumber` and transitions back to `ASSIGNED`.

## WorkStatus

Governs `WorkOrder.workStatus`. Independent of `ComplaintStatus` but drives it: a `WorkOrder`
reaching `COMPLETED` is what allows the parent `Complaint` to move to `RESOLVED`. Reconciled with
the ERD (fix 8.4) — `SCHEDULED` and `CANCELLED` added.

```
PENDING → SCHEDULED → IN_PROGRESS → COMPLETED
                           │
                           └──→ RETURNED (officer sent it back for correction, Story 3.6) → IN_PROGRESS
   any non-terminal state ──→ CANCELLED
```

## Priority

`LOW`, `MEDIUM`, `HIGH`, `CRITICAL` — set on `Assignment` by the Department Officer
(Story 2.3).

## Severity

`MINOR`, `MODERATE`, `SEVERE`, `HAZARDOUS` — set on `Assignment`, independent of `Priority`
(severity describes impact; priority describes queue order — an officer can prioritize a
low-severity-but-high-visibility complaint).

## AssignmentRole

Governs `Assignment.role` — resolves Story 2.2 ("assigned to one or more additional departments
... without transferring ownership").

- `OWNER` — the department accountable for closing the complaint.
- `CONTRIBUTOR` — a department doing supporting work; does not gain closure authority.

Exactly one `Assignment` per `Complaint` must be `OWNER`.

## UserRole

`CITIZEN`, `DEPARTMENT_OFFICER`, `EXECUTION_PROVIDER`, `GOVERNMENT_ANALYST` — mirrors the four
`User` subclasses; stored redundantly on `User` for fast authorization checks without a join.

## AccountStatus

`ACTIVE`, `SUSPENDED`, `DEACTIVATED`.

## MediaType

`IMAGE`, `VIDEO`.

## NotificationType

`COMPLAINT_SUBMITTED`, `COMPLAINT_ASSIGNED`, `WORK_ORDER_CREATED`, `PROGRESS_UPDATED`,
`COMPLAINT_VERIFIED`, `COMPLAINT_CLOSED`, `ESCALATION_GENERATED` — one-to-one with the seven
notification events listed in `03_HLD_Civic_Saathi.md`.

## ReportType

`KPI_DASHBOARD`, `COMPLAINT_SUMMARY`, `DEPARTMENT_PERFORMANCE`, `WARD_ANALYSIS`, `TREND_REPORT`,
`SLA_COMPLIANCE`, `ACCOUNTABILITY_REPORT`, `CHRONIC_ISSUE_REPORT` — covers every report-producing
story in EPIC 4 and EPIC 5. Reconciled with the ERD (fix 8.4); `SLA_COMPLIANCE` is backed by the
new `SLAPolicy` class/`sla_policies` table.

## NotificationChannel *(DB-level only — not modeled as a UML enum)*

The ERD splits delivery channel from event type: `EMAIL`, `SMS`, `PUSH`, `IN_APP` is
`notification_channel` in `04_ERD/civicsaath_erd.dbml`, orthogonal to `NotificationType` above
(which is the event — what happened, not how it was delivered). Not elevated to a class-diagram
enum since UML class diagrams model domain concepts, not delivery mechanics; see the ERD for the
DB-level definition.

## ExportFormat

`PDF`, `EXCEL`.

## Frequency

`WEEKLY`, `MONTHLY` — matches Story 4.6 ("schedule automated weekly and monthly KPI reports").

## TenderStatus

`DRAFT → PUBLISHED → AWARDED → CLOSED`

## ProjectStatus

`NOT_STARTED → IN_PROGRESS → COMPLETED`

## ExecutionProviderType

`IN_HOUSE`, `CONTRACTED` — CivicSaathi has one field-work role, `EXECUTION_PROVIDER`. An
`ExecutionProvider` is the accountable organisation or municipal unit that receives work orders,
not an individual field-worker record. The core flow uses `IN_HOUSE`; `CONTRACTED` is reserved for
the explicitly deferred Tender/Project flow.


#01-user-domain.md

# User Domain Class Diagram

Note: the core field-work actor/entity is `ExecutionProvider`: one accountable organisation or
municipal unit that receives `WorkOrder`s and reports progress. It uses the
`EXECUTION_PROVIDER` role. `CONTRACTED` providers belong only to the deferred Tender/Project flow;
there is no separate Contractor class or login role in the core model.

```mermaid
classDiagram

%%==========================
%% USER HIERARCHY
%%==========================

class User{
    <<abstract>>

    +int userID
    +String fullName
    +String email
    +String phoneNumber
    +String passwordHash
    +UserRole role
    +AccountStatus status
    +DateTime createdAt

    +login()
    +logout()
    +updateProfile()
}

class Citizen{
    +String address
    +String ward

    +submitComplaint()
    +trackComplaint()
    +viewHistory()
}

class DepartmentOfficer{
    +String employeeID
    +String designation

    +reviewComplaint()
    +assignComplaint()
    +verifyComplaint()
    +closeComplaint()
}

class ExecutionProvider{

    +String providerID
    +ExecutionProviderType providerType
    +String organizationName
    +String specialization
    +int currentWorkload

    +viewWorkOrders()
    +updateProgress()
    +uploadCompletionProof()
}

class GovernmentAnalyst{

    +String employeeID
    +String designation
    +String jurisdiction

    +generateReport()
    +createTender()
    +monitorProjects()
}

class UserSession{

    +String sessionID
    +String token
    +DateTime loginTime
    +DateTime expiryTime

    +validate()
    +invalidate()
}

User <|-- Citizen
User <|-- DepartmentOfficer
User <|-- ExecutionProvider
User <|-- GovernmentAnalyst

User "1" --> "0..*" UserSession : owns
```

Note: `gpsEnabled` was removed from `Citizen`. GPS availability is a property of a specific
complaint submission, not a durable fact about the person — it now lives on `ComplaintLocation`
as `isGpsCaptured` (see `02-complaint-domain.md`).


#02-complaint-domain.md

# Complaint Domain Class Diagram

```mermaid
classDiagram

%%==========================
%% CORE COMPLAINT DOMAIN
%%==========================

class Complaint{

    +int complaintID
    +String title
    +String description
    +ComplaintStatus status
    +DateTime submissionDate
    +DateTime resolutionDate

    +createComplaint()
    +updateComplaint()
    +trackStatus()
    +closeComplaint()
}

class ComplaintCategory{

    +int categoryID
    +String categoryName
    +String description
}

class ComplaintLocation{

    +int locationID
    +double latitude
    +double longitude
    +String address
    +String ward
    +String district
    +String landmark
    +Boolean isGpsCaptured
}

class Media{

    +int mediaID
    +String mediaURL
    +MediaType mediaType
    +DateTime uploadedAt
    +String remarks

    +upload()
    +delete()
    +compress()
}

class Assignment{

    +int assignmentID
    +AssignmentRole role
    +Priority priority
    +Severity severity
    +DateTime assignedDate
    +DateTime completionDeadline

    +assignDepartment()
    +reassign()
    +setPriority()
}

class WorkOrder{

    +int workOrderID
    +WorkStatus workStatus
    +DateTime scheduledDate
    +DateTime completionDeadline
    +String instructions

    +updateProgress()
    +completeWork()
}

class WorkOrderBatch{

    +int batchID
    +double centerLatitude
    +double centerLongitude
    +double radiusMeters
    +DateTime plannedVisitDate

    +addWorkOrder()
    +removeWorkOrder()
}

class ComplaintStatusHistory{

    +int historyID
    +ComplaintStatus oldStatus
    +ComplaintStatus newStatus
    +String remarks
    +DateTime updatedAt

    +recordStatus()
}

class Notification{

    +int notificationID
    +NotificationType type
    +String message
    +Boolean isRead
    +DateTime sentAt

    +send()
    +markAsRead()
}

%%==========================
%% RELATIONSHIPS
%%==========================

Complaint "1" *-- "1" ComplaintLocation : contains

Complaint "1" *-- "0..*" Media : contains

Complaint "1" --> "1" ComplaintCategory : belongs to

Complaint "1" --> "0..*" Assignment : assigned through

Assignment "1" --> "0..*" WorkOrder : creates

WorkOrder "0..*" --> "0..1" WorkOrderBatch : grouped in

Complaint "1" --> "0..*" ComplaintStatusHistory : generates

ComplaintStatusHistory --> User : updated by

Notification --> User : recipient

Complaint --> Notification : triggers

Assignment --> Notification : triggers

WorkOrder --> Notification : triggers

Media --> User : uploaded by

WorkOrder --> ExecutionProvider : assigned to

Assignment --> DepartmentOfficer : assigned by

Assignment --> Department : assigned to

```

Note on multiplicity fixes:
- `Assignment "1" --> "0..*" WorkOrder` (was `1..*`) — an Assignment can exist before any
  WorkOrder has been created (the gap between officer routing and field dispatch).
- `Complaint "1" *-- "0..*" Media` (was `1..*`) — photo evidence is encouraged (Story 1.2) but not
  mandatory; some complaints (e.g. a water-outage report) have nothing meaningful to photograph.
- `Assignment` gained a `role: AssignmentRole` field so multi-department assignment (Story 2.2)
  can distinguish the accountable department from contributing ones without transferring
  ownership.
- Added `Assignment --> Notification` and `WorkOrder --> Notification` edges so the seven
  notification events promised in the HLD (`Complaint Assigned`, `Work Order Created`,
  `Progress Updated`, ...) actually have a source relationship in the class model.
- Added `WorkOrderBatch` to back Story 3.11 ("Batching Nearby Complaints") and Component
  Design §8's "Batch nearby work orders for efficient field visits" responsibility, which
  previously had no class support at all.


#03-analytics-domain.md

# Analytics & Administration Domain Class Diagram

```mermaid
classDiagram

%%==========================================================
%% DEPARTMENT
%%==========================================================

class Department{

    +int departmentID
    +String departmentName
    +String description
    +String email
    +String contactNumber

    +addOfficer()
    +viewComplaints()
    +assignComplaint()
}

%%==========================================================
%% REPORT
%%==========================================================

class Report{

    +int reportID
    +ReportType reportType
    +DateTime generatedAt
    +String timePeriod
    +ExportFormat exportFormat

    +generate()
    +exportPDF()
    +exportExcel()
}

%%==========================================================
%% REPORT SCHEDULE
%%==========================================================

class ReportSchedule{

    +int scheduleID
    +Frequency frequency
    +DateTime nextRun
    +Boolean enabled

    +schedule()
    +cancel()
}

%%==========================================================
%% SLA / RECURRENCE POLICY
%%==========================================================

class SLAPolicy{

    +int policyID
    +int categoryID
    +int thresholdDays
    +int recurrenceCount
    +int recurrenceWindowDays

    +checkOverdue()
    +checkRecurrence()
}

%%==========================================================
%% TENDER
%%==========================================================

class Tender{

    +int tenderID
    +String title
    +TenderStatus status
    +DateTime publishDate
    +DateTime closingDate
    +String workloadEstimate

    +publish()
    +award()
    +closeTender()
}

%%==========================================================
%% PROJECT
%%==========================================================

class Project{

    +int projectID
    +String projectName
    +ProjectStatus status
    +DateTime startDate
    +DateTime expectedEndDate
    +int progressPercentage

    +startProject()
    +updateProgress()
    +completeProject()
}

%%==========================================================
%% RELATIONSHIPS
%%==========================================================

Department "1" --> "0..*" DepartmentOfficer : manages

Department "1" --> "0..*" Assignment : receives

GovernmentAnalyst "1" --> "0..*" Report : generates

Report "1" --> "0..*" ReportSchedule : scheduled by

Report --> Complaint : analyses

Report --> Department : compares

Report --> WorkOrder : analyses

GovernmentAnalyst "1" --> "0..*" SLAPolicy : configures

SLAPolicy "1" --> "0..*" ComplaintCategory : applies to

SLAPolicy --> Complaint : flags overdue / chronic

SLAPolicy --> Notification : triggers

%% OUT-OF-CORE-FLOW: Tender/Project are retained as reference only.
GovernmentAnalyst "1" --> "0..*" Tender : creates

SLAPolicy --> Tender : recommends

Tender "1" --> "1..*" Project : creates

Project --> ExecutionProvider : executed by

Project --> Department : supervised by

```

Note: `SLAPolicy` is new — it backs Component Design §12's "Detect recurring complaints"
responsibility, which previously had no class or method anywhere implementing it, and resolves
the contradiction between Story 4.4 (implying configurable, per-category SLA thresholds) and
Stories 5.2/5.5 (which hardcoded "15 days" and "3 times in 6 months" with nowhere to store those
numbers). `checkOverdue()` backs Story 5.2 (Long-Standing Issue Alert); `checkRecurrence()` backs
Story 5.5 (Chronic Issue Detection) and Story 5.6 (Recurring Complaint Threshold Alert). Its
`SLAPolicy --> Notification` edge is also what "Escalation Generated" (see `00-enums.md`'s
`NotificationType`) is triggered from.


#04-complete-class-diagram.md

# CivicSaathi - Complete UML Class Diagram

```mermaid
classDiagram

%%==========================================================
%% USER HIERARCHY
%%==========================================================

class User{
    <<abstract>>
    +int userID
    +String fullName
    +String email
    +String phoneNumber
    +String passwordHash
    +UserRole role
    +AccountStatus status
    +DateTime createdAt

    +login()
    +logout()
    +updateProfile()
}

class Citizen{
    +String address
    +String ward

    +submitComplaint()
    +trackComplaint()
}

class DepartmentOfficer{
    +String employeeID
    +String designation

    +reviewComplaint()
    +assignComplaint()
    +verifyComplaint()
    +closeComplaint()
}

class ExecutionProvider{
    +String providerID
    +ExecutionProviderType providerType
    +String organizationName
    +String specialization
    +int currentWorkload

    +viewWorkOrders()
    +updateProgress()
    +uploadProof()
}

class GovernmentAnalyst{
    +String employeeID
    +String jurisdiction

    +generateReports()
    +publishTender()
    +monitorProjects()
}

class UserSession{
    +String sessionID
    +String token
    +DateTime loginTime
    +DateTime expiryTime
}

User <|-- Citizen
User <|-- DepartmentOfficer
User <|-- ExecutionProvider
User <|-- GovernmentAnalyst

User "1" --> "0..*" UserSession : owns

%%==========================================================
%% COMPLAINT DOMAIN
%%==========================================================

class Complaint{

    +int complaintID
    +String title
    +String description
    +ComplaintStatus status
    +DateTime submissionDate
    +DateTime resolutionDate

    +create()
    +update()
    +close()
}

class ComplaintCategory{

    +int categoryID
    +String categoryName
}

class ComplaintLocation{

    +int locationID
    +double latitude
    +double longitude
    +String address
    +String ward
    +String district
    +Boolean isGpsCaptured
}

class Media{

    +int mediaID
    +String mediaURL
    +MediaType mediaType
    +DateTime uploadedAt

    +upload()
    +delete()
}

class Assignment{

    +int assignmentID
    +AssignmentRole role
    +Priority priority
    +Severity severity
    +DateTime assignedDate
    +DateTime deadline

    +assign()
    +reassign()
}

class WorkOrder{

    +int workOrderID
    +WorkStatus workStatus
    +DateTime scheduledDate
    +DateTime completionDeadline

    +start()
    +update()
    +complete()
}

class WorkOrderBatch{

    +int batchID
    +double centerLatitude
    +double centerLongitude
    +double radiusMeters
}

class ComplaintStatusHistory{

    +int historyID
    +ComplaintStatus oldStatus
    +ComplaintStatus newStatus
    +String remarks
    +DateTime updatedAt
}

class Notification{

    +int notificationID
    +NotificationType type
    +String message
    +Boolean isRead
    +DateTime sentAt

    +send()
}

%%==========================================================
%% ANALYTICS DOMAIN
%%==========================================================

class Department{

    +int departmentID
    +String departmentName
    +String contactNumber
    +String email
}

class Report{

    +int reportID
    +ReportType reportType
    +String timePeriod
    +ExportFormat exportFormat

    +generate()
    +export()
}

class ReportSchedule{

    +int scheduleID
    +Frequency frequency
    +DateTime nextRun

    +schedule()
}

class SLAPolicy{

    +int policyID
    +int categoryID
    +int thresholdDays
    +int recurrenceCount
    +int recurrenceWindowDays

    +checkOverdue()
    +checkRecurrence()
}

class Tender{

    +int tenderID
    +String title
    +TenderStatus status
    +DateTime publishDate
    +DateTime closingDate
}

class Project{

    +int projectID
    +String projectName
    +ProjectStatus status
    +int progressPercentage

    +start()
    +complete()
}

%%==========================================================
%% RELATIONSHIPS
%%==========================================================

Citizen "1" --> "0..*" Complaint : submits

Complaint "1" --> "1" ComplaintCategory : belongs to

Complaint "1" *-- "1" ComplaintLocation : contains

Complaint "1" *-- "0..*" Media : contains

Complaint "1" --> "0..*" Assignment : assigned through

Assignment --> Department : assigned to

Assignment --> DepartmentOfficer : assigned by

Assignment "1" --> "0..*" WorkOrder : creates

WorkOrder "0..*" --> "0..1" WorkOrderBatch : grouped in

WorkOrder --> ExecutionProvider : assigned to

Complaint "1" --> "0..*" ComplaintStatusHistory : generates

ComplaintStatusHistory --> User : updated by

Complaint --> Notification : triggers

Assignment --> Notification : triggers

WorkOrder --> Notification : triggers

SLAPolicy --> Notification : triggers

Notification --> User : sent to

Department "1" --> "0..*" DepartmentOfficer : manages

GovernmentAnalyst --> Report : generates

Report --> Complaint : analyses

Report --> Department : analyses

Report --> WorkOrder : analyses

Report "1" --> "0..*" ReportSchedule : scheduled by

GovernmentAnalyst "1" --> "0..*" SLAPolicy : configures

SLAPolicy --> Complaint : flags overdue / chronic

SLAPolicy --> Tender : recommends

GovernmentAnalyst --> Tender : creates

Tender "1" --> "1..*" Project : creates

Project --> ExecutionProvider : executed by

Project --> Department : supervised by
```

Changes vs. the previous version of this diagram (reconciling it with `01-user-domain.md`,
`02-complaint-domain.md`, and `03-analytics-domain.md` above, which are the per-domain source of
truth):
- Restored `DepartmentOfficer.closeComplaint()` and `GovernmentAnalyst.monitorProjects()` — both
  were present in the domain diagrams and in the Component Design responsibilities list, but had
  been dropped here during merging.
- Renamed `ExecutionProvider.viewAssignments()` back to `viewWorkOrders()` — the relationships in this
  same diagram say `WorkOrder --> ExecutionProvider : assigned to` and
  `Assignment --> DepartmentOfficer : assigned by`, i.e. Execution Provider works with WorkOrders, not
  Assignments (Assignment is the officer's routing record).
- `ComplaintStatusHistory`'s generator changed from `WorkOrder` to `Complaint`, matching
  `02-complaint-domain.md` (its `oldStatus`/`newStatus` fields are typed `ComplaintStatus`, which
  belongs to `Complaint`, not `WorkOrder.workStatus`).
- Multiplicity fixes: `Assignment → WorkOrder` is now `0..*` (was `1..*`), `Complaint *-- Media` is
  now `0..*` (was `1..*`) — see the note in `02-complaint-domain.md` for rationale.
- Removed `Citizen.gpsEnabled`; added `ComplaintLocation.isGpsCaptured` instead.
- Added `Assignment.role: AssignmentRole`, `WorkOrderBatch`, and `SLAPolicy` — all backing
  previously-unsupported user stories/responsibilities (see notes in the domain diagrams above).
- Added `Assignment --> Notification`, `WorkOrder --> Notification`, and
  `SLAPolicy --> Notification` edges so all seven HLD notification events have a source.


#05-drawio-layout-guide.md

# CivicSaathi UML Class Diagram Layout Guide

This document describes the recommended layout for arranging the UML class diagram in Draw.io, Lucidchart, StarUML, or Visual Paradigm.

The objective is to minimize crossing relationship lines while grouping related classes together.

---

# Overall Layout

Arrange the classes into **five horizontal layers**.

```
+---------------------------------------------------------------+
|                    USER / SECURITY LAYER                      |
+---------------------------------------------------------------+

 User
 ├── Citizen
 ├── DepartmentOfficer
 ├── ExecutionProvider
 └── GovernmentAnalyst

                    UserSession


+---------------------------------------------------------------+
|                  CORE COMPLAINT DOMAIN                        |
+---------------------------------------------------------------+

             Complaint
                 |
   +-------------+-------------+
   |             |             |
Category      Location      Media
                 |
                 |
             Assignment


+---------------------------------------------------------------+
|                 EXECUTION LAYER                               |
+---------------------------------------------------------------+

 Department -------- Assignment
      |                  |
      |                  |
      +------------ WorkOrder ------------ WorkOrderBatch
                       |
                       |
                ComplaintStatusHistory

Notification
(place on the right side because many components interact with it)


+---------------------------------------------------------------+
|              ANALYTICS & ADMINISTRATION                       |
+---------------------------------------------------------------+

GovernmentAnalyst

Report ---- ReportSchedule

SLAPolicy

Tender ---- Project


+---------------------------------------------------------------+
|                  ENUMS (Bottom Row)                           |
+---------------------------------------------------------------+

Priority
Severity
AssignmentRole
ComplaintStatus
WorkStatus
ExecutionProviderType
NotificationType
ReportType
TenderStatus
ProjectStatus
MediaType
Frequency
ExportFormat
UserRole
AccountStatus
```

See `00-enums.md` for the actual value list of every enum shown above — this section only covers
placement, not values.

---

# Positioning Recommendation

## Row 1

```
Citizen

DepartmentOfficer

ExecutionProvider

GovernmentAnalyst
```

Above them

```
User
```

Below User

```
UserSession
```

Inheritance arrows should all point upward to User.

---

## Row 2

Place Complaint exactly in the center.

```
                 Complaint
```

Below Complaint

```
Category

Location

Media

Assignment
```

Category left.

Location middle.

Media right.

Assignment below.

---

## Row 3

Place WorkOrder directly below Assignment.

```
Assignment

↓

WorkOrder
```

Left of WorkOrder

```
Department
```

Right of WorkOrder

```
Notification
```

Below WorkOrder

```
ComplaintStatusHistory      WorkOrderBatch
```

---

## Row 4

Government Analyst should sit above

```
Report

SLAPolicy

Tender
```

Then

```
ReportSchedule

Project
```

---

# Relationship Routing

Keep vertical lines wherever possible.

Good

```
Complaint

↓

Assignment

↓

WorkOrder
```

Avoid

```
Complaint ---------------------------- WorkOrder
```

Long horizontal arrows reduce readability.

---

# Composition

Use filled diamonds.

```
Complaint

◆──── ComplaintLocation

◆──── Media
```

These objects should not exist without a Complaint.

---

# Associations

Use normal association arrows.

```
Assignment -------- Department

WorkOrder -------- ExecutionProvider

Notification -------- User
```

---

# Generalization

Inheritance arrows should always point upward.

```
Citizen
      ▲

DepartmentOfficer
      ▲

ExecutionProvider
      ▲

GovernmentAnalyst
      ▲

User
```

---

# Multiplicity

Show multiplicity on every important association.

Examples

Citizen

```
1 ---------- 0..*

Complaint
```

Complaint

```
1 ---------- 1

Location
```

Assignment

```
1 ---------- 0..*

WorkOrder
```

Department

```
1 ---------- 0..*

DepartmentOfficer
```

Notification

```
0..* ---------- 1

User
```

---

# Color Recommendation

User Layer

Light Blue

Core Complaint Domain

Light Green

Execution Layer

Light Orange

Analytics Layer

Light Purple

Enums

Light Gray

---

# Diagram Size

Recommended page

A3 Landscape

Do NOT use A4.

Your diagram contains 21 classes (User, Citizen, DepartmentOfficer, ExecutionProvider,
GovernmentAnalyst, UserSession, Complaint, ComplaintCategory, ComplaintLocation, Media,
Assignment, WorkOrder, WorkOrderBatch, ComplaintStatusHistory, Notification, Department, Report,
ReportSchedule, SLAPolicy, Tender, Project) and roughly 30 relationships.

An A4 page will appear crowded and difficult to read.

---

# Final Layout

```
                 User
                   ▲
 ┌──────┬──────────┼──────────┬──────────┐
 │      │          │          │          │
Citizen Officer ExecutionProvider Analyst
          │
     UserSession


                  Complaint
        ┌────────┼──────────┐
        │        │          │
 Category   Location     Media
                │
                ▼
           Assignment
                │
      ┌─────────┴────────┐
      │                  │
Department          WorkOrder ── WorkOrderBatch
                         │
      ┌──────────────────┴─────────────┐
      │                                │
StatusHistory                   Notification


        GovernmentAnalyst
              │
      ┌───────┼─────────┬─────────┐
      │       │         │         │
    Report SLAPolicy  Tender      │
      │                 │         │
ReportSchedule      Project ──────┘
```


#06-component-to-class-mapping.md

# CivicSaathi
# Component-to-Class Mapping

## Purpose

This document demonstrates the relationship between the system components identified during software architecture design and the classes used in the UML Class Diagram.

This mapping ensures consistency between:

- User Stories
- Component Design
- High-Level Architecture
- UML Class Diagram
- Database Design

Each component owns a well-defined set of classes following the Single Responsibility Principle (SRP).

---

# 1. Authentication & Authorization Component

## Responsibility

Authenticate users and authorize access based on user roles.

### Classes

- User
- UserSession

### Major Responsibilities

- Login
- Logout
- Session Management
- Authentication
- Authorization

---

# 2. User Management Component

## Responsibility

Manage user accounts and profile information.

### Classes

- User
- Citizen
- DepartmentOfficer
- ExecutionProvider
- GovernmentAnalyst

### Major Responsibilities

- Register User
- Update Profile
- Manage Account
- View Profile

---

# 3. Complaint Management Component

## Responsibility

Manage the lifecycle of complaints.

### Classes

- Complaint
- ComplaintCategory

### Major Responsibilities

- Create Complaint
- Update Complaint
- View Complaint
- Close Complaint
- Track Complaint

---

# 4. Location Management Component

## Responsibility

Manage complaint location information.

### Classes

- ComplaintLocation

### Major Responsibilities

- GPS Capture
- Address Storage
- Reverse Geocoding
- Map Location

---

# 5. Media Management Component

## Responsibility

Manage complaint-related media.

### Classes

- Media

### Major Responsibilities

- Upload Images
- Retrieve Images
- Compress Images
- Delete Images

---

# 6. Complaint Assignment Component

## Responsibility

Assign complaints to departments.

### Classes

- Assignment

### Major Responsibilities

- Assign Department (owner or contributor — see `AssignmentRole` in `00-enums.md`)
- Set Priority
- Set Severity
- Reassign Complaint

---

# 7. Department Management Component

## Responsibility

Manage municipal departments.

### Classes

- Department

### Major Responsibilities

- Department Information
- Department Officers
- Complaint Routing

---

# 8. Work Order Management Component

## Responsibility

Manage field execution.

### Classes

- WorkOrder
- WorkOrderBatch

### Major Responsibilities

- Create Work Order
- Assign Execution Provider
- Monitor Work
- Track Deadlines
- Monitor Workload
- Batch Nearby Work Orders

---

# 9. Verification & Closure Component

## Responsibility

Verify complaint completion before closure.

### Classes

- WorkOrder
- Complaint
- ComplaintStatusHistory

### Major Responsibilities

- Review Completion
- Approve / Reject Completion
- Update Status
- Record History
- Close Complaint

---

# 10. Notification & Communication Component

## Responsibility

Notify stakeholders throughout the complaint lifecycle.

### Classes

- Notification

### Major Responsibilities

- Send Notifications
- Status Updates
- Assignment Alerts
- Completion Alerts
- Escalation Alerts

---

# 11. Reporting & Analytics Component

## Responsibility

Generate reports and dashboards.

### Classes

- Report
- ReportSchedule

### Major Responsibilities

- KPI Reports
- Trend Analysis
- Report Scheduling
- Report Export

---

# 12. Escalation & Policy Management Component

## Responsibility

Support long-term civic planning.

### Classes

- SLAPolicy
- Tender
- Project

### Major Responsibilities

- Detect Recurring Issues (`SLAPolicy.checkRecurrence()`)
- Detect Overdue Issues (`SLAPolicy.checkOverdue()`)
- Tender Preparation
- Project Monitoring
- Infrastructure Planning

---

# Component-Class Summary Table

| Component | Classes |
|-----------|----------|
| Authentication & Authorization | User, UserSession |
| User Management | User, Citizen, DepartmentOfficer, ExecutionProvider, GovernmentAnalyst |
| Complaint Management | Complaint, ComplaintCategory |
| Location Management | ComplaintLocation |
| Media Management | Media |
| Complaint Assignment | Assignment |
| Department Management | Department |
| Work Order Management | WorkOrder, WorkOrderBatch |
| Verification & Closure | WorkOrder, Complaint, ComplaintStatusHistory |
| Notification & Communication | Notification |
| Reporting & Analytics | Report, ReportSchedule |
| Escalation & Policy Management | SLAPolicy, Tender, Project |

Note: `WorkOrder` now appears under both Work Order Management (creation/field-execution
responsibilities: `start()`, `update()`) and Verification & Closure (`complete()`, which gates
closure) — the same class, two different sets of methods used by two different components. This
mirrors how `Complaint` already had methods split across the class (e.g., `create()`/`update()` vs
`close()`).

---

# Overall Traceability

```
User Stories
        │
        ▼
Components
        │
        ▼
Classes
        │
        ▼
Database Tables
        │
        ▼
Frontend Screens
```

This traceability ensures that every functional requirement identified during user research is represented by a software component, implemented through one or more UML classes, persisted in the database, and exposed through the user interface.

---

# Design Principles Followed

The class design follows the following software engineering principles:

- Single Responsibility Principle (SRP)
- High Cohesion
- Low Coupling
- Separation of Concerns
- Object-Oriented Design
- Reusability
- Maintainability
- Extensibility

These principles ensure that the proposed system architecture can be implemented, tested, maintained, and extended efficiently while remaining aligned with the project's functional requirements.
