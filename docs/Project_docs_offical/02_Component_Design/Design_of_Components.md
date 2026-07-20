<!--
This is the corrected source for Design_of_Components.pdf. The PDF is a binary export and can't
be edited directly by tooling — regenerate the PDF from this file (e.g. Markdown → PDF export,
or paste into the same doc tool used originally) and replace Design_of_Components.pdf with the
new export once reviewed. See the "Changes from the original PDF" note at the bottom for a
summary of what was fixed and why.
-->

# CivicSaathi Components

## 1. Authentication & Authorization Component

### Purpose

Authenticate users and authorize access based on their roles.

### Responsibilities

- Login
- Logout
- Verify credentials
- Reset password
- Role-based authorization
- Session/token management

### Users

- Citizen
- Department Officer
- Execution Provider
- Government Analyst

### Input

- Username/Email
- Password

### Output

- Authenticated session/token
- User permissions

### Dependencies

None

---

## 2. User Management Component

### Purpose

Manage user accounts and profile information.

### Responsibilities

- Register users
- Update profile
- View profile
- Manage account details
- Change password

### Users

- Citizen
- Department Officer
- Execution Provider
- Government Analyst

Note: an `ExecutionProvider` is the accountable municipal unit or external organisation that
receives a work order. The core flow supports `IN_HOUSE` providers. `CONTRACTED` providers are
reserved for the explicitly out-of-core Tender/Project flow. There is no separate Contractor
login role or ambiguous legacy field actor.

### Input

- User information
- Updated profile details

### Output

- User account
- Updated profile

### Dependencies

Authentication & Authorization

---

## 3. Complaint Management Component

### Purpose

Manage the complete lifecycle of civic complaints.

### Responsibilities

- Create complaint
- Edit complaint (citizen, prior to assignment only)
- View complaint
- Maintain complaint history
- Track complaint lifecycle

### Users

- Citizen — create, edit (pre-assignment), view own, track
- Department Officer — view, view history
- Execution Provider — view (read-only, via assigned Work Order)

Note: routing/priority/severity edits happen in the Complaint Assignment component, not here —
Complaint Management owns the citizen-submitted record itself, which should stay accountable to
the citizen and not be directly editable by the officer or field team.

### Input

- Category
- Description
- Media ID
- Location ID

### Output

- Complaint ID
- Complaint record

### Dependencies

- Authentication & Authorization
- Media Management
- Location Management

---

## 4. Location Management Component

### Purpose

Manage geographic information associated with complaints.

### Responsibilities

- Capture GPS coordinates
- Map selection
- Reverse geocoding
- Store coordinates
- Validate locations (must resolve to a supported municipal ward/district)

### Users

- Citizen — capture/select location at submission
- Execution Provider — view location (read-only, for site visit)

### Input

- GPS coordinates
- Selected map location

### Output

- Location ID
- Address
- Coordinates

### Dependencies

Authentication & Authorization

---

## 5. Media Management Component

### Purpose

Manage complaint-related media.

### Responsibilities

- Upload images
- Store images
- Compress images
- Retrieve images
- Delete images
- Validate uploaded files

### Users

- Citizen — upload (at submission)
- Department Officer — retrieve (during complaint review)
- Execution Provider — upload (completion proof), retrieve

### Input

- Images

### Output

- Media ID

### Dependencies

Authentication & Authorization

---

## 6. Complaint Assignment Component

### Purpose

Assign complaints to the appropriate department and execution provider.

### Responsibilities

- Suggest department (auto-suggested from `ComplaintCategory` → default-department mapping;
  officer confirms or overrides)
- Manual complaint review
- Assign one or more departments, marking exactly one as the owning department and any others as
  contributors (see `AssignmentRole` — resolves multi-department routing without ambiguous
  ownership)
- Set and adjust complaint severity
- Set complaint priority
- Reassign complaints

### Users

- Department Officer

### Input

- Complaint
- Department
- AssignmentRole (Owner / Contributor)
- Severity
- Priority

### Output

- Assignment record(s)

### Dependencies

- Complaint Management
- Department Management

---

## 7. Department Management Component

### Purpose

Manage municipal departments and departmental users.

### Responsibilities

- Maintain department information
- Manage department officers (add/remove officer accounts)
- Department lookup
- Department configuration

### Users

- Government Analyst — maintains department records, manages officer accounts, department
  configuration (admin-level actions)
- Department Officer — department lookup, read-only view of own department's officer roster

### Input

- Department information

### Output

- Department records

### Dependencies

Authentication & Authorization

---

## 8. Work Order Management Component

### Purpose

Manage field execution of assigned complaints.

### Responsibilities

- Create work orders
- Assign execution providers
- View assigned work
- Update work progress
- Manage deadlines
- Track overdue work orders
- Monitor execution provider workload
- Batch nearby work orders for efficient field visits (`WorkOrderBatch`)

### Users

- Department Officer — create, assign, manage deadlines, monitor workload, batch
- Execution Provider — view assigned work, update progress

### Input

- Complaint assignment
- Execution Provider
- Deadline

### Output

- Work order

### Dependencies

- Complaint Assignment
- Complaint Management

---

## 9. Verification & Closure Component

### Purpose

Verify completed work before officially closing complaints.

### Responsibilities

- Review completion proof
- Approve completion
- Reject completion
- Return work for correction
- Close complaint

### Users

- Department Officer — reviews, approves/rejects, closes
- Execution Provider — read-only visibility into verification outcome; receives "return for
  correction" notices and re-submits proof

Note: Execution Provider is listed here because "Return work for correction" is only a meaningful
responsibility if the field team that receives that feedback is a recognized user of this
component.

### Input

- Completion report
- Resolution images

### Output

- Verified complaint
- Closed complaint

### Dependencies

- Work Order Management
- Media Management

---

## 10. Notification & Communication Component

### Purpose

Notify stakeholders throughout the complaint lifecycle.

### Responsibilities

- Complaint submission notifications
- Assignment notifications
- Status updates
- Completion notifications
- Escalation notifications
- Email notifications
- Push notifications
- SMS support (future enhancement)

### Users

- Citizen
- Department Officer
- Execution Provider
- Government Analyst

### Input

- Complaint lifecycle events
- Work order updates
- Verification results
- Escalation events (from Escalation & Policy Management)

### Output

- Notifications

### Dependencies

Receives notification-trigger events from Complaint Management, Complaint Assignment, Work Order
Management, Verification & Closure, and Escalation & Policy Management. This is one-directional —
Notification & Communication is always downstream, never a dependency of any other component.

**Implementation note:** In the actual project, components can invoke the Notification component
directly. A full event-driven messaging system is not required.

---

## 11. Reporting & Analytics Component

### Purpose

Provide operational dashboards and analytical reports.

### Responsibilities

- KPI dashboards
- Performance metrics
- Department comparisons
- Trend analysis
- Export PDF reports
- Export Excel reports
- Scheduled report delivery (`ReportSchedule`)

### Users

- Government Analyst — full dashboard, comparisons, trend analysis, export, scheduling
- Department Officer — own-department performance metrics (read-only)

### Input

- Complaint data
- Department data
- Work order data

### Output

- Dashboards
- Reports

### Dependencies

Reads data from Complaint Management, Department Management, and Work Order Management.

---

## 12. Escalation & Policy Management Component

### Purpose

Identify overdue and recurring civic issues against configurable SLA thresholds, and support
long-term infrastructure planning through tendering.

### Responsibilities

- Configure SLA thresholds per complaint category (`SLAPolicy`)
- Detect overdue complaints (`SLAPolicy.checkOverdue()`)
- Detect recurring/chronic complaints (`SLAPolicy.checkRecurrence()`)
- Generate chronic issue and escalation reports
- Prepare tender recommendations
- Support policy decisions

### Users

- Government Analyst

### Input

- Historical complaint data
- Performance metrics
- SLA threshold configuration

### Output

- Escalation reports
- Tender recommendations
- Policy reports
- Notification triggers ("Escalation Generated")
- Work orders (indirectly, via Tender → Project → Work Order Management)

### Dependencies

- Reporting & Analytics
- Complaint Management

Note: Work Order Management is **not** a dependency of this component. The relationship is
one-directional the other way — a published Tender creates Projects, which Work Order Management
turns into work orders. (The original document listed Work Order Management as a dependency here
*and* listed this component as a dependency of Work Order Management, an unintentional circular
dependency — see the corrected §8 above and `03_Class_Diagram/02_Component_flow_CivicSaathi.md`.)

---

## Final Component Interaction

```
Users
│
├── Citizen
├── Department Officer
├── Execution Provider
└── Government Analyst
│
▼
Authentication & Authorization
│
▼
User Management
│
▼
Complaint Management
┌────┴────┐
│         │
Location  Media
│         │
└────┬────┘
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
Notification & Communication


Complaint Management ───────┐
Department Management ──────┤
Work Order Management ──────┤
                             ▼
                   Reporting & Analytics
                             │
                             ▼
                Escalation & Policy Management
                             │
                 ┌───────────┴───────────┐
                 ▼                       ▼
        Work Order Management   Notification & Communication
        (new tender-based             ("Escalation Generated")
         work orders)
```

---

## Changes from the original PDF

1. **Removed the circular dependency** between Work Order Management (§8) and Escalation & Policy
   Management (§12) — the relationship is one-directional (Escalation → Work Order Management),
   matching every flow diagram in the project.
2. **Resolved the undefined "Contractor" role** — merged into `ExecutionProvider`
   (`ExecutionProviderType: IN_HOUSE | CONTRACTED`) everywhere it previously appeared as a separate,
   unmodeled user (§2, §3).
3. **Fixed authority-boundary gaps** in the Users lists: added Department Officer to Media
   Management (§5, needed for complaint review), added Execution Provider to Verification & Closure
   (§9, needed since "return work for correction" targets them), scoped "manage department
   officers" to Government Analyst instead of an undefined officer sub-role (§7), and clarified
   that Citizen/Officer/Execution-Team each have different levels of access to Complaint
   Management rather than one flat "Users" list (§3).
4. **Added `SLAPolicy`** as the class backing "Detect recurring complaints"/overdue detection (§12)
   — previously a responsibility with no supporting class or method anywhere in the project.
5. **Added `WorkOrderBatch`** as the class backing "Batch nearby work orders" (§8) — previously
   promised by a user story (Milestone 1, Story 3.11) and this component's own responsibility list,
   but unsupported by any class.
6. **Finalized the "Final Component Interaction" diagram** — the original PDF titled this section
   *"(Team Suggestion required!!)"*, i.e. it was left as an open TODO by the original authors. It's
   resolved here with the corrected one-directional Escalation/Work-Order/Notification flow.
