# Unused & Dead Frontend API Report

This report categorizes all frontend API clients and endpoints that are unreachable, mock-only, or dead code.

---

## 1. Mock-Only BI Analytics Calls (Backend Endpoints Do Not Exist)

The following functions in [`src/modules/analytics/api/analytics.api.ts:50-125`](file:///c:/Users/DELL/Downloads/Software%20Engineering/Github/MAY2026-Team-083/frontend/frontend_code/src/modules/analytics/api/analytics.api.ts#L50-L125) targeted mock-only `/analytics/*` paths:
- `complaintVolume` (`GET /analytics/complaint-volume`)
- `categories` (`GET /analytics/categories`)
- `departments` (`GET /analytics/departments`)
- `vendors` (`GET /analytics/vendors`)
- `wards` (`GET /analytics/wards`)
- `sla` (`GET /analytics/sla`)
- `resolutionTrend` (`GET /analytics/resolution-trend`)
- `escalations` (`GET /analytics/escalations`)
- `insights` (`GET /analytics/insights`)
- `budget` (`GET /analytics/budget`)
- `revenue` (`GET /analytics/revenue`)
- `forecast` (`GET /analytics/forecast`)
- `map` (`GET /analytics/map`)
- `compare` (`GET /analytics/compare`)

**Classification:** Mock Only / Dead Code.

---

## 2. Unmounted Procurement & Tenders Modules

The following API clients in `src/modules/projects/` and `src/modules/tenders/` target endpoints that are explicitly unmounted on the backend:
- `projectsApi.list` (`GET /projects`)
- `tendersApi.list` (`GET /tenders`)

**Backend Evidence:** [`backend/app/main.py:37-38`](file:///c:/Users/DELL/Downloads/Software%20Engineering/Github/MAY2026-Team-083/backend/app/main.py#L37-L38)
```python
# tenders.py (Tender/Project management) is intentionally NOT mounted here —
# OUT-OF-CORE-FLOW, see misc/gaps/assumption_tobe_takecared.md.
```

**Classification:** Unused / Out-of-Core.
