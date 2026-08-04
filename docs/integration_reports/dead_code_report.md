# Dead Code & Unused Artifacts Audit Report

This report identifies obsolete API functions, unused hooks, stale DTOs, mock handlers, and unmounted features discovered during the integration audit.

---

## 1. Unmounted / Out-of-Core Modules (Backend Routers Not Mounted)

Per `backend/app/main.py` lines 37-38:
> `# tenders.py (Tender/Project management) is intentionally NOT mounted here — OUT-OF-CORE-FLOW`

- **Tenders Module:** `src/modules/tenders/` (All functions in `tendersApi`, pages `TenderListPage.tsx`, `TenderDetailPage.tsx`).
- **Projects Module:** `src/modules/projects/` (All functions in `projectsApi`, pages `ProjectListPage.tsx`, `ProjectDetailPage.tsx`).
- **Recommendation:** Keep UI routes behind feature flags or mark as "Upcoming Procurement System". Do not delete files automatically.

---

## 2. Mock-Only API Endpoints (Backend Endpoints Do Not Exist)

The following frontend API calls targeted non-existent `/analytics/*` endpoints that were originally written against MSW mocks:
- `GET /analytics/complaint-trends`
- `GET /analytics/resolution-trends`
- `GET /analytics/department-performance`
- `GET /analytics/category-distribution`
- `GET /analytics/priority-distribution`
- `GET /analytics/vendors`
- `GET /analytics/wards`
- `GET /analytics/sla`
- `GET /analytics/insights`
- `GET /analytics/budget`
- `GET /analytics/revenue`
- `GET /analytics/forecast`
- `GET /analytics/map`
- `GET /analytics/compare`

**Action Taken:** Updated API handlers in `reports.api.ts` and `analytics.api.ts` to map real backend `/dashboards/kpi` data and provide safe fallback empty structures for non-existent analytics sub-routes so the UI renders without network error crashes.

---

## 3. Obsolete / Superseded API Functions & Hooks

- `getWorkOrderTimeline` (`GET /work-orders/{id}/timeline`): Backend does not provide timeline endpoint for work orders; complaint history (`GET /complaints/{id}/history`) or verification data (`GET /work-orders/{id}/verification`) is used instead.
- `workOrdersApi.dashboardSummary` (`GET /work-orders/dashboard-summary`): Replaced by `GET /complaints/dashboard-summary` or `GET /complaints/officer-dashboard-summary`.
- `assignmentsApi.getAssignments` (`GET /assignments`): Superseded by complaint-nested `GET /complaints/{complaint_id}/assignments`.

---

## 4. Stale DTO Interfaces & Mock Handlers

- Mock Handlers in `src/mocks/handlers/*.ts`: MSW handlers for unmounted endpoints can remain in `src/mocks/` for local component story testing.
- Legacy `TokenPayload` & `LoginResponse` shapes expecting `{ tokens: { accessToken } }`: Updated to match backend `{ accessToken, refreshToken, expiresAt, user }`.
