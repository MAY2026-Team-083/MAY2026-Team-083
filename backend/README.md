# CivicSaathi — Backend

FastAPI + SQLAlchemy (async) + Supabase PostgreSQL.

**This is scaffolding.** Every file is empty except the three that carry the
existing Supabase setup:

| File | What's in it |
|------|--------------|
| `app/db/session.py` | Supabase engine, `AsyncSessionLocal`, `get_db()` |
| `app/db/models/complaint.py` | the `Complaint` model |
| `app/main.py` | the FastAPI app + `GET /complaints` |
| `app/db/base.py` | the `Base` declarative class the model needs |

Everything else is an empty file waiting to be filled in.

## Run

```bash
uv sync
cd backend
uv run uvicorn app.main:app --reload
```

Swagger UI: <http://127.0.0.1:8000/docs>

## Structure

```
backend/
├── app/
│   ├── main.py                 FastAPI app — routers get mounted here
│   ├── core/                   cross-cutting concerns
│   │   ├── config.py           settings (move DATABASE_URL here, out of session.py)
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

### Intended layer rule

`api → services → repositories → models` — routers parse input and check roles,
services own transactions and business rules, repositories own queries.

## Notes

- The schema (22 tables, 20 enums) already exists in Supabase and matches
  [`04_ERD/civicsaath_erd.dbml`](../docs/Project_docs_offical/04_ERD/civicsaath_erd.dbml).
- `tenders`/`projects` are marked OUT-OF-CORE-FLOW in the ERD and API docs — don't
  implement them in the first slice.
- ⚠️ The Supabase password is hardcoded in `app/db/session.py` and is in git history
  (commit `1ee358b`). Rotate it in Supabase → Project Settings → Database → Reset
  database password, and move it to an env var when you fill in `core/config.py`.
