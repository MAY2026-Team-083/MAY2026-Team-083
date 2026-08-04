# Integration Risk Report

This report evaluates security, authentication, role authorization, and backend route trap risks across the integration boundary.

---

## 1. Role-Based Access Control (RBAC) Requirements

The backend enforces role dependencies via `require_roles(...)` on specific endpoints:

| Endpoint Path | Method | Enforced Role | Risk if Frontend Invoked by Wrong Role |
|---|---|---|---|
| `/complaints` | `POST` | `CITIZEN` | 403 Forbidden |
| `/complaints/my` | `GET` | `CITIZEN` | 403 Forbidden |
| `/complaints/{id}/confirm` | `POST` | `DEPARTMENT_OFFICER` | 403 Forbidden |
| `/complaints/{id}/close` | `POST` | `DEPARTMENT_OFFICER` | 403 Forbidden |
| `/complaints/{id}/assignments` | `POST` | `DEPARTMENT_OFFICER` | 403 Forbidden |
| `/assignments/{id}` | `PATCH` / `DELETE` | `DEPARTMENT_OFFICER` | 403 Forbidden |
| `/assignments/{id}/work-orders` | `POST` | `DEPARTMENT_OFFICER` | 403 Forbidden |
| `/work-orders/{id}` | `PATCH` | `EXECUTION_PROVIDER` | 403 Forbidden |
| `/work-orders/{id}/completion-proof` | `POST` | `EXECUTION_PROVIDER` | 403 Forbidden |
| `/work-orders/{id}/verify` | `POST` | `DEPARTMENT_OFFICER` | 403 Forbidden |
| `/work-orders/{id}/return` | `POST` | `DEPARTMENT_OFFICER` | 403 Forbidden |
| `/departments` | `POST` / `PATCH` | `GOVERNMENT_ANALYST` | 403 Forbidden |
| `/departments/{id}/officers` | `POST` / `DELETE` | `GOVERNMENT_ANALYST` | 403 Forbidden |
| `/reports` | `POST` | `GOVERNMENT_ANALYST` | 403 Forbidden |
| `/report-schedules` | `POST`/`GET`/`PATCH`/`DELETE` | `GOVERNMENT_ANALYST` | 403 Forbidden |
| `/sla-policies` | `POST` / `PATCH` | `GOVERNMENT_ANALYST` | 403 Forbidden |

---

## 2. FastAPI Route Order Traps (HTTP 422 Unprocessable Entity)

In FastAPI, routes are matched sequentially in order of registration within each router module. When a parameterized route (e.g. `/{id: int}`) is registered before a static route (e.g. `/summary` or `/options`), requesting the static route causes FastAPI to attempt parsing the string as an integer parameter.

### Critical Route Traps Identified in Backend:
1. `complaints.py`:
   - Line 94: `@router.get("/{complaint_id}")`
   - Line 172: `@router.get("/dashboard-summary")`
   - Line 202: `@router.get("/officer-dashboard-summary")`
2. `departments.py`:
   - Line 42: `@router.get("/{department_id}")`
   - Line 79: `@router.get("/options")`
3. `escalations.py`:
   - Line 46: `@router.get("/{policy_id}")`
   - Line 78: `@router.get("/kpi-summary")`

**Risk Level:** HIGH. Calls to these static endpoints will fail with HTTP 422 unless backend router registration order is adjusted or frontend uses dedicated root path aliases.
