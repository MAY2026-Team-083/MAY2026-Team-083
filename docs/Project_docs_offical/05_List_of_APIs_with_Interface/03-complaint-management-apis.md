# 3. Complaint Management — APIs

See `00-README.md` for conventions.

Component purpose (§3): own the citizen-submitted complaint record and its lifecycle. Creating a
complaint also creates its `ComplaintLocation` (1:1 composition) and, optionally, `Media` — see
[04-location-management-apis.md](04-location-management-apis.md) and
[05-media-management-apis.md](05-media-management-apis.md) for those sub-resources' own read/
update endpoints. Routing, priority, and severity are set by
[06-complaint-assignment-apis.md](06-complaint-assignment-apis.md), not here (Component Design §3
note: "Complaint Management owns the citizen-submitted record itself... not directly editable by
the officer or field team").

**Traces to (component-level):** LLD `Complaint`, `ComplaintCategory` · ERD `complaints`,
`complaint_categories`

---

## POST /complaints

Citizen creates a new complaint (Story 1.1–1.3). Location is required inline; media may be
attached afterward via [05-media-management-apis.md](05-media-management-apis.md).

**Auth:** `CITIZEN`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| title | string | yes | |
| description | string | yes | |
| categoryId | int | no | citizen's best guess; officer confirms during assignment. NULL until classified — see `complaints.category_id` note |
| location | object | yes | see [04-location-management-apis.md](04-location-management-apis.md) request body |

Server sets `status = SUBMITTED`, generates `docket_number`, sets `citizen_id` from the token.

**Response — 201:**
```json
{
  "data": {
    "complaintId": 501, "docketNumber": "CS-2026-000501", "title": "string",
    "description": "string", "status": "SUBMITTED", "categoryId": null,
    "submissionDate": "ISO-8601"
  }
}
```

**Traces to:** LLD `Complaint.createComplaint()` · ERD `complaints`, `complaint_locations`
(cascade-created)

---

## GET /complaints/{complaintId}

Fetch a single complaint.

**Auth:** the submitting `CITIZEN`; any `DEPARTMENT_OFFICER`; `EXECUTION_PROVIDER` only if they hold an
active `WorkOrder` against it (read-only, per Component Design §3)

**Response — 200:**
```json
{
  "data": {
    "complaintId": 501, "docketNumber": "CS-2026-000501", "title": "string",
    "description": "string", "status": "ASSIGNED", "categoryId": 4,
    "citizenId": 12, "parentTicketNumber": null,
    "submissionDate": "ISO-8601", "resolutionDate": null
  }
}
```

**Errors:** `403` citizen requesting another citizen's complaint, or execution provider with no
assignment on it

**Traces to:** LLD `Complaint` · ERD `complaints`

---

## GET /complaints

List/search complaints.

**Auth:** `CITIZEN` (own complaints only, `citizenId` forced to self) · `DEPARTMENT_OFFICER` (all,
typically filtered to own department) · `GOVERNMENT_ANALYST` (all)

**Query params:** `status` (ComplaintStatus) · `categoryId` · `ward` · `citizenId`
(officer/analyst only) · `departmentId` · `dateFrom`/`dateTo` · `page` · `pageSize`

**Response — 200:** `data`: array of the `GET /complaints/{complaintId}` shape (summary fields
only); `meta`: pagination

**Traces to:** LLD `Complaint`, `Citizen.trackComplaint()` · ERD `complaints`

---

## PATCH /complaints/{complaintId}

Citizen edits their own complaint — **only while `status = SUBMITTED`** (pre-assignment; Component
Design §3 "Edit complaint (citizen, prior to assignment only)").

**Auth:** the submitting `CITIZEN`

**Request body** (all optional): `title`, `description`, `categoryId`

**Response — 200:** updated complaint

**Errors:** `409` `status != SUBMITTED` (already routed — edits must go through the officer instead)

**Traces to:** LLD `Complaint.updateComplaint()` · ERD `complaints`

---

## GET /complaints/{complaintId}/history

Full status-transition audit trail (Component Design §3 "maintain complaint history").

**Auth:** submitting `CITIZEN`; `DEPARTMENT_OFFICER`; `GOVERNMENT_ANALYST`

**Response — 200:**
```json
{
  "data": [
    { "historyId": 1, "oldStatus": null, "newStatus": "SUBMITTED", "remarks": null, "updatedBy": 12, "updatedAt": "ISO-8601" },
    { "historyId": 2, "oldStatus": "SUBMITTED", "newStatus": "ACKNOWLEDGED", "remarks": "string", "updatedBy": 7, "updatedAt": "ISO-8601" }
  ]
}
```

**Traces to:** LLD `ComplaintStatusHistory`, `Complaint "1" --> "0..*" ComplaintStatusHistory` ·
ERD `complaint_status_history`

---

## POST /complaints/{complaintId}/reopen

Citizen or officer reopens a `CLOSED` complaint because the issue recurred (`ComplaintStatus`
transition `CLOSED → REOPENED → ASSIGNED`, `00-enums.md`). Creates a **new** complaint linked to
the old one via `parentTicketNumber`, rather than mutating the closed record.

**Auth:** submitting `CITIZEN` or `DEPARTMENT_OFFICER`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| remarks | string | no | why it's being reopened |

**Response — 201:** new complaint, `status = ASSIGNED`, `parentTicketNumber` = original
`docketNumber`

**Errors:** `409` original complaint `status != CLOSED`

**Traces to:** LLD `ComplaintStatus` (`00-enums.md`) · ERD `complaints.parent_ticket_number`,
`complaint_status_history`
