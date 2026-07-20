# CivicSaathi — Deep Project Audit (v2)

This supersedes the earlier shallow pass. Structured to follow the actual design pipeline the
team used: **Problem Statement → Milestone 1 (Users/Research/User Stories) → Component
Design → Component Flow (general) → Component Flow (CivicSaathi-specific) → HLD → LLD/Class
Diagram**. Each issue includes a recommended fix. Context throughout: this is a student SE
project (Milestone 2), so recommendations are scoped to "what a reviewer would dock points for
/ what will bite you in Milestone 3 implementation," not enterprise-grade hardening.

---

## Stage 1 — Problem Statement (`Milestone_1_Deliverables.pdf`, p.3)

Generally solid — clear problem framing, ties directly to the four pain-point categories used
later. Two issues:

**1.1 — "Four major stakeholder groups" but the doc only labels three tiers (Primary/Secondary/Tertiary), with two personas crammed into "Tertiary."**
Page 4 puts *both* Ground-level Worker and Government Analyst under "3. Tertiary User." If there
are genuinely four groups (as the opening line states), they shouldn't share one ordinal.
- **Fix:** Relabel as Primary / Secondary / Tertiary / Quaternary, or drop the ordinal tiering
entirely and just list "Four Stakeholder Groups" as a flat list — the ranking isn't used anywhere
downstream anyway (Component Design doesn't reference "tertiary user," it just lists role names).

**1.2 — Problem statement promises "policy-level decision support" and "intelligent routing" — two of the more ambitious claims — without any later doc defining what "intelligent" routing means.**
Complaint Assignment (Component Design §6) is explicitly manual ("Manual complaint review" is
listed as a responsibility, and Story 2.1 has the officer manually reviewing). "Intelligent
routing" never resurfaces as an actual capability (no rules engine, no auto-suggested department
beyond a vague "Suggest department" bullet with no logic described).
- **Fix:** Either scope the problem statement down to "category-based routing reviewed by an
officer" (matches what's actually built), or add one line to Component Design §6 describing what
"Suggest department" actually does (e.g., "auto-suggest department from ComplaintCategory
mapping, officer confirms/overrides").

---

## Stage 2 — Milestone 1: Users, Research, User Stories

**2.1 — "Contractor" is a phantom actor.**
EPIC 3's title is *"Field Resolution, Verification & Contractor Coordination"*, and Story 5.8 has
the analyst "assign [tenders] to selected contractors." But there is no "As a Contractor..." user
story anywhere, Contractor is not one of the four defined stakeholder groups, and (as shown in
later stages) it's inconsistently sprinkled into Component Design without ever being modeled.
- **Fix:** Decide now, before Milestone 3: is Contractor (a) the same entity as Execution Team
under a different name for the tendering context, or (b) a genuinely separate 5th actor (an
external company, not a municipal employee) who needs their own login, dashboard, and class? Given
the frontend only has screens for the 4 canonical roles, (a) is almost certainly the intended
answer — so rename every "Contractor" reference to "Execution Team" for consistency, or add one
sentence: *"Contractor = external Execution Team engaged via Tender; same system role."*

**2.2 — Story 2.2 ("Assignment to Multiple Departments... without transferring ownership") describes a data concept — primary/owning department vs. contributing department — that no downstream doc captures.**
Nothing in Component Design, HLD, or the class diagram distinguishes an "owning" assignment from
an "additional/contributing" one. `Assignment` is a flat list with no `isOwner` / `role` field.
- **Fix:** Add a field to `Assignment` (e.g., `AssignmentRole {OWNER, CONTRIBUTOR}`) in the class
diagram, or explicitly scope this story out of Milestone 2/3 if multi-department assignment isn't
being built yet.

**2.3 — Story 3.11 ("Batching Nearby Complaints") and the matching Component Design §8 responsibility ("Batch nearby work orders for efficient field visits") have zero representation in the class diagram.**
`WorkOrder` has no batch/cluster ID, no geospatial grouping field, nothing. This is a feature
promised in two separate docs with no data model to support it.
- **Fix:** Either add a `WorkOrderBatch` class (id, list of WorkOrders, shared location radius) to
the LLD, or mark this story as a stretch-goal / Milestone-4 item so it stops being cited as
already-designed.

**2.4 — EPIC 4 names personas that don't exist: "District IT Admin," "Higher Authorities," "Collector / Commissioner."**
The epic description says it "Covers data visibility... for District IT Admin, Higher Authorities,
and the Collector / Commissioner," but every single story in the epic is written "As a Government
Analyst" (except 4.7, which is Department Officer). These three named roles appear nowhere else in
any doc (not in the 4-persona list, not in the class diagram, not in Auth's role list).
- **Fix:** Either these are just informal synonyms for "Government Analyst" (most likely — the
Milestone 1 persona description literally says "Government Analysts include district
administrators, commissioners, collectors...") — in which case reword the epic description to say
so explicitly — or they're meant to be distinct system roles with different permissions, in which
case they need their own row in the Auth component's role list.

**2.5 — Story 4.4/4.5 imply per-department, configurable SLA thresholds ("SLA thresholds are breached"), while Story 5.2 hardcodes a single global threshold ("unresolved beyond 15 days") and Story 5.5 hardcodes another ("re-filed 3+ times within 6 months").**
No class anywhere (SLA, Threshold, Policy) stores these numbers. They're described as if
configurable in 4.4 but implemented as magic numbers in 5.2/5.5.
- **Fix:** Add a lightweight `SLAPolicy` or `PolicyThreshold` class (departmentId/category,
thresholdDays, recurrenceCount, recurrenceWindowDays) to the LLD, owned by Escalation & Policy
Management. This single class would resolve three separate loose threads at once.

**2.6 — "Duplicate complaints" (a cited pain point on p.5) and "re-filed 3+ times... chronic issues" (Story 5.5) are two different phenomena that get conflated.**
A *duplicate* is two citizens reporting the same live pothole today; a *chronic/recurring* issue
is the same pothole reported 3 times over 6 months because it keeps recurring after being
"fixed." Neither is actually detectable with the current model — `ComplaintLocation` has lat/long
but no dedup key or matching radius, and there's no method anywhere that implements either check.
- **Fix:** Treat these as two separate, explicitly named responsibilities: "duplicate detection at
submission time" (Complaint Management, real-time, needs a proximity+category+time-window query)
vs. "chronic issue detection" (Escalation & Policy Management, batch/periodic job). Document both
as distinct with their own (even if simple) matching rule.

---

## Stage 3 — Component Design (`Design_of_Components.pdf`)

**3.1 — Circular dependency: §8 Work Order Management lists Escalation & Policy Management as a dependency, and §12 Escalation & Policy Management lists Work Order Management right back.**
Every flow diagram in the project (component flow, CivicSaathi flow, HLD's internal business flow)
draws this as one-directional: `Escalation & Policy Management → Work Order Management` (tender
work becomes a work order, not the reverse).
- **Fix:** Remove "Escalation & Policy Management" from §8's dependency list. If Work Order
Management genuinely needs escalation data (e.g., to know a work order originated from a tender),
that's a one-way *read*, not a bidirectional dependency — say so explicitly instead of listing it
as a plain dependency.

**3.2 — Authority-boundary gaps: several components list "Users" that don't match their own listed Responsibilities.**
- §5 Media Management lists Users as *Citizen, Execution Team* only — but Department Officer
  needs to "Retrieve images" while reviewing complaints (Story 2.1, and Component §3's own
  "review complaint" responsibility depends on seeing photo evidence). Officer is missing.
- §9 Verification & Closure lists Users as *Department Officer* only — but one of its own listed
  responsibilities is "Return work for correction," which is meaningless unless Execution Team can
  see it (matches Story 3.6/3.12, both about the field worker receiving/acting on returned work).
  Execution Team is missing.
- §7 Department Management lists Users as *Department Officer, Government Analyst* — but also
  lists "Manage department officers" as a responsibility, implying some officer manages other
  officers, without any sub-role (e.g., "Head/Nodal Officer") to justify who has that authority.
- §8 Work Order Management's Users omit "Contractor" even though Contractor appears in §2 and §3's
  user lists and this is the component that would actually issue contractor work — see 2.1 above,
  resolve together.
- **Fix:** Add Department Officer to §5's Users, Execution Team to §9's Users, and either define a
  "Head Officer"/admin sub-role for §7 or reassign that responsibility to Government Analyst only.
  Resolve Contractor per 2.1 first, then §8's user list falls out naturally.

**3.3 — §3 Complaint Management's Users list ("Citizen, Department Officer, Execution Team, Contractor") is broader than what its Responsibilities justify.**
Responsibilities are Create/Edit/View complaint + history/lifecycle tracking. It's not obvious why
Execution Team or Contractor would ever "Edit complaint" (the citizen-submitted record) rather
than update their own WorkOrder — if a field worker can edit the original complaint record, that's
a data-integrity/accountability risk in a grievance-tracking system (citizens' original complaint
text should arguably be immutable after submission).
- **Fix:** Split "Edit complaint" into what's actually being edited: officer edits *routing
metadata* (via Complaint Assignment, already a separate component), execution team edits *work
status* (via Work Order Management, already separate). Complaint Management itself should probably
only expose Create/View/history to Citizen and Officer — tighten the Users list accordingly.

**3.4 — §12 Escalation & Policy Management lists "Detect recurring complaints" as a responsibility, but no class anywhere (Tender, Project, or otherwise) implements detection logic.**
This is the same gap as 2.6 above, viewed from the component side.
- **Fix:** See 2.6's fix — once an SLAPolicy/threshold class exists, give it or Complaint a
`checkForRecurrence()`/`flagChronic()` method so the responsibility has a home.

**3.5 — The "Final Component Interaction" diagram at the very end of the document is literally titled *"(Team Suggestion required!!)"*.**
This means the document's own authors marked the overall interaction diagram as unresolved/open —
yet HLD and the class diagrams were apparently built on top of it as if it were final.
- **Fix:** This is worth flagging to the team explicitly and closing out before citing Component
Design as a "done" Milestone 2 deliverable (the tracker currently marks it done). Either finalize
this diagram and remove the placeholder title, or note in the tracker that it's provisional.

---

## Stage 4 — Component Flow, general (`01_Component_flow.md`)

**4.1 — Leftover prompt artifact left in a deliverable file: "Component Wireframe ← (what you're asking for)".**
This reads as an unedited copy-paste from a chat/AI prompt, not cleaned up for submission.
- **Fix:** Remove the parenthetical; it adds no information and looks unpolished in a graded
deliverable.

**4.2 — The generic flow's terminology doesn't match the actual deliverable names.**
It says "Component Wireframe" as a pipeline stage, but the real folder/file is
`02_Component_Design/Design_of_Components.pdf` — nowhere is it called a "wireframe" (wireframes
are usually UI sketches; this doc is a component responsibility spec, not a wireframe). Also, this
generic flow never lists "Component-to-Class Mapping" as its own stage even though the team
produced a whole separate deliverable for it (`06-component-to-class-mapping.md`).
- **Fix:** Rename the stage to "Component Design" to match the actual folder, and add
"Component-to-Class Mapping" as an explicit stage between Class Diagram and Database Design, since
that's genuinely where it sits in the team's own traceability chain (see
`06-component-to-class-mapping.md`'s own "Overall Traceability" diagram, which already implies
this).

---

## Stage 5 — Component Flow, CivicSaathi-specific (`02_Component_flow_CivicSaathi.md`)

**5.1 — Arrow direction contradicts the stated data dependency.**
The diagram draws `Complaint Assignment → Department Management` (assignment happens, *then*
department management). But Component Design §6 (Complaint Assignment) lists **Department
Management as its own dependency** — meaning department records must already exist/be queryable
*before* a complaint can be assigned to one. The arrow direction implies the opposite order.
- **Fix:** Either relabel these arrows as "control flow / UI navigation order" (in which case add a
one-line legend explaining that direction ≠ data dependency), or flip the arrow so Department
Management sits upstream of Complaint Assignment to match §6's dependency list.

**5.2 — Notification & Communication is drawn feeding *into* Escalation & Policy Management — backwards from what the HLD says.**
This diagram's cross-cutting section joins Notification & Communication and Reporting & Analytics
both flowing down into Escalation & Policy Management. But `03_HLD_Civic_Saathi.md`'s own
Notification event list explicitly includes **"▲ Escalation Generated"** as an event that
*triggers* a notification — i.e., Escalation & Policy Management should point *into* Notification,
not the reverse.
- **Fix:** Flip that one arrow: `Escalation & Policy Management → Notification & Communication`.
Reporting & Analytics feeding into Escalation & Policy Management (as a *data source* for
recurring-issue detection) makes sense and can stay as-is.

---

## Stage 6 — HLD (`03_HLD_Civic_Saathi.md`)

**6.1 — Undecided framework/DB stack: "ORM (SQLAlchemy / Django ORM)" and "PostgreSQL / MySQL" are both presented as either/or with no decision made.**
SQLAlchemy and Django ORM imply two different web frameworks (Flask/FastAPI vs. Django) — you
can't casually pick between them later without it affecting nearly everything else (project
layout, auth session handling, migrations tooling). `pyproject.toml` has zero dependencies
currently, so there's no evidence a decision has actually been made yet.
- **Fix:** Pick one stack now, before Milestone 3 backend work starts (given Python 3.13 is
already pinned and the frontend is static HTML/React screens, FastAPI + SQLAlchemy + PostgreSQL is
the more common modern pairing for this kind of project). Update `pyproject.toml` dependencies
once chosen so it stops being purely aspirational.

**6.2 — Database Layer box lists only 8 tables; 7 of the ~19 LLD classes have no listed table.**
Listed: Users, Complaints, Departments, Work Orders, Media, Locations, Notifications, Reports.
Missing: Assignment, ComplaintCategory, ComplaintStatusHistory, ReportSchedule, Tender, Project,
UserSession.
- **Fix:** Since the HLD is meant to preview the DB layer ahead of the dedicated DB design
deliverable (still marked "pending" in the Milestone 2 tracker), just add the missing 7 table
names to this box for completeness — cheap fix, and it'll keep the HLD in sync once the real DB
design doc is written.

**6.3 — No object/blob storage service named for Media, despite photo upload being central to the whole product.**
External Services lists Google Maps API, Email Service, Push Notification Service, SMS Gateway —
nothing for image storage (S3 / GCS / Azure Blob / Cloudinary / even local disk with a CDN in
front). Media Management's "Store images"/"Compress images" responsibilities have no backing
infra.
- **Fix:** Add one line to External Services: an object storage service (pick one, e.g., "AWS S3
/ Cloudinary for media storage").

**6.4 — No scheduler/job-runner component, despite two user stories requiring one.**
Story 4.6 (scheduled automated reports) and the `ReportSchedule` class (`frequency`, `nextRun`,
`schedule()`, `cancel()`) both assume something executes scheduled jobs. Nothing in any of the
four HLD layers (Presentation/Application/Data/External) represents a scheduler, cron, or
background worker.
- **Fix:** Add a line under Application/Business Layer or External Services: "Scheduled Job Runner
(e.g., Celery + Redis, or a cron-triggered endpoint) — executes `ReportSchedule` entries."

**6.5 — Visual nesting in the Application Layer box misrepresents component boundaries.**
Location Management, Media Management, and Complaint Assignment are drawn as indented
sub-bullets *under* Complaint Management, implying containment. But Component Design's own
numbered list (§1–§12) treats all twelve as peer, top-level components — Location and Media
happen to be *compositions* of Complaint at the class level (`Complaint *-- ComplaintLocation`,
`Complaint *-- Media`), but Complaint Assignment is not a composition, it's a separate component
with its own class (`Assignment`) that merely references Complaint.
- **Fix:** Flatten the indentation for Complaint Assignment (make it a peer bullet, not nested),
and optionally add a one-line note that Location/Media nesting reflects the class-level composition
relationship specifically, not a general component-containment rule.

**6.6 — HLD promises 7 notification-triggering events; the class diagram only models 1 of them.**
HLD lists: Complaint Submitted, Complaint Assigned, Work Order Created, Progress Updated,
Complaint Verified, Complaint Closed, Escalation Generated — "All business components can invoke
the Notification service." But in the class diagrams, the only actual relationship edge into
`Notification` is `Complaint --> Notification : triggers`. There's no edge from `Assignment`,
`WorkOrder`, `ComplaintStatusHistory` (verification), or Escalation-related classes.
- **Fix:** Add the missing relationship edges in `04-complete-class-diagram.md`:
`Assignment --> Notification`, `WorkOrder --> Notification`, and (once an Escalation class/method
exists per 2.6/3.4) `Escalation --> Notification`. This is a quick, high-value fix since it's just
adding edges that the HLD already promises exist.

---

## Stage 7 — LLD / Class Diagram (`04_LLD_and_Class_Diagram/*`)

**7.1 — Methods silently dropped between the domain-level diagrams and the "complete" merged diagram — likely accidental, worth checking with the team.**
- `DepartmentOfficer.closeComplaint()` exists in `01-user-domain.md` but is **missing** from
  `04-complete-class-diagram.md`, even though Verification & Closure explicitly lists "Close
  complaint" as an officer responsibility.
- `GovernmentAnalyst.monitorProjects()` exists in `01-user-domain.md` but is **missing** from
  `04-complete-class-diagram.md`, even though `Project` exists and Story 5.9 explicitly requires
  project-progress monitoring.
- **Fix:** Re-add both methods to the complete diagram — this looks like an accidental drop during
  merge, not an intentional simplification, since the responsibilities they support are still
  listed everywhere else.

**7.2 — `ExecutionTeam.viewWorkOrders()` was renamed to `viewAssignments()` in the merged diagram — and the new name is conceptually wrong given the model's own relationships.**
The relationships explicitly say `WorkOrder --> ExecutionTeam : assigned to` and
`Assignment --> DepartmentOfficer : assigned by` — i.e., Assignment belongs to the officer's
routing step, WorkOrder is what the field team actually receives (matches Story 2.5 "Assigned
Complaint Dashboard" and Story 3.7 "Work Order Receipt," both about the field worker seeing *work
orders*, not assignments).
- **Fix:** Rename `viewAssignments()` back to `viewWorkOrders()` on `ExecutionTeam` in
`04-complete-class-diagram.md`.

**7.3 — `Assignment "1" --> "1..*" WorkOrder : creates` forces every Assignment to have at least one WorkOrder immediately — but Assignment and WorkOrder are explicitly separate components/steps.**
Component Design treats "Complaint Assignment" (§6) and "Work Order Management" (§8, "Create work
orders") as two distinct responsibilities/steps. A `1..*` multiplicity makes it structurally
impossible to represent an assignment that's been made but doesn't have a work order yet (the
normal in-between state during the officer-review → field-dispatch gap).
- **Fix:** Change multiplicity to `0..*`.

**7.4 — `Complaint "1" *-- "1..*" Media : contains` forces every complaint to have at least one photo — stricter than what any user story actually requires.**
Story 1.2 says the citizen "wants to" upload photos (a desirable capability), not that the system
must reject photo-less complaints (e.g., a water-supply-interruption report may have nothing
meaningful to photograph).
- **Fix:** Change multiplicity to `0..*` unless the team explicitly wants to mandate at least one
photo per complaint (in which case, document that as a deliberate submission-form validation rule
somewhere, since it's a real UX constraint worth calling out).

**7.5 — `ComplaintStatusHistory`'s "generates" source disagrees between the domain diagram and the complete diagram.**
`02-complaint-domain.md`: `Complaint --> ComplaintStatusHistory : generates`.
`04-complete-class-diagram.md`: `WorkOrder --> ComplaintStatusHistory : generates`.
- **Fix:** Pick one. Given `ComplaintStatusHistory.oldStatus/newStatus` are typed as
`ComplaintStatus` (the Complaint's status enum, not `WorkStatus`), the domain diagram's version
(`Complaint --> ComplaintStatusHistory`) is the more internally consistent choice — update the
complete diagram to match it.

**7.6 — No enum is ever actually defined, anywhere, despite being used as a type on nearly every class.**
`ComplaintStatus`, `Priority`, `Severity`, `WorkStatus`, `UserRole`, `AccountStatus`, `MediaType`,
`NotificationType`, `ReportType`, `ExportFormat`, `Frequency`, `TenderStatus`, `ProjectStatus`,
`ExecutionType` — all referenced as field types across the class diagrams, and
`05-drawio-layout-guide.md` even reserves a whole "ENUMS (Bottom Row)" section of the diagram for
them — but not one of these enums has its actual value list written down anywhere in the repo.
This is the single biggest concrete gap in the LLD: the state machines the whole system depends on
(what are the valid complaint statuses and legal transitions between them?) don't exist yet.
- **Fix:** Add an `enums.md` (or a section in `04-complete-class-diagram.md`) defining each enum's
values, at minimum for the two that gate the core workflow:
  - `ComplaintStatus`: e.g., `SUBMITTED → ASSIGNED → IN_PROGRESS → RESOLVED → VERIFIED → CLOSED`
    (+ `REJECTED` as an off-ramp)
  - `WorkStatus`: e.g., `PENDING → IN_PROGRESS → COMPLETED → REJECTED`
  This also directly resolves the ambiguity in 2.x above about how `Complaint.status` and
  `WorkOrder.workStatus` relate to each other.

**7.7 — `Citizen.gpsEnabled: Boolean` models a device/session capability as a permanent attribute of the person.**
GPS availability is a property of a specific submission/device at a point in time, not a durable
fact about a citizen (a citizen might submit one complaint with GPS on and another with it off).
- **Fix:** Move this flag to `ComplaintLocation` (e.g., `isGpsCaptured: Boolean`) instead of
`Citizen`.

**7.8 — `05-drawio-layout-guide.md`'s own class/relationship count is stale.**
It says "approximately 16 classes and around 25 relationships," but `04-complete-class-diagram.md`
actually has 19 classes (User, Citizen, DepartmentOfficer, ExecutionTeam, GovernmentAnalyst,
UserSession, Complaint, ComplaintCategory, ComplaintLocation, Media, Assignment, WorkOrder,
ComplaintStatusHistory, Notification, Department, Report, ReportSchedule, Tender, Project).
- **Fix:** Update the count (or just remove the specific numbers and say "the diagram is dense
enough that A3 landscape is required" without citing stale figures that'll need re-updating every
time a class is added).

**7.9 — Component-to-class mapping: Verification & Closure maps only to `ComplaintStatusHistory`, but its actual responsibilities live on `WorkOrder`/`Complaint`.**
"Approve completion," "Reject completion," "Close complaint" are implemented as
`WorkOrder.completeWork()` and `Complaint.closeComplaint()` in the class diagrams — not as methods
on `ComplaintStatusHistory` (which only has `recordStatus()`). Since this mapping document's
stated purpose is to *guarantee* consistency between components and classes, this is a direct
contradiction of its own goal.
- **Fix:** In `06-component-to-class-mapping.md` §9, add `WorkOrder` and `Complaint` to
Verification & Closure's class list alongside `ComplaintStatusHistory`.

---

## Stage 8 — ERD (`04_ERD/civicsaath_erd.dbml`)

This file was derived from a separate source (`CivicSaathi_UML_Documentation_Styled (1).html`,
not in the repo) rather than from the corrected `04_LLD_and_Class_Diagram/*.md` files from Stage
7, so it has both drifted from the now-fixed LLD and introduced new scope that was never approved
anywhere upstream (no user story, component, or HLD entry backs it). Findings below; nothing has
been edited yet per your request — this is audit-only, fixes come next.

**8.1 — Guest-citizen design contradicts its own uniqueness constraint (this will actually fail in Postgres).**
The note under `citizens.customer_ref` says *"a new customer row is created per new docket"* for
guests. But `users.email` is `[not null, unique]`, and every `citizens` row is a 1:1 subtype of a
`users` row. If the same person submits two guest complaints with the same email address, creating
a second `users` row with that email violates the unique constraint — the schema and the design
note directly contradict each other.
- **Fix:** Either (a) look up/reuse an existing `users` row by email for repeat guest submissions
  instead of always inserting a new one (drop "new row per docket" from the note), or (b) if a
  fresh identity per docket is actually wanted, drop the `unique` constraint on `users.email` and
  enforce uniqueness only for *registered* (non-guest) accounts via a partial unique index
  (`UNIQUE (email) WHERE role = 'CITIZEN' AND password_hash IS NOT NULL`, or similar).

**8.2 — Guests, organizations, and non-profit accounts are new scope with no backing anywhere upstream.**
`citizens.is_guest`, `account_type (INDIVIDUAL/ORGANIZATION/NON_PROFIT)`, and the whole
guest-checkout flow implied by `customer_ref` don't trace back to any Milestone 1 user story
(which only defines an individual "Complainant Citizen"), any Component Design responsibility, or
any HLD layer.
- **Fix:** Either retroactively add the missing user stories / component responsibilities /
  Auth-component notes for guest submission and org/non-profit accounts (if this is genuinely
  planned scope), or scope it out of the "core" ERD the same way `tenders`/`projects` are already
  explicitly marked `OUT-OF-CORE-FLOW` in this same file — apply that same label/section split to
  the guest + account_type columns so it's clear they're speculative, not approved.

**8.3 — AI-assisted categorization and AI-assisted verification are entirely new, ungrounded scope, and are the biggest addition in this file.**
`complaints.AI_recommended_category`, `complaints.ai_category_confidence`, and the whole
`resolution_verification` table (`ai_match_score`, `ai_verdict`) describe a machine-learning
subsystem that doesn't appear in any Milestone 1 story (Story 1.1 has the *citizen* pick a
category manually; Story 3.3 has the *officer* review resolution manually — no story mentions AI
assistance anywhere), any Component Design responsibility, or any HLD layer/external service (no
ML service is listed in External Services). Unlike `tenders`/`projects`, these AI columns are
**not** marked out-of-core — they're embedded directly in the core `complaints` table and a new
first-class table.
- **Fix:** Same treatment as 8.2 — either write the missing upstream docs (a user story for
  AI-assisted routing, a Component Design entry, an HLD External Services line for the ML
  model/service actually being called), or explicitly mark these columns/table
  `OUT-OF-CORE-FLOW` / "Milestone 4 stretch goal" so a reviewer doesn't mistake it for
  already-approved scope.

**8.4 — `complaint_status` enum has drifted from (and is richer than) the one just defined in `00-enums.md`.**
This file: `SUBMITTED, ACKNOWLEDGED, UNDER_REVIEW, CONFIRMED, ASSIGNED, IN_PROGRESS, RESOLVED,
VERIFIED, CLOSED, REJECTED, REOPENED` (11 states, no transition diagram given).
`00-enums.md`: `SUBMITTED → ASSIGNED → IN_PROGRESS → RESOLVED → VERIFIED → CLOSED` (+`REJECTED`,
7 states, transitions documented). Every other enum in this file (`severity_level`, `work_status`,
`report_type`, `notification_type`, etc.) has similarly diverged in both naming and value sets
from the LLD's `00-enums.md`.
- **Fix:** Reconcile these two documents into one authoritative enum source before either is
  treated as final — see Cross-Cutting X.4 below for the recommended approach.

**8.5 — Cross-table integrity rules exist only as comments, not as constraints — several are checkable and currently unenforced.**
- `resolution_verification.before_evidence_id` / `after_evidence_id` reference `evidence.evidence_id`
  with no constraint tying that evidence row's `complaint_id` (or `work_order_id`) back to the
  same complaint/work order as the `resolution_verification` row itself — a verification could
  accidentally link to evidence from a different complaint entirely.
- Nothing enforces that `before_evidence_id` actually points to a row with
  `evidence_role = 'BEFORE_RESOLUTION'` (it could point to a `COMMENT` row).
- `assignments` has no unique constraint on `(complaint_id, department_id)`, so the same
  complaint could be assigned to the same department twice with no error.
- **Fix:** These are reasonable to leave as comments in a DBML sketch (DBML doesn't support
  cross-column CHECK constraints well), but flag them explicitly for the real DDL/migration
  script as either DB-level triggers/CHECK constraints or application-layer validation — don't
  let them silently stay comment-only once real migrations are written.

**8.6 — `evidence` conflates file attachments with free-text comments under one table literally named "evidence," and comments have no enforced author.**
`evidence_type = TEXT` is used to store comments ("a comment is a form of evidence"), and
`evidence.uploaded_by` is nullable ("NULL if system-generated"). But a citizen/officer/field-worker
comment without a recorded author breaks the accountability trail this whole system is built
around (see the Milestone 1 pain point "limited accountability").
- **Fix:** At minimum, make `uploaded_by` conditionally required (`NOT NULL` whenever
  `evidence_role = 'COMMENT'`, nullable only for genuinely system-generated status-change entries
  — which arguably belong in `complaint_status_history`, not here, since that table already exists
  for exactly this purpose). Consider whether a comment really belongs in a table named `evidence`
  at all, or whether `complaint_status_history.remarks` / a small dedicated `complaint_comments`
  table would be a clearer split between "proof files" and "conversation."

**8.7 — `notifications.type` models delivery *channel* (EMAIL/SMS/PUSH/IN_APP), not notification *event* — losing the event-category axis `00-enums.md`'s `NotificationType` was designed to capture.**
There's no column here for "which of the seven lifecycle events triggered this" (Complaint
Assigned vs. Escalation Generated, etc.) — only free-text `message` and delivery channel. This
means you can't query "how many escalation notifications were sent this month," only "how many
emails were sent."
- **Fix:** Add an `event_type` column (using the `notification_type` enum values as currently
  defined in `00-enums.md` — `COMPLAINT_SUBMITTED`, `ESCALATION_GENERATED`, etc.) and rename the
  current `type` column to `channel` (`EMAIL/SMS/PUSH/IN_APP`). Two separate columns, two separate
  concerns.

**8.8 — None of the Stage-7 LLD fixes carried forward into this ERD.**
`AssignmentRole` (owner vs. contributor department, resolving Story 2.2), `WorkOrderBatch`
(Story 3.11 nearby-complaint batching), and `SLAPolicy` (overdue/recurrence thresholds — the very
table `reports.report_type = 'SLA_COMPLIANCE'` needs to compute against) are all absent from this
ERD, since it was generated from a different, older source than the corrected LLD.
- **Fix:** Add `assignments.role (AssignmentRole)`, a `work_order_batches` table, and an
  `sla_policies` table (mirroring the class diagram's fields:
  `policy_id, category_id, threshold_days, recurrence_count, recurrence_window_days`) before this
  ERD is treated as in sync with the LLD.

**8.9 — Minor naming-convention slip: `complaints.AI_recommended_category` breaks the file's own snake_case convention.**
Every other column in the file is lowercase snake_case; this one column has an uppercase `AI_`
prefix. Harmless in DBML itself, but risks becoming a quoted-identifier headache in Postgres if
someone copies the exact casing into a migration.
- **Fix:** Rename to `ai_recommended_category` for consistency.

---

## Cross-Cutting Issues (span multiple stages)

**X.1 — "Contractor" undefined role.** Touches Stage 2, 3, and (by omission) 7. Resolve once,
apply everywhere (see 2.1's fix).

**X.2 — No enum/state-machine definitions.** Touches Stage 7 directly but blocks understanding of
Stage 2 (status visibility stories), Stage 5 (verification flow), and Stage 6 (notification
triggers) — arguably the single highest-leverage fix in this whole audit, since almost every other
status-related ambiguity traces back to "what are the actual states and transitions?" never being
written down (see 7.6).

**X.3 — Arrow-direction contradictions around Escalation & Policy Management.** Three different
documents (Component Design §8/§12 dependencies, Component Flow CivicSaathi diagram, HLD's
Notification event list) each imply a different relationship direction between Work Order
Management, Notification, and Escalation & Policy Management. Resolving 3.1 and 5.2 together will
fix all three inconsistencies at once, since they all stem from the same underlying
under-specified relationship. **Status: fixed** in the current `02_Component_flow_CivicSaathi.md`,
`Design_of_Components.md`, and `03_HLD_Civic_Saathi.md`.

**X.4 — Enum/state-machine values now disagree between the LLD (`00-enums.md`) and the ERD
(`civicsaath_erd.dbml`).** This is a direct continuation of X.2/7.6: the LLD fix defined one
authoritative enum source, but the ERD was built from a different, older/independent source and
diverges on nearly every enum (`complaint_status` has 11 states in the ERD vs. 7 in the LLD;
`severity_level`, `work_status`, `report_type`, `notification_type` etc. all differ too — see 8.4).
- **Fix:** Before implementation starts, do one reconciliation pass: treat `00-enums.md` as the
  source of truth (it has documented transitions, the ERD doesn't) and update the ERD's enums to
  match — or, if the ERD's richer `complaint_status` (e.g. `ACKNOWLEDGED`, `UNDER_REVIEW`,
  `REOPENED`) reflects real product decisions made after the LLD was written, port those states
  back into `00-enums.md` with documented transitions instead. Pick one direction, don't leave
  both as independently "current."

---

## Priority Order (fix these first)

1. **Define the enums** (7.6) — unblocks the most downstream ambiguity with the least effort.
2. **Resolve the Escalation/Work-Order/Notification direction contradiction** (3.1, 5.2, X.3) —
   three docs currently disagree on one relationship.
3. **Decide what "Contractor" is** (2.1, X.1) — affects Stage 2, 3, and 7 simultaneously.
4. **Re-add the two dropped methods** (`closeComplaint()`, `monitorProjects()`) and fix the
   `viewAssignments()`/`viewWorkOrders()` mislabel (7.1, 7.2) — quick, mechanical fixes.
5. **Fix multiplicities** on `Assignment→WorkOrder` and `Complaint→Media` (7.3, 7.4).
6. **Add the missing Notification relationship edges** (6.6) and fix `ComplaintStatusHistory`'s
   generator (7.5).
7. **Pick one backend stack** (FastAPI+SQLAlchemy+PostgreSQL, or Django) before Milestone 3 build
   work starts (6.1).
8. Lower priority / polish: authority-boundary gaps in Component Design Users lists (3.2, 3.3),
   missing DB tables and missing storage/scheduler services in the HLD (6.2–6.5), the leftover
   prompt artifact and terminology drift in the general Component Flow doc (4.1, 4.2), stale
   counts in the layout guide (7.8), the "Team Suggestion required!!" TODO left in the Component
   Design PDF's final diagram (3.5).

Items 1–8 above (Stages 1–7) have been **applied** — see
`02_Component_Design/Design_of_Components.md`, `03_Class_Diagram/01_Component_flow.md`,
`03_Class_Diagram/02_Component_flow_CivicSaathi.md`, `03_Class_Diagram/03_HLD_Civic_Saathi.md`,
and `03_Class_Diagram/04_LLD_and_Class_Diagram/*.md`.

## Stage 8 (ERD) priority order — not yet applied

1. **8.1 — fix the guest-citizen/email-uniqueness contradiction.** This is the only finding in the
   whole audit that will actually throw a database error, not just a design ambiguity.
2. **X.4 / 8.4 — reconcile the enum divergence** between `00-enums.md` and the ERD before either
   is implemented against.
3. **8.8 — port the Stage-7 LLD fixes** (`AssignmentRole`, `WorkOrderBatch`, `SLAPolicy`) into the
   ERD so it's back in sync with the class diagram.
4. **8.2 / 8.3 — decide the fate of guest/org accounts and the AI subsystem**: either backfill the
   missing user stories/component/HLD entries, or explicitly mark them `OUT-OF-CORE-FLOW` like
   `tenders`/`projects` already are.
5. **8.6 / 8.7 — fix the `evidence`/comment-authorship gap and the notification channel-vs-event
   conflation.**
6. **8.5 — note the unenforced cross-table integrity rules** for the future DDL/migration pass.
7. **8.9 — cosmetic** column-naming fix.

---

## Follow-up Audit — 20 July 2026

This follow-up was performed in the requested delivery order (Milestone 1 user stories →
component design → class diagram/ERD → API catalogue → implementation assets). It does not
repeat items which are now fixed in the current sources.

### Confirmed resolved / not findings

**F.1 — UserSession multiplicity is already correct.**
`CivicSaathi_class_diagram.md` models `User "1" --> "0..*" UserSession : owns`, and the ERD has a
separate `user_sessions` row per `session_id`, linked by `user_id`. This supports one user having
multiple concurrent or successive sessions; session creation must insert a new row, while logout
or password reset invalidates the applicable row(s). No class-diagram change is needed.

**F.2 — A complaint can currently be registered without media.**
The UML relationship is `Complaint "1" *-- "0..*" Media`, and `POST /complaints` explicitly says
media is optional and may be attached later. This is consistent with Story 1.2's wording (the
citizen *wants* to upload photos, not that every complaint must have them). Keep it optional so
non-visual issues can be reported. If the team wants evidence for selected categories, add an
explicit, category-level policy rather than changing the global cardinality to `1..*`.

### Remaining findings

**F.3 — Tender/Project is wrongly marked `OUT-OF-CORE-FLOW`, and its authority is assigned to the
wrong role.**
Milestone 1 Stories 5.6–5.9 explicitly require recurring-issue tendering, tender preparation and
publication, contractor assignment, and project-progress monitoring. Nevertheless, the ERD,
API README, and Escalation API label `Tender`/`Project` as "not backed by any Milestone 1 user
story" and speculative. The same API gives a `GOVERNMENT_ANALYST` authority to create, publish,
and award tenders, while the class diagram gives `GovernmentAnalyst.createTender()`.

- **Why this matters:** it makes an assessed requirement look optional and grants procurement
  actions to a reporting/analysis persona. It is also the unresolved clarification raised in the
  review comment.
- **Decision and fix:** define the terms once: a **Tender** is the procurement invitation/scope;
  an awarded tender creates one or more **Projects**, each being the execution-and-monitoring
  record. Make `DEPARTMENT_OFFICER` (or an explicitly named `NODAL_OFFICER` sub-role) create the
  tender, prepare/publish it, award it, and supervise the resulting project. Keep
  `GOVERNMENT_ANALYST` read-only for reports, recommendations, and cross-department monitoring.
  Remove the `OUT-OF-CORE-FLOW` labels and update the LLD methods, ERD `tenders.created_by`, and
  the tender/project API authorization consistently. If real procurement approval is deliberately
  outside the system, add an `approval_reference`/`approved_by` field and say the officer records
  the approved outcome rather than approving it in CivicSaathi.

**F.4 — The Contractor/Execution Team fix is only partial: a legal contractor organisation is
still being treated as a user/team.**
The current documents say `ExecutionTeam` covers in-house crews and contractor crews via
`ExecutionType`, but the tender award endpoint selects `executionTeamId`. This conflates the
external vendor that wins a tender with the field workforce that performs a work order. It cannot
cleanly model one contractor with several crews/users, contractor contact/compliance details, or
an awarded contractor later deploying a different crew.

- **Recommended durable model:** use `ExecutionProvider` (or `ContractorOrganization`) as the
  assignment target. It has `providerType {IN_HOUSE, CONTRACTOR}`, organisation/contact details,
  and, for contractors, tender-award details. Model individual field users/crews separately and
  link them to the provider. Then `Project -> ExecutionProvider`, while `WorkOrder ->
  ExecutionTeam/Crew` (optionally through the provider). The logged-in field role remains
  `EXECUTION_TEAM`; "Contractor" is not a fifth application role.
- **Minimum Milestone-3 version:** retain the current table/class name but document that one
  `ExecutionTeam` row represents the provider organisation, add an organisation/contact field,
  and state that all its workers use accounts scoped to that organisation. Use the terms
  "contracted execution provider" everywhere; do not alternate between Contractor and Execution
  Team without this definition.

**F.5 — The Tender data model cannot yet produce the tender document required by Story 5.7.**
`tenders` contains only title, status, dates, and workload estimate. It has no link to the
recurring complaint(s), location/ward, category, complaint history, scope, milestones, or award
record; `projects` has no project timeline/milestones despite Story 5.9 requiring milestone
reports.

- **Fix:** add a `tender_complaints` junction table (or a documented source-complaint query),
  a tender scope/location/category snapshot, and `project_milestones` with due date, status,
  progress, evidence, and reporter. The Tender/Project APIs should expose those fields before
  this path is claimed to satisfy Stories 5.7–5.9.

**F.6 — API contracts name persisted fields that the ERD does not contain.**
`POST /assignments/{assignmentId}/work-orders` accepts and returns `instructions`, but
`work_orders` has no `instructions` column. `POST/PATCH /departments` accepts `description`, but
`departments` has no `description` column. An implementation following the published APIs will
either lose those values or need undocumented schema changes.

- **Fix:** add these columns to the ERD (and LLD attributes where appropriate), or remove them
  from the API contracts. Then make the ERD/LLD/API catalogue a single reviewed change set.

**F.7 — There is no backend implementation despite the API catalogue declaring a concrete stack.**
The repository has an empty `backend/` directory; `pyproject.toml` declares no dependencies; and
the frontend consists of standalone HTML prototypes. This is acceptable only if the repository is
explicitly documentation/prototype-only. It is not currently sufficient to support the declared
FastAPI + SQLAlchemy + PostgreSQL API surface.

- **Fix:** add a short root README status statement immediately. For implementation, establish a
  backend application, migrations, authentication/session persistence, object-storage adapter,
  and a minimal vertical slice (`register/login -> submit complaint -> upload optional media ->
  officer assignment -> work-order update`). This is the highest implementation risk for the next
  milestone.

### Resolution record — 20 July 2026

- **F.1:** confirmed resolved; no change required.
- **F.2:** confirmed as intentional; complaint media remains optional (`0..*`).
- **F.3/F.5:** Tender and Project remain explicitly `OUT-OF-CORE-FLOW`. Their documents now state
  that this is an intentional implementation deferral, not a claim that Milestone 1 never
  mentioned tendering.
- **F.4:** resolved by standardising the core actor/entity as `ExecutionProvider` and the role as
  `EXECUTION_PROVIDER`. It means one accountable in-house municipal unit in core flow; contracted
  providers are reserved for the deferred Tender/Project flow. "Execution Team" and "Contractor"
  are no longer canonical terms.
- **F.6:** resolved by adding `work_orders.instructions` and `departments.description` to the ERD,
  matching the published API and LLD contracts.
- **F.7:** resolved at documentation level by the root `README.md`, which defines scope,
  vocabulary, implementation order, contract-change rules, and the first end-to-end smoke test.
