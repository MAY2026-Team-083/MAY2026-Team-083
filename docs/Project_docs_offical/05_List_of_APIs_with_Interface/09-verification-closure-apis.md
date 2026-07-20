# 9. Verification & Closure — APIs

See `00-README.md` for conventions.

Component purpose (§9): verify completed field work before closing the parent complaint. Shares
`WorkOrder` with [08-work-order-management-apis.md](08-work-order-management-apis.md) (that
component owns dispatch/progress; this one owns `completeWork()` and everything downstream —
`06-component-to-class-mapping.md`'s note). Also owns the ERD's `resolution_verification` table,
which extends the LLD's `WorkOrder`/`Complaint`/`ComplaintStatusHistory` model with an explicit
before/after-evidence + human-decision record (the AI columns on it are `OUT-OF-CORE-FLOW`, see
`04_ERD/civicsaath_erd.dbml` header).

**Traces to (component-level):** LLD `WorkOrder`, `Complaint`, `ComplaintStatusHistory` · ERD
`work_orders`, `complaints`, `complaint_status_history`, `resolution_verification`, `evidence`

---

## POST /work-orders/{workOrderId}/completion-proof

Execution Provider uploads before/after evidence and marks the work order `COMPLETED`. Moves the
parent complaint's status `IN_PROGRESS → RESOLVED`.

**Auth:** assigned `EXECUTION_PROVIDER`

**Request body:** `multipart/form-data`
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| afterFile | binary | yes | `evidence_type = IMAGE`/`VIDEO`, `evidence_role = AFTER_RESOLUTION` |
| remarks | string | no | |

**Response — 201:**
```json
{
  "data": {
    "verificationId": 301, "workOrderId": 801, "complaintId": 501,
    "beforeEvidenceId": 902, "afterEvidenceId": 950,
    "finalDecision": "PENDING", "createdAt": "ISO-8601"
  }
}
```
(`work_orders.work_status` → `COMPLETED`, `complaints.status` → `RESOLVED`)

**Traces to:** LLD `WorkOrder.completeWork()`, `ExecutionProvider.uploadCompletionProof()` · ERD
`work_orders`, `resolution_verification`, `evidence` (`evidence_role = AFTER_RESOLUTION`)

---

## GET /work-orders/{workOrderId}/verification

Fetch the verification record (review queue item for the officer).

**Auth:** `DEPARTMENT_OFFICER`; assigned `EXECUTION_PROVIDER` (read-only outcome visibility, §9 note)

**Response — 200:** same shape as the `POST completion-proof` response, plus `decidedBy`,
`decidedAt`

**Traces to:** LLD `WorkOrder`, `Complaint` · ERD `resolution_verification`

---

## POST /work-orders/{workOrderId}/verify

Officer approves the completion proof. Moves complaint `RESOLVED → VERIFIED`.

**Auth:** `DEPARTMENT_OFFICER`

**Request body:** `remarks` (string, optional)

**Response — 200:** verification record with `finalDecision = APPROVED`, `decidedBy`, `decidedAt`
set; triggers `event_type = COMPLAINT_VERIFIED` notification to the citizen and execution provider

**Errors:** `409` parent work order `work_status != COMPLETED`

**Traces to:** LLD `DepartmentOfficer.verifyComplaint()`, `WorkOrder --> Notification` · ERD
`resolution_verification.final_decision`, `complaint_status_history`

---

## POST /work-orders/{workOrderId}/return

Officer rejects the completion proof and sends it back for correction (Story 3.6). Moves
`work_status: COMPLETED → RETURNED → IN_PROGRESS` and complaint `RESOLVED → IN_PROGRESS`.

**Auth:** `DEPARTMENT_OFFICER`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| remarks | string | yes | reason for return — shown to the execution provider |

**Response — 200:** verification record with `finalDecision = REWORK_REQUIRED`; work order
`workStatus = RETURNED`; triggers a notification to the execution provider

**Errors:** `409` parent work order `work_status != COMPLETED`

**Traces to:** LLD `WorkStatus.RETURNED` (`00-enums.md`) · ERD `work_orders.work_status`,
`resolution_verification.final_decision`

---

## POST /complaints/{complaintId}/close

Final closure after verification (Component Design §9 "Close complaint"). Moves complaint
`VERIFIED → CLOSED`, sets `resolution_date`.

**Auth:** `DEPARTMENT_OFFICER`

**Response — 200:** `{ "data": { "complaintId": 501, "status": "CLOSED", "resolutionDate": "ISO-8601" } }`
; triggers `event_type = COMPLAINT_CLOSED` notification

**Errors:** `409` complaint `status != VERIFIED`

**Traces to:** LLD `DepartmentOfficer.closeComplaint()`, `Complaint.closeComplaint()` · ERD
`complaints.status`, `complaints.resolution_date`, `complaint_status_history`
