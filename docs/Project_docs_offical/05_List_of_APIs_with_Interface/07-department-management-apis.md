# 7. Department Management — APIs

See `00-README.md` for conventions.

Component purpose (§7): maintain municipal departments and their officer rosters. Officer-account
creation lives here (not in User Management) because it's an admin action gated to
`GOVERNMENT_ANALYST`, distinct from citizen self-registration (Component Design §7 "manages
officer accounts," §2 note: "manage department officers scoped to Government Analyst").

**Traces to (component-level):** LLD `Department`, `DepartmentOfficer` · ERD `departments`,
`department_officers`

---

## POST /departments

Create a department.

**Auth:** `GOVERNMENT_ANALYST`

**Request body:**
| Field | Type | Required |
|-------|------|----------|
| departmentName | string | yes |
| description | string | no |
| email | string | no |
| contactNumber | string | no |

**Response — 201:**
```json
{ "data": { "departmentId": 4, "departmentName": "string", "email": "string", "contactNumber": "string" } }
```

**Traces to:** LLD `Department` · ERD `departments`

---

## GET /departments

List all departments.

**Auth:** any authenticated role (needed for the assignment/complaint-routing UI)

**Query params:** `page`, `pageSize`

**Response — 200:** `data`: array of department summaries; `meta`: pagination

**Traces to:** LLD `Department` · ERD `departments`

---

## GET /departments/{departmentId}

**Auth:** any authenticated role

**Response — 200:** full department record

**Traces to:** LLD `Department` · ERD `departments`

---

## PATCH /departments/{departmentId}

**Auth:** `GOVERNMENT_ANALYST`

**Request body** (all optional): `departmentName`, `description`, `email`, `contactNumber`

**Response — 200:** updated department

**Traces to:** LLD `Department` · ERD `departments`

---

## POST /departments/{departmentId}/officers

Create a `DEPARTMENT_OFFICER` account under this department.

**Auth:** `GOVERNMENT_ANALYST`

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| fullName | string | yes | |
| email | string | yes | unique → `users.email` |
| phoneNumber | string | yes | |
| employeeId | string | yes | unique |
| designation | string | no | |
| temporaryPassword | string | yes | officer must change on first login |

Server sets `users.role = DEPARTMENT_OFFICER`, `users.status = ACTIVE`.

**Response — 201:**
```json
{ "data": { "userId": 22, "employeeId": "string", "departmentId": 4, "email": "string" } }
```

**Traces to:** LLD `Department.addOfficer()` · ERD `users`, `department_officers`

---

## GET /departments/{departmentId}/officers

List officers in a department.

**Auth:** `GOVERNMENT_ANALYST` (any department); `DEPARTMENT_OFFICER` (own department only,
read-only roster view per §7)

**Response — 200:** `data`: array of `{ userId, fullName, employeeId, designation }`

**Errors:** `403` officer requesting another department's roster

**Traces to:** LLD `Department "1" --> "0..*" DepartmentOfficer` · ERD `department_officers`

---

## DELETE /departments/{departmentId}/officers/{userId}

Remove (deactivate) an officer account.

**Auth:** `GOVERNMENT_ANALYST`

**Response — 204:** sets `users.status = DEACTIVATED` (soft delete — history/audit rows referencing
this officer are preserved)

**Traces to:** LLD `Department`, `User.status` · ERD `users`, `department_officers`
