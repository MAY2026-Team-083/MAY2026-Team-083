# 12. Escalation & Policy Management — APIs

See `00-README.md` for conventions.

Component purpose (§12): configurable SLA thresholds, overdue/chronic-issue detection, and
long-term infrastructure planning via tendering. `SLAPolicy` is in core flow (backs Stories 5.2,
5.5, 5.6). `Tender`/`Project` are **`OUT-OF-CORE-FLOW`**: although Milestone 1 introduces the
tendering idea, this project intentionally defers procurement and project execution from the
core complaint workflow. Their endpoints below are retained as non-implementation reference only.

Work Order Management is **not** a dependency of this component; the relationship is
one-directional (this component → Work Order Management, via `Tender → Project → WorkOrder`) —
see the Component Design §12 note on the corrected circular-dependency fix.

**Traces to (component-level):** LLD `SLAPolicy`, `Tender`, `Project` · ERD `sla_policies`,
`tenders`, `projects`

---

## POST /sla-policies

Configure an SLA/recurrence threshold for a complaint category (Story 4.4, 5.2, 5.5).

**Auth:** `GOVERNMENT_ANALYST`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| categoryId | int | yes | |
| thresholdDays | int | yes | overdue if unresolved beyond this (Story 5.2) |
| recurrenceCount | int | no | default `3` (Story 5.5 default) |
| recurrenceWindowDays | int | no | default `180` (Story 5.5 default, 6 months) |

**Response — 201:**
```json
{
  "data": {
    "policyId": 8, "categoryId": 4, "thresholdDays": 15, "recurrenceCount": 3,
    "recurrenceWindowDays": 180, "createdBy": 3, "createdAt": "ISO-8601"
  }
}
```

**Traces to:** LLD `GovernmentAnalyst "1" --> "0..*" SLAPolicy : configures` · ERD `sla_policies`

---

## GET /sla-policies

**Auth:** `GOVERNMENT_ANALYST`; `DEPARTMENT_OFFICER` (read-only, to understand deadlines affecting
their department)

**Query params:** `categoryId`, `page`, `pageSize`

**Response — 200:** `data`: array of policies; `meta`: pagination

**Traces to:** LLD `SLAPolicy` · ERD `sla_policies`

---

## GET /sla-policies/{policyId}

**Auth:** `GOVERNMENT_ANALYST`; `DEPARTMENT_OFFICER` (read-only)

**Response — 200:** same shape as create response

**Traces to:** LLD `SLAPolicy` · ERD `sla_policies`

---

## PATCH /sla-policies/{policyId}

**Auth:** `GOVERNMENT_ANALYST`

**Request body** (all optional): `thresholdDays`, `recurrenceCount`, `recurrenceWindowDays`

**Response — 200:** updated policy

**Traces to:** LLD `SLAPolicy` · ERD `sla_policies`

---

## GET /sla-policies/{policyId}/overdue-complaints

Evaluate `SLAPolicy.checkOverdue()` against live complaint data (Story 5.2, Long-Standing Issue
Alert). Computed on read against `sla_policies` — not a stored FK relationship (ERD `sla_policies`
table note).

**Auth:** `GOVERNMENT_ANALYST`; `DEPARTMENT_OFFICER` (own department)

**Response — 200:**
```json
{ "data": [ { "complaintId": 501, "docketNumber": "CS-2026-000501", "daysOpen": 22, "thresholdDays": 15 } ] }
```

**Traces to:** LLD `SLAPolicy.checkOverdue()`, `SLAPolicy --> Complaint : flags overdue / chronic`
· ERD `sla_policies`, `complaints`

---

## GET /sla-policies/{policyId}/chronic-complaints

Evaluate `SLAPolicy.checkRecurrence()` (Story 5.5, Chronic Issue Detection; Story 5.6, Recurring
Complaint Threshold Alert) — complaints in this category with ≥ `recurrenceCount` occurrences
within `recurrenceWindowDays` (tracked via `complaints.parent_ticket_number` chains from
`POST /complaints/{id}/reopen`).

**Auth:** `GOVERNMENT_ANALYST`; `DEPARTMENT_OFFICER` (own department)

**Response — 200:**
```json
{ "data": [ { "rootDocketNumber": "CS-2026-000410", "occurrenceCount": 4, "windowDays": 180 } ] }
```

**Traces to:** LLD `SLAPolicy.checkRecurrence()`, triggers `SLAPolicy --> Notification`
(`event_type = ESCALATION_GENERATED`) · ERD `sla_policies`, `complaints.parent_ticket_number`

---

## POST /tenders `(OUT-OF-CORE-FLOW)`

Draft a tender for external contractor-executed work.

**Auth:** `GOVERNMENT_ANALYST`

**Request body:** `title` (string), `workloadEstimate` (string)

**Response — 201:** `{ "data": { "tenderId": 30, "title": "string", "status": "DRAFT" } }`

**Traces to:** LLD `GovernmentAnalyst.createTender()`, `Tender` · ERD `tenders`

---

## GET /tenders `(OUT-OF-CORE-FLOW)`

**Auth:** `GOVERNMENT_ANALYST`

**Response — 200:** `data`: array of tenders

**Traces to:** LLD `Tender` · ERD `tenders`

---

## GET /tenders/{tenderId} `(OUT-OF-CORE-FLOW)`

**Auth:** `GOVERNMENT_ANALYST`

**Response — 200:** full tender record

**Traces to:** LLD `Tender` · ERD `tenders`

---

## POST /tenders/{tenderId}/publish `(OUT-OF-CORE-FLOW)`

`TenderStatus: DRAFT → PUBLISHED` (`Tender.publish()`).

**Auth:** `GOVERNMENT_ANALYST`

**Response — 200:** updated tender

**Errors:** `409` `status != DRAFT`

**Traces to:** LLD `Tender.publish()` · ERD `tenders.status`

---

## POST /tenders/{tenderId}/award `(OUT-OF-CORE-FLOW)`

`TenderStatus: PUBLISHED → AWARDED` (`Tender.award()`); creates the resulting `Project`(s)
(`Tender "1" --> "1..*" Project : creates`).

**Auth:** `GOVERNMENT_ANALYST`

**Request body:**
| Field | Type | Required |
|-------|------|----------|
| executionProviderId | int | yes |
| departmentId | int | yes |
| projectName | string | yes |

**Response — 200:** `{ "data": { "tenderId": 30, "status": "AWARDED", "projectId": 12 } }`

**Errors:** `409` `status != PUBLISHED`

**Traces to:** LLD `Tender.award()`, `Tender "1" --> "1..*" Project` · ERD `tenders.status`,
`projects`

---

## GET /projects `(OUT-OF-CORE-FLOW)`

**Auth:** `GOVERNMENT_ANALYST`; `DEPARTMENT_OFFICER` (supervising department only, §12 →
`GovernmentAnalyst.monitorProjects()` and `Project --> Department : supervised by`)

**Response — 200:** `data`: array of projects

**Traces to:** LLD `Project` · ERD `projects`

---

## GET /projects/{projectId} `(OUT-OF-CORE-FLOW)`

**Auth:** same as `GET /projects`

**Response — 200:** full project record, `status` (`ProjectStatus`), `progressPercentage`

**Traces to:** LLD `Project` · ERD `projects`

---

## PATCH /projects/{projectId}/progress `(OUT-OF-CORE-FLOW)`

Update execution progress (`Project.updateProgress()`, `Project.completeProject()`).

**Auth:** assigned `EXECUTION_PROVIDER`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| progressPercentage | int | yes | `100` also sets `status = COMPLETED` |

**Response — 200:** updated project

**Traces to:** LLD `Project.updateProgress()`, `Project.completeProject()` · ERD
`projects.status`, `projects.progress_percentage`
