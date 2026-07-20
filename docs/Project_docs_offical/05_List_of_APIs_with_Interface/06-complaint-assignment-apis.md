# 6. Complaint Assignment — APIs

See `00-README.md` for conventions.

Component purpose (§6): route a reviewed complaint to the responsible department(s), set its
priority/severity, and support reassignment. A complaint can have multiple `Assignment` rows (one
`OWNER`, zero or more `CONTRIBUTOR`s — `AssignmentRole`, `00-enums.md`), resolving Story 2.2's
"assigned to one or more additional departments... without transferring ownership."

**Traces to (component-level):** LLD `Assignment` · ERD `assignments`

---

## POST /complaints/{complaintId}/assignments

Assign a complaint to a department. First call for a complaint must use `role = OWNER`; the
complaint's `status` moves `CONFIRMED → ASSIGNED` on the first assignment.

**Auth:** `DEPARTMENT_OFFICER`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| departmentId | int | yes | |
| role | AssignmentRole | yes | `OWNER` or `CONTRIBUTOR`; exactly one `OWNER` per complaint (enforced server-side) |
| priority | Priority | yes | |
| severity | Severity | yes | |
| completionDeadline | datetime | no | |

**Response — 201:**
```json
{
  "data": {
    "assignmentId": 701, "complaintId": 501, "departmentId": 4, "role": "OWNER",
    "priority": "HIGH", "severity": "MODERATE", "assignedBy": 7,
    "assignedDate": "ISO-8601", "completionDeadline": "ISO-8601"
  }
}
```

**Errors:** `409` a second `OWNER` assignment attempted for this complaint (unique-per-complaint
rule, ERD `assignments.role` note) · `409` `(complaintId, departmentId)` pair already assigned
(ERD's unique index)

**Traces to:** LLD `Assignment.assignDepartment()` · ERD `assignments` (unique index
`(complaint_id, department_id)`)

---

## GET /complaints/{complaintId}/assignments

List all department assignments (owner + contributors) for a complaint.

**Auth:** `DEPARTMENT_OFFICER`; `GOVERNMENT_ANALYST`; submitting `CITIZEN` (read-only, to see which
department owns their complaint)

**Response — 200:** `data`: array of the `POST` response shape

**Traces to:** LLD `Complaint "1" --> "0..*" Assignment` · ERD `assignments`

---

## PATCH /assignments/{assignmentId}

Update priority/severity/deadline, or reassign to a different department.

**Auth:** `DEPARTMENT_OFFICER`

**Request body** (all optional): `departmentId`, `priority`, `severity`, `completionDeadline`

**Response — 200:** updated assignment

**Traces to:** LLD `Assignment.reassign()`, `Assignment.setPriority()` · ERD `assignments`

---

## DELETE /assignments/{assignmentId}

Remove a `CONTRIBUTOR` assignment (a department no longer needs to be involved). The `OWNER`
assignment cannot be deleted this way — use `PATCH` to reassign ownership instead.

**Auth:** `DEPARTMENT_OFFICER`

**Response — 204:** no body

**Errors:** `409` attempting to delete the `OWNER` assignment

**Traces to:** LLD `Assignment` · ERD `assignments`
