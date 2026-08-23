# CivicSaathi — Backend

FastAPI + SQLAlchemy (async) + Supabase PostgreSQL.

**This is scaffolding.** Every file is empty except a handful that carry the
existing Supabase setup:

| File | What's in it |
|------|--------------|
| `app/db/session.py` | Supabase engine, `AsyncSessionLocal`, `get_db()` |
| `app/core/config.py` | `Settings` (pydantic-settings), loaded from `.env` |
| `app/db/models/complaint.py` | the `Complaint` model |
| `app/main.py` | the FastAPI app + `GET /complaints` |
| `app/db/base.py` | the `Base` declarative class the model needs |

Everything else is an empty file waiting to be filled in.

## Run

```bash
cp .env.example .env   # first time only — fill in real values
uv sync
uv run alembic upgrade head    # run schema migrations
uv run python scripts/seed.py  # seed categories, departments & SLA policies
uv run uvicorn app.main:app --reload
```

Swagger UI: <http://127.0.0.1:8000/docs>

## Testing & Integration Test Setup (PostgreSQL)

Integration tests require PostgreSQL (SQLite is **not** used). The local test environment is powered by Docker Compose.

### 1. Start the Test Database
```bash
docker compose -f docker-compose.test.yml up -d
```
- **Port**: `55432`
- **Database**: `civicsaathi_test`
- **Credentials**: `civicsaathi` / `civicsaathi`
- **Image**: `postgres:16-alpine`

### 2. Run Backend Integration Tests
```bash
uv run pytest
```

### 3. Stop / Reset Test Database
```bash
docker compose -f docker-compose.test.yml down
```

## Structure

```
backend/
├── app/
│   ├── main.py                 FastAPI app — routers get mounted here
│   ├── core/                   cross-cutting concerns
│   │   ├── config.py           ✅ Settings (database_url, login_mode, secret_supabase_pwd) from .env
│   │   ├── security.py         password hashing + JWT
│   │   ├── exceptions.py       error types → the { "error": {...} } envelope
│   │   ├── schemas.py          base pydantic model + { "data": ..., "meta": ... }
│   │   ├── pagination.py       shared ?page & ?pageSize
│   │   ├── logging.py
│   │   └── utils.py
│   ├── db/
│   │   ├── session.py          ✅ Supabase engine + get_db
│   │   ├── base.py             ✅ DeclarativeBase
│   │   ├── enums.py            Python mirrors of the 20 PostgreSQL enum types
│   │   └── models/             one module per ERD domain
│   │       ├── complaint.py    ✅ Complaint (+ categories, locations, history)
│   │       ├── user.py         users, citizens, officers, providers, analysts, sessions
│   │       ├── department.py
│   │       ├── evidence.py
│   │       ├── assignment.py
│   │       ├── work_order.py   work_orders, work_order_batches
│   │       ├── verification.py resolution_verification
│   │       ├── notification.py
│   │       ├── report.py       reports, report_schedules
│   │       ├── policy.py       sla_policies
│   │       └── tender.py       tenders, projects (OUT-OF-CORE-FLOW)
│   ├── schemas/                pydantic request/response models, one per component
│   ├── repositories/           data access — queries live here, no business rules
│   ├── services/               business rules and transactions
│   │   ├── state_machine.py    complaint + work-order transition tables
│   │   ├── docket.py           docket-number generation
│   │   └── storage/            object storage (Supabase Storage / local)
│   └── api/
│       ├── deps.py             get_current_user, role guards, service wiring
│       └── v1/                 one router module per API-catalogue file
└── tests/
```

### Where each router comes from

`app/api/v1/` maps 1:1 onto
[`docs/Project_docs_offical/05_List_of_APIs_with_Interface/`](../docs/Project_docs_offical/05_List_of_APIs_with_Interface/):

| Router | Spec file |
|--------|-----------|
| `auth.py` | `01-authentication-authorization-apis.md` |
| `users.py` | `02-user-management-apis.md` |
| `complaints.py`, `categories.py` | `03-complaint-management-apis.md` |
| `locations.py` | `04-location-management-apis.md` |
| `media.py` | `05-media-management-apis.md` |
| `assignments.py` | `06-complaint-assignment-apis.md` |
| `departments.py` | `07-department-management-apis.md` |
| `work_orders.py`, `work_order_batches.py` | `08-work-order-management-apis.md` |
| `work_orders.py` (verify/return) | `09-verification-closure-apis.md` |
| `notifications.py` | `10-notification-communication-apis.md` |
| `reports.py` | `11-reporting-analytics-apis.md` |
| `escalations.py`, `tenders.py` | `12-escalation-policy-management-apis.md` |
| `ai.py` | *(no spec file — new Gemini AI feature, not part of the original 12-file catalogue)* |

### Intended layer rule

`api → services → repositories → models` — routers parse input and check roles,
services own transactions and business rules, repositories own queries.

## AI endpoints (`app/api/v1/ai.py`)

Gemini-backed, standalone (not wired into any existing complaint/verification
flow), both requiring an authenticated user (no extra role restriction):

| Endpoint | Purpose |
|---|---|
| `POST /api/v1/ai/classify-department` | JSON `{ complaintMessage }` → best-matching department from the live `departments` table + confidence + reasoning |
| `POST /api/v1/ai/verify-resolution` | multipart `complaint_message`, `clearance_message` (optional), `image_complaint`, `image_resolution` → resolution-confidence score + per-field (before photo / after photo / clearance message) observations |

Requires `GEMINI_API_KEY` in `backend/.env` (see `app/core/config.py` —
`gemini_classification_model`/`gemini_verification_model` default to the
`-latest` model aliases; pinned `gemini-2.5-*` versions 404 as "no longer
available to new users" for newer API keys despite still appearing in
`models.list`). Manual testing guide with curl examples and specific
scenarios worth trying:
[`misc/api/GEMINI_AI_ENDPOINTS_MANUAL_TESTING.md`](../misc/api/GEMINI_AI_ENDPOINTS_MANUAL_TESTING.md).

## Reverse Geocoding Integration (`app/services/geocoding.py`)

Google Maps-backed reverse geocoding for `POST /api/v1/locations/reverse-geocode`.

Configured via `backend/.env`:

```env
GEOCODING_PROVIDER=google
GEOCODING_API_KEY=your_google_maps_api_key_here
GEOCODING_API_URL=https://maps.googleapis.com/maps/api/geocode/json
GEOCODING_TIMEOUT_SECONDS=5.0
```

- When `GEOCODING_API_KEY` is present or `GEOCODING_PROVIDER=google`, requests are sent to the Google Maps Geocoding API and parsed into `{address, ward, district}`.
- If credentials are omitted or network/rate-limiting errors occur, the service gracefully falls back to `NullGeocoder` without crashing or throwing internal 500 errors.

## Report Exports & Asynchronous Jobs (`app/services/report_service.py`)

Supports CSV, PDF, and XLSX export formats for administrative reporting, alongside asynchronous background job generation.

### Synchronous Export
- `GET /api/v1/reports/{id}/export?format=CSV|PDF|XLSX`: Returns generated report file attachment directly (`text/csv`, `application/pdf`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`).

### Asynchronous Job Workflow
1. **Create Job**: `POST /api/v1/reports/{id}/jobs` with `{ "exportFormat": "PDF" }` → Returns `202 Accepted` with `{ jobId, status: "PENDING", exportFormat: "PDF" }`.
2. **Query Status**: `GET /api/v1/reports/jobs/{jobId}` → Returns status (`PENDING` → `PROCESSING` → `COMPLETED` / `FAILED`) and `downloadUrl` when ready.
3. **Secure Download**: `GET /api/v1/reports/jobs/{jobId}/download` → Returns generated report file attachment. Enforces role authorization and requester ownership checks.

## Notification Delivery Gateways (`app/services/notification_gateway.py`)

Extends notification events (`IN_APP`, `EMAIL`, `SMS`) with modular provider gateways, bounded retries, and persistent delivery tracking (`PENDING`, `SENT`, `FAILED`).

### Configuration (`backend/.env`)

```env
# Email Gateway (SMTP)
EMAIL_PROVIDER=smtp
EMAIL_HOST=smtp.mailgun.org
EMAIL_PORT=587
EMAIL_USERNAME=postmaster@mg.civicsaathi.gov.in
EMAIL_PASSWORD=your_smtp_password
EMAIL_FROM=noreply@civicsaathi.gov.in
EMAIL_USE_TLS=true
EMAIL_TIMEOUT_SECONDS=5.0

# SMS Gateway (Twilio)
SMS_PROVIDER=twilio
SMS_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SMS_AUTH_TOKEN=your_twilio_auth_token
SMS_FROM=+15550001111
SMS_TIMEOUT_SECONDS=5.0
```

- **Unconfigured Behavior**: When provider settings are set to `"null"` or omitted, notifications default to `NullNotificationGateway()` without throwing errors or breaking primary civic workflows (complaint creation, work order dispatch, assignment).
- **Delivery Flow & Concurrency**: `IN_APP` notifications persist and mark `SENT` immediately. `EMAIL` and `SMS` notifications persist `PENDING` records, resolve user contact info (`email`, `phone_number`), and atomically claim the delivery attempt via `UPDATE notifications SET delivery_status = 'PROCESSING', delivery_attempts = delivery_attempts + 1 WHERE notification_id = :id AND delivery_status = 'PENDING'`. The worker that updates exactly 1 row executes outbound delivery, performing up to 3 bounded retries for transient errors before transitioning to `SENT` or `FAILED`. Concurrent claims for the same notification return 0 updated rows and exit immediately to prevent duplicate sends.
- **Crash & Operational Recovery**: If an application process crashes after committing `PROCESSING` state but before completing delivery, the record remains in `PROCESSING` state. In-process periodic crash recovery is NOT implemented in order to preserve the application's lightweight architecture; for production deployments, an external cron script or operational task may periodically reset stale `PROCESSING` records (e.g. > 5 minutes old) back to `PENDING` for re-execution.

## Notes

- The schema (22 tables, 20 enums) already exists in Supabase and matches
  [`04_ERD/civicsaath_erd.dbml`](../docs/Project_docs_offical/04_ERD/civicsaath_erd.dbml).
- `tenders`/`projects` are marked OUT-OF-CORE-FLOW in the ERD and API docs — don't
  implement them in the first slice.
- `DATABASE_URL` now lives in `backend/.env` (git-ignored) via `app/core/config.py`,
  not hardcoded in `app/db/session.py`. See `backend/.env.example` for the template.
- ⚠️ The old Supabase password is still in git history (commit `1ee358b`) from
  before this change. It should still be rotated in Supabase → Project Settings →
  Database → Reset database password, independent of this env-var migration.
- `login_mode` and `secret_supabase_pwd` are config placeholders for a future
  single sign-on (SSO) login option. The real, working auth flow
  (`app/api/v1/auth.py` + `app/services/auth_service.py` + `app/core/security.py`)
  is JWT + bcrypt password auth only — nothing branches on `login_mode` yet;
  adding an actual SSO/OAuth mode is future work.
