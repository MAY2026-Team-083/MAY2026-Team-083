Class Diagram/

├── 01-user-domain.md
├── 02-complaint-domain.md
├── 03-analytics-domain.md
├── 04-complete-class-diagram.md
├── 05-drawio-layout-guide.md
└── 06-component-to-class-mapping.md


#01-user-domain.md

# User Domain Class Diagram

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
    +Boolean gpsEnabled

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

class ExecutionTeam{

    +String teamID
    +ExecutionType teamType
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
User <|-- ExecutionTeam
User <|-- GovernmentAnalyst

User "1" --> "0..*" UserSession : owns
```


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

Complaint "1" *-- "1..*" Media : contains

Complaint "1" --> "1" ComplaintCategory : belongs to

Complaint "1" --> "0..*" Assignment : assigned through

Assignment "1" --> "1..*" WorkOrder : creates

Complaint "1" --> "0..*" ComplaintStatusHistory : generates

ComplaintStatusHistory --> User : updated by

Notification --> User : recipient

Complaint --> Notification : triggers

Media --> User : uploaded by

WorkOrder --> ExecutionTeam : assigned to

Assignment --> DepartmentOfficer : assigned by

Assignment --> Department : assigned to

```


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

GovernmentAnalyst "1" --> "0..*" Tender : creates

Tender "1" --> "1..*" Project : creates

Project --> ExecutionTeam : executed by

Project --> Department : supervised by

```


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
    +Boolean gpsEnabled

    +submitComplaint()
    +trackComplaint()
}

class DepartmentOfficer{
    +String employeeID
    +String designation

    +reviewComplaint()
    +assignComplaint()
    +verifyComplaint()
}

class ExecutionTeam{
    +String teamID
    +ExecutionType teamType
    +String specialization
    +int currentWorkload

    +viewAssignments()
    +updateProgress()
    +uploadProof()
}

class GovernmentAnalyst{
    +String employeeID
    +String jurisdiction

    +generateReports()
    +publishTender()
}

class UserSession{
    +String sessionID
    +String token
    +DateTime loginTime
    +DateTime expiryTime
}

User <|-- Citizen
User <|-- DepartmentOfficer
User <|-- ExecutionTeam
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

Complaint "1" *-- "1..*" Media : contains

Complaint "1" --> "0..*" Assignment : assigned through

Assignment --> Department : assigned to

Assignment --> DepartmentOfficer : assigned by

Assignment "1" --> "1..*" WorkOrder : creates

WorkOrder --> ExecutionTeam : assigned to

WorkOrder --> ComplaintStatusHistory : generates

ComplaintStatusHistory --> User : updated by

Complaint --> Notification : triggers

Notification --> User : sent to

Department "1" --> "0..*" DepartmentOfficer : manages

GovernmentAnalyst --> Report : generates

Report --> Complaint : analyses

Report --> Department : analyses

Report --> WorkOrder : analyses

Report "1" --> "0..*" ReportSchedule : scheduled by

GovernmentAnalyst --> Tender : creates

Tender "1" --> "1..*" Project : creates

Project --> ExecutionTeam : executed by

Project --> Department : supervised by
```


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
 ├── ExecutionTeam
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
      +------------ WorkOrder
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

Tender ---- Project


+---------------------------------------------------------------+
|                  ENUMS (Bottom Row)                           |
+---------------------------------------------------------------+

Priority

Severity

ComplaintStatus

ExecutionType

NotificationType

ReportType

TenderStatus

ProjectStatus

MediaType
```

---

# Positioning Recommendation

## Row 1

```
Citizen

DepartmentOfficer

ExecutionTeam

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
ComplaintStatusHistory
```

---

## Row 4

Government Analyst should sit above

```
Report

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

WorkOrder -------- ExecutionTeam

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

ExecutionTeam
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
1 ---------- 1..*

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

Your diagram contains approximately 16 classes and around 25 relationships.

An A4 page will appear crowded and difficult to read.

---

# Final Layout

```
                 User
                   ▲
 ┌──────┬──────────┼──────────┬──────────┐
 │      │          │          │          │
Citizen Officer ExecutionTeam Analyst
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
Department          WorkOrder
                         │
      ┌──────────────────┴─────────────┐
      │                                │
StatusHistory                   Notification


        GovernmentAnalyst
              │
      ┌───────┴─────────┐
      │                 │
    Report           Tender
      │                 │
ReportSchedule      Project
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
- ExecutionTeam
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

- Assign Department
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

### Major Responsibilities

- Create Work Order
- Assign Execution Team
- Monitor Work
- Track Deadlines
- Monitor Workload

---

# 9. Verification & Closure Component

## Responsibility

Verify complaint completion before closure.

### Classes

- ComplaintStatusHistory

### Major Responsibilities

- Review Completion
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

- Tender
- Project

### Major Responsibilities

- Detect Recurring Issues
- Tender Preparation
- Project Monitoring
- Infrastructure Planning

---

# Component-Class Summary Table

| Component | Classes |
|-----------|----------|
| Authentication & Authorization | User, UserSession |
| User Management | User, Citizen, DepartmentOfficer, ExecutionTeam, GovernmentAnalyst |
| Complaint Management | Complaint, ComplaintCategory |
| Location Management | ComplaintLocation |
| Media Management | Media |
| Complaint Assignment | Assignment |
| Department Management | Department |
| Work Order Management | WorkOrder |
| Verification & Closure | ComplaintStatusHistory |
| Notification & Communication | Notification |
| Reporting & Analytics | Report, ReportSchedule |
| Escalation & Policy Management | Tender, Project |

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