# 2. User Management — APIs

See `00-README.md` for conventions.

Component purpose (§2): manage user accounts and profile information for all four roles. Citizen
self-registration is the only *self-service* account creation; `DEPARTMENT_OFFICER` accounts are
created by a `GOVERNMENT_ANALYST` via
[07-department-management-apis.md](07-department-management-apis.md) (Component Design §7 —
"manage department officers"), and `EXECUTION_PROVIDER`/`GOVERNMENT_ANALYST` accounts are provisioned
the same admin way (out of scope for citizen-facing APIs).

**Traces to (component-level):** LLD `User`, `Citizen`, `DepartmentOfficer`, `ExecutionProvider`,
`GovernmentAnalyst` · ERD `users`, `citizens`, `department_officers`, `execution_providers`,
`government_analysts`

---

## POST /users/register

Citizen self-registration.

**Auth:** none

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| fullName | string | yes | |
| email | string | yes | unique, → `users.email` |
| phoneNumber | string | yes | |
| password | string | yes | hashed server-side into `users.password_hash` |
| address | string | no | → `citizens.address` |
| ward | string | no | → `citizens.ward` |

Server sets `users.role = CITIZEN`, `users.status = ACTIVE`, and generates
`citizens.customer_ref` (`CUST-000123` format — see ERD note on `citizens.customer_ref`).

**Response — 201:**
```json
{ "data": { "userId": 1, "customerRef": "CUST-000123", "email": "string", "role": "CITIZEN" } }
```

**Errors:** `409` email already registered

**Traces to:** LLD `Citizen` · ERD `users`, `citizens`

---

## GET /users/{userId}

Fetch a user's profile.

**Auth:** the user themself, or `DEPARTMENT_OFFICER`/`GOVERNMENT_ANALYST` (staff can view any
profile; citizens can only view their own — `403` otherwise)

**Response — 200:** role-specific shape, e.g. for a citizen:
```json
{
  "data": {
    "userId": 1, "fullName": "string", "email": "string", "phoneNumber": "string",
    "role": "CITIZEN", "status": "ACTIVE", "createdAt": "ISO-8601",
    "address": "string", "ward": "string", "customerRef": "CUST-000123"
  }
}
```

**Traces to:** LLD `User`, subclass fields per role · ERD `users` joined to the matching subtype
table

---

## GET /users/me

Convenience alias for `GET /users/{userId}` on the caller's own account.

**Auth:** any authenticated role

**Traces to:** same as `GET /users/{userId}`

---

## PATCH /users/{userId}

Update mutable profile fields.

**Auth:** the user themself; `GOVERNMENT_ANALYST` may update any user's `status` field (suspend/
reactivate)

**Request body** (all optional, only supplied fields change):
| Field | Type | Notes |
|-------|------|-------|
| fullName | string | |
| phoneNumber | string | |
| address | string | citizens only |
| ward | string | citizens only |
| designation | string | department officers / analysts only |
| status | AccountStatus | `GOVERNMENT_ANALYST`-only field; `403` if a non-analyst includes it |

**Response — 200:** updated profile, same shape as `GET /users/{userId}`

**Errors:** `403` attempting to edit another user's profile (non-analyst) or set `status`
(non-analyst)

**Traces to:** LLD `User.updateProfile()` · ERD `users` + matching subtype table

---

## PATCH /users/{userId}/password

Change password while authenticated (distinct from the forgot/reset flow in
[01-authentication-authorization-apis.md](01-authentication-authorization-apis.md)).

**Auth:** the user themself

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| currentPassword | string | yes | |
| newPassword | string | yes | |

**Response — 204:** no body

**Errors:** `401` `currentPassword` incorrect

**Traces to:** LLD `User` · ERD `users`
