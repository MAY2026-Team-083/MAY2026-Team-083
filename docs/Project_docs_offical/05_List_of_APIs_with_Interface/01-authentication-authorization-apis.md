# 1. Authentication & Authorization — APIs

See `00-README.md` for conventions (base URL, envelopes, error codes, pagination).

Component purpose (`02_Component_Design/Design_of_Components.md` §1): authenticate users and
authorize access based on role. Owns login/logout/credential-verification/password-reset/session
lifecycle only — account creation and profile fields belong to
[02-user-management-apis.md](02-user-management-apis.md).

**Traces to (component-level):** LLD `User`, `UserSession` · ERD `users`, `user_sessions`

---

## POST /auth/login

Authenticate with email + password and receive a session token.

**Auth:** none

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| email | string | yes | matches `users.email` |
| password | string | yes | verified against `users.password_hash` |

**Response — 200:**
```json
{
  "data": {
    "accessToken": "string (JWT)",
    "refreshToken": "string",
    "expiresAt": "ISO-8601 datetime",
    "user": { "userId": 1, "fullName": "string", "role": "CITIZEN", "status": "ACTIVE" }
  }
}
```

**Errors:** `401` invalid credentials · `403` `status != ACTIVE` (`SUSPENDED`/`DEACTIVATED`
account, `AccountStatus` in `00-enums.md`)

**Traces to:** LLD `User.login()`, `UserSession` · ERD `users`, `user_sessions`

---

## POST /auth/logout

Invalidate the caller's current session.

**Auth:** any authenticated role

**Request body:** none (session identified by the bearer token)

**Response — 204:** no body

**Traces to:** LLD `User.logout()`, `UserSession.invalidate()` · ERD `user_sessions`

---

## POST /auth/token/refresh

Exchange a refresh token for a new access token without re-entering credentials.

**Auth:** none (refresh token in body substitutes for the access token)

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| refreshToken | string | yes | issued by `POST /auth/login` |

**Response — 200:** same shape as `POST /auth/login`'s `data` (new `accessToken`/`expiresAt`)

**Errors:** `401` refresh token expired/revoked

**Traces to:** LLD `UserSession.validate()` · ERD `user_sessions`

---

## GET /auth/me

Verify the current token and return the caller's identity/role — used by the frontend to check
session validity and by other services for "who am I."

**Auth:** any authenticated role

**Response — 200:**
```json
{ "data": { "userId": 1, "fullName": "string", "role": "CITIZEN", "status": "ACTIVE" } }
```

**Errors:** `401` token invalid/expired

**Traces to:** LLD `UserSession.validate()` · ERD `users`, `user_sessions`

---

## POST /auth/password/forgot

Request a password-reset email (Story: citizen/officer password reset).

**Auth:** none

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| email | string | yes | if no matching account, still returns `202` (no user-enumeration) |

**Response — 202:** no body (reset email dispatched via Notification & Communication component)

**Traces to:** LLD `User` · ERD `users`; triggers [10-notification-communication-apis.md](10-notification-communication-apis.md)

---

## POST /auth/password/reset

Complete a password reset using the token from the reset email.

**Auth:** none (reset token in body)

**Request body:**
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| resetToken | string | yes | single-use, short-lived |
| newPassword | string | yes | min. complexity enforced server-side |

**Response — 204:** no body; all existing sessions for the user are invalidated

**Errors:** `400` token expired/invalid/already used

**Traces to:** LLD `User` · ERD `users`, `user_sessions` (bulk invalidate)
