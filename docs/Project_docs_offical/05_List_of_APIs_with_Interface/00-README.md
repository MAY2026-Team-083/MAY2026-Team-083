# CivicSaathi — API Catalogue

This folder lists every REST API exposed by CivicSaathi's backend, one file per component from
`02_Component_Design/Design_of_Components.md`. Every endpoint is traced back to the LLD class(es)
that own its data (`03_Class_Diagram/04_LLD_and_Class_Diagram/CivicSaathi_class_diagram.md`) and the
ERD table(s) it reads/writes (`04_ERD/civicsaath_erd.dbml`), so a change in any one document can be
checked against the others.

```
User Stories → Components → Classes → Database Tables → APIs → Frontend Screens
```

This is the layer between "Database Tables" and "Frontend Screens" in
`06-component-to-class-mapping.md`'s traceability chain.

## Files

| File | Component |
|------|-----------|
| [01-authentication-authorization-apis.md](01-authentication-authorization-apis.md) | Authentication & Authorization |
| [02-user-management-apis.md](02-user-management-apis.md) | User Management |
| [03-complaint-management-apis.md](03-complaint-management-apis.md) | Complaint Management |
| [04-location-management-apis.md](04-location-management-apis.md) | Location Management |
| [05-media-management-apis.md](05-media-management-apis.md) | Media Management |
| [06-complaint-assignment-apis.md](06-complaint-assignment-apis.md) | Complaint Assignment |
| [07-department-management-apis.md](07-department-management-apis.md) | Department Management |
| [08-work-order-management-apis.md](08-work-order-management-apis.md) | Work Order Management |
| [09-verification-closure-apis.md](09-verification-closure-apis.md) | Verification & Closure |
| [10-notification-communication-apis.md](10-notification-communication-apis.md) | Notification & Communication |
| [11-reporting-analytics-apis.md](11-reporting-analytics-apis.md) | Reporting & Analytics |
| [12-escalation-policy-management-apis.md](12-escalation-policy-management-apis.md) | Escalation & Policy Management |

## Conventions used in every file

**Base URL / versioning:** `https://api.civicsaathi.gov.in/api/v1` — all paths below are relative
to this. Backend stack per `03_HLD_Civic_Saathi.md`: FastAPI + SQLAlchemy + PostgreSQL.

**Auth:** `Authorization: Bearer <JWT>` on every endpoint except `POST /auth/login`,
`POST /auth/password/forgot`, `POST /auth/password/reset`, and citizen self-registration. The
token's `role` claim (`CITIZEN | DEPARTMENT_OFFICER | EXECUTION_PROVIDER | GOVERNMENT_ANALYST` —
`UserRole` in `00-enums.md`) is what each endpoint's **Auth** line checks. This is what the
Authentication & Authorization component's "Role-based authorization" responsibility implements at
the API layer.

**IDs:** path parameters named `{xxxId}` are the numeric primary key of the corresponding table
(e.g. `{complaintId}` = `complaints.complaint_id`), unless noted otherwise (e.g. `docket_number` is
a separate human-readable identifier citizens use to track a complaint).

**Standard success envelope:**
```json
{ "data": { ... }, "meta": { ... } }
```
`meta` appears only on list endpoints (pagination). Single-resource endpoints return the resource
directly under `data`.

**Standard error envelope** (all 4xx/5xx responses):
```json
{ "error": { "code": "STRING_CODE", "message": "human-readable", "details": { } } }
```

**Common status codes** used throughout (not repeated per-endpoint unless the meaning is
non-obvious for that specific call):
| Code | Meaning |
|------|---------|
| 200 | Success (read, update) |
| 201 | Resource created |
| 204 | Success, no body (delete, mark-read) |
| 400 | Validation error (malformed body/query) |
| 401 | Missing/invalid/expired token |
| 403 | Authenticated but role/ownership check failed |
| 404 | Resource does not exist (or citizen requesting another citizen's complaint) |
| 409 | State-transition conflict (e.g. verifying a WorkOrder that isn't `COMPLETED`) |
| 422 | Enum value or FK reference invalid (e.g. unknown `categoryId`) |

**Pagination** (all list endpoints): query params `page` (default `1`), `pageSize` (default `20`,
max `100`); response `meta`: `{ "page": 1, "pageSize": 20, "totalItems": 137, "totalPages": 7 }`.

**Enums:** every enum field referenced below (`ComplaintStatus`, `WorkStatus`, `Priority`,
`Severity`, `AssignmentRole`, etc.) takes only the values defined in
`04_LLD_and_Class_Diagram/CivicSaathi_class_diagram.md`'s `00-enums.md` section — not repeated
verbatim in every file. Where the ERD extended a UML enum with implementation-only detail
(`complaint_status`'s 3 pre-assignment states, `notification_channel` split from
`notification_event`), the API uses the ERD's richer version, since it is the authoritative,
closer-to-implementation source (see `00-enums.md`'s `ComplaintStatus`/`NotificationChannel` notes).

**Traceability line:** every endpoint ends with a line like:
`**Traces to:** LLD `Complaint`, `ComplaintCategory` · ERD `complaints`, `complaint_categories``
— the classes/tables it reads or writes, so this document can be checked against the LLD/ERD if
either changes.

**Out-of-core-flow endpoints:** a handful of endpoints (AI-assisted category suggestion, tender/
project management) cover ERD tables and LLD classes marked `OUT-OF-CORE-FLOW`. They are retained
as reference but are intentionally deferred from the core complaint implementation, even where a
Milestone 1 story introduces the broader business idea. These are marked **`(OUT-OF-CORE-FLOW)`**
in their heading and must not be included in the first implementation slice.
