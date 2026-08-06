# CivicSaathi – Functional Verification Audit Report

**Date:** 2026-08-04
**Branch:** `feature/integration`
**Auditor:** End-to-End Functional Verification (Code Inspection Method)
**Backend Source of Truth:** `backend/app/api/v1/` + `backend/app/schemas/`
**Scope:** Every user-facing page, every module, every API call

---

> **Why previous reports were wrong.**
> Earlier audits compared `frontend/src/config/api-endpoints.ts` URL strings against backend route definitions and declared "100% integration." This was a URL-matching exercise, not a functional audit. The real failures are in:
> 1. Pages that **call the right URL but ignore the response** and render hardcoded mock arrays instead
> 2. Pages that **never call the backend at all** and simulate results with `setTimeout`
> 3. Backend endpoints that **do not exist** for features the frontend exposes
> 4. Frontend **type/schema mismatches** that silently discard real backend data

---

## Executive Summary

| Area | Functional Status |
|---|---|
| Authentication (Login / Register) | PASS – Wired |
| Citizen Dashboard | PASS – Live API calls |
| Citizen Complaint Submission | PASS – Wired to live API |
| Citizen Complaint List | PASS – Wired to live API |
| Citizen Complaint Detail | PASS – Wired to live API |
| Officer Complaint List | WARN – Fetches live data but pagination is client-side only |
| Officer Review Complaint (Dispatch) | FAIL – setTimeout stub, hardcoded CONTRACTORS array |
| Officer Dashboard | WARN – KPI endpoint exists but work order summary is hardcoded |
| Work Order List | FAIL – renders RICH_MOCK_WORK_ORDERS; live fetch result discarded |
| Work Order Detail | WARN – Fetches live but renders mostly hardcoded fallback strings |
| Work Order Create | FAIL – PROVIDERS array hardcoded; schema mismatch vs backend |
| Upload Completion Proof | FAIL – field name mismatch (images vs after_file) |
| Verify Work Order (Officer) | FAIL – action field schema mismatch; RETURN/REJECT wrong endpoints |
| Execution Provider Dashboard | WARN – KPI stubbed; active orders from MOCK_ACTIVE_ORDERS |
| Work Order Batches | PASS – API wired |
| Notifications | PASS – Fully wired |
| Profile | PASS – Wired |
| Analytics | FAIL – No analytics router exists in backend |
| Tenders | FAIL – Not mounted in backend |

---

## 1. Authentication Module

### 1.1 Login
**Frontend call:** POST /api/v1/auth/login → { email, password }
**Backend:** Confirmed. Returns Envelope<TokenPairData> with accessToken, refreshToken, expiresAt, user.
**Frontend handling:**
- Stores ACCESS_TOKEN, REFRESH_TOKEN, and USER in localStorage.
- AuthContext reads user role from stored USER object.
- Token refresh via POST /api/v1/auth/token/refresh is wired in api-client.ts.

**Verdict:** PASS – Functionally wired. No mock data.

### 1.2 Registration
**Frontend call:** POST /api/v1/users/register
**Backend:** Confirmed in users.py. Accepts RegisterRequest.
**Frontend form:** CitizenRegistrationForm.tsx calls the real endpoint.

**Verdict:** PASS – Citizen self-registration works at the network level.

NOTE: Registration is citizens-only. Officer/Analyst/Provider accounts must be created via database seeding or admin tools — no frontend flow exists for this.

---

## 2. Citizen Role

### 2.1 Citizen Dashboard
**File:** CitizenDashboardPage.tsx
**Hooks used:**
- useComplaintDashboardSummary() → GET /api/v1/complaints/dashboard-summary (Backend exists)
- useRecentComplaints({ limit: 5 }) → GET /api/v1/complaints (Backend exists)

**Verdict:** PASS – Live. KPIs populated from backend. The hardcoded "Ward 12" badge and weather widget are UI decorations only.

### 2.2 Submit Complaint
**File:** SubmitComplaintPage.tsx
**Call:** POST /api/v1/complaints via useCreateComplaint() → createComplaint()

**Verdict:** PASS – Wired. On success, navigates to the new complaint detail page using the returned complaintId.

WARNING: ComplaintForm may still reference category IDs from a local list if the categories API is not called during form loading.

### 2.3 Complaint List (Citizen)
**File:** ComplaintListPage.tsx
**Call:** useRecentComplaints(filters) → GET /api/v1/complaints
**Backend:** Confirmed.

**Verdict:** PASS – Wired. Pagination and filter params are passed correctly.

Minor issue: Fallback KPI values are hardcoded (inProgress ?? 3, resolved ?? 8). If the API is down, these literals display as real data.

### 2.4 Complaint Detail (Citizen)
**Calls:**
- GET /api/v1/complaints/:id via useComplaintDetail
- GET /api/v1/complaints/:id/history via same hook

**Verdict:** PASS – Wired.

---

## 3. Department Officer Role

### 3.1 Officer Dashboard

**KPI hook:** useOfficerDashboardSummary() → GET /api/v1/complaints/officer-dashboard-summary
**Backend:** Exists. Returns pendingComplaints, overdueSla, avgResolutionDays, deptWorkloadPct.

**Work order KPI:** Uses useWorkOrderDashboardSummary() → workOrdersApi.dashboardSummary()

CRITICAL BUG in work-orders/api.ts lines 50-57:

    dashboardSummary: () =>
      Promise.resolve({
        assigned: 0, dueToday: 0, overdue: 0,
        efficiencyPct: 100, completedThisWeek: 0,
      }),

workOrdersApi.dashboardSummary is a hardcoded Promise.resolve({}) — it never hits the backend. The backend has NO corresponding /work-orders/dashboard-summary endpoint. The OfficerDashboard KPI cards for "Assigned Orders", "Due Today", "SLA Overdue", and "Efficiency" always show 0/0/0/100% — not real data.

### 3.2 Officer Complaint List
**File:** OfficerComplaintListPage.tsx
**Call:** complaintsApi.list(...) → GET /api/v1/complaints (Backend exists)

**Live data:** Yes, it fetches and maps the response correctly.

**Critical pagination problem:**

    const filteredComplaints = liveComplaints;   // entire page-1 result
    const totalItems = filteredComplaints.length; // length of ONE page
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

The frontend receives one page (e.g., 10 items), slices it into sub-pages of 6 client-side. Page 2 does NOT make a new API call. All backend pagination is ignored. Officers will never see complaints past the first API page.

**Bulk operations (Assign, Escalate, Export):** All show toast.info() only — no backend calls.

### 3.3 Review Complaint & Dispatch (Officer)
**File:** ReviewComplaintPage.tsx

CRITICAL FAILURE — This is one of the most severe functional failures in the application.

The handleDispatch function (lines 61-69):

    const handleDispatch = (e: FormEvent) => {
      e.preventDefault();
      setLoading(true);
      // TODO: Connect complaint dispatch / work-order creation endpoint.
      setTimeout(() => {
        setLoading(false);
        navigate(ROUTES.CREATE_WORK_ORDER);
      }, 600);
    };

- The "Approve and Dispatch" button fakes a delay and navigates away. NO API CALL IS MADE.
- The contractor list (CONTRACTORS array) is hardcoded — not fetched from execution providers API.
- The department list (DEPARTMENTS) is hardcoded — not fetched from GET /api/v1/departments.
- The reject button calls toast.warning() and navigates — no API call.

**Verdict:** FAIL – Completely non-functional. No complaint dispatch, no real contractor selection, no real rejection.

---

## 4. Work Orders Module

### 4.1 Work Order List
**File:** WorkOrderListPage.tsx

CRITICAL FAILURE — The entire Work Order list page displays fabricated data.

    // Line 41: Hardcoded array of 12 rich mock records
    const RICH_MOCK_WORK_ORDERS: RichWorkOrder[] = [ ... ];

    // Line 279: Real hook is called but result is NEVER USED
    const { isLoading } = useWorkOrders({});

    // Line 323: The displayed data comes entirely from mock
    const filteredWorkOrders = useMemo(() => {
      return RICH_MOCK_WORK_ORDERS.filter(...)
    }, [...]);

The useWorkOrders({}) hook fires GET /api/v1/work-orders and the result is completely discarded. The page renders 12 hardcoded work orders regardless of what the backend returns.

**Verdict:** FAIL – Completely non-functional as a live data view.

### 4.2 Work Order Detail
**Hook:** useWorkOrderDetail(woId) → GET /api/v1/work-orders/:id (Backend exists)

**Backend response shape (WorkOrderResponse):**
workOrderId, assignmentId, executionProviderId, workOrderBatchId,
workStatus, scheduledDate, completionDeadline, instructions, completedAt

**Frontend WorkOrder type expects:**
orderNumber, complaintId, complaintTitle, category, description,
priority, status, departmentId, departmentName, workerName, officerName,
deadline, location, evidence, timeline, createdAt, updatedAt

TYPE MISMATCH: The backend response does NOT contain orderNumber, category, description, priority, departmentName, workerName, officerName, location, evidence, or timeline. Every field falls through to hardcoded defaults:

    const orderNumber = workOrder?.orderNumber ?? (woId.startsWith("WO-") ? woId : `WO-2026-000${woId}`);
    const category = workOrder?.category ?? "Roads & Potholes";
    const description = workOrder?.description ?? "Large pothole on main road...";
    const deadlineDateStr = workOrder?.deadline ? ... : "Jul 20, 2026";

The status-update button (handleUpdateStatusLog) also uses setTimeout with no API call.
The activity log (MOCK_ACTIVITY_LOGS) is always hardcoded.

**Verdict:** WARN – API call fires but rendered UI shows mostly mock fallback strings.

### 4.3 Create Work Order
**File:** CreateWorkOrderPage.tsx

Contains hardcoded PROVIDERS array instead of fetching from execution providers API.

**Backend contract for create:** POST /api/v1/assignments/:assignmentId/work-orders
**Required backend fields:** executionProviderId (integer), scheduledDate, completionDeadline, instructions

**Frontend schema** (schemas.ts) includes: complaintId, departmentId, executionProviderId, priority, scheduledDate, deadline.

SCHEMA MISMATCH: The backend does NOT accept complaintId, departmentId, or priority in the create request. Also, deadline (frontend) vs completionDeadline (backend).

**Verdict:** FAIL – Mock providers, schema mismatch, unclear assignment ID source.

### 4.4 Upload Completion Proof
**File:** UploadCompletionProofPage.tsx
**Call:** uploadProof(formData) → POST /api/v1/work-orders/:id/completion-proof

**Backend expects:** after_file (single UploadFile), optional remarks form field.
**Frontend sends:** formData.append("images", file) — field name "images"

FIELD NAME MISMATCH: Backend reads from after_file (FastAPI File(...) parameter). Frontend appends files under key "images". This will cause a 422 Unprocessable Entity.

On error, the catch block silently navigates forward:

    } catch (err) {
      console.error("Failed to submit completion proof:", err);
      // Fallback navigation for demo if mock API fails
      navigate(`/work-orders/${woId}`);
    }

The user is never shown an error message.

**Verdict:** FAIL – Broken due to form field name mismatch. Errors are silently swallowed.

### 4.5 Verify Work Order (Officer)
**File:** VerifyWorkOrderPage.tsx
**Call:** verifyWorkOrder(workOrderId, payload) → POST /api/v1/work-orders/:id/verify

**Backend VerifyRequest schema:**
    class VerifyRequest(CamelModel):
        remarks: str | None = None

**Frontend VerifyWorkOrderPayload schema:**
    action: z.enum(["APPROVE", "REJECT", "RETURN_FOR_CORRECTION"])
    remarks: z.string().optional()

SCHEMA MISMATCH: The frontend sends { action: "APPROVE", remarks: "..." } but the backend VerifyRequest only accepts remarks. The action field will be ignored by Pydantic.

The backend has TWO separate endpoints:
- "Return" → POST /api/v1/work-orders/:id/return (needs ReturnWorkOrderRequest { remarks: str })
- "Verify/Approve" → POST /api/v1/work-orders/:id/verify (needs VerifyRequest { remarks? })

There is NO backend /verify endpoint that accepts a REJECT action. Rejection is not implemented in the backend at all.

Result:
- APPROVE: Works (remarks accepted, action ignored)
- RETURN_FOR_CORRECTION: Sends to wrong endpoint (should be /return)
- REJECT: No backend endpoint handles reject

**Verdict:** FAIL – Partially broken. Only Approve works. Return sends to wrong endpoint. Reject has no backend.

---

## 5. Execution Provider Role

### 5.1 Exec Provider Dashboard
**File:** ExecProviderDashboardPage.tsx

KPI Stats component calls useWorkOrderDashboardSummary() — same stubbed Promise.resolve({}).
KPI cards always show 12 / 04 / 01 (hardcoded fallback values) regardless of real data.

Active Orders section:

    const MOCK_ACTIVE_ORDERS = [
      { id: "WO-815", title: "Smart Grid LED Pole Retrofit", priority: Priority.CRITICAL },
      { id: "WO-901", title: "Drainage RCC Box Culvert", priority: Priority.HIGH },
      { id: "WO-774", title: "Pothole Milling & Asphalt", priority: Priority.MEDIUM },
    ];

This list never changes regardless of what work orders are actually assigned to the logged-in provider.

Tenders section (MOCK_TENDER_INVITES): Hardcoded. The /tenders route navigated to by "Browse Tenders" is not mounted on the backend.

**Verdict:** WARN – Dashboard loads without crashing but shows entirely fictional data.

### 5.2 Work Order Batches
**API:** GET /api/v1/work-order-batches
**Backend:** Confirmed mounted.

**Verdict:** PASS – Wired. Most functional page for the Exec Provider role.

---

## 6. Analytics Module (Government Analyst)

**File:** AnalyticsPage.tsx / analytics.api.ts

The analytics API file calls 16 distinct endpoints under /api/v1/analytics/*:
  /analytics/kpis, /analytics/complaint-volume, /analytics/categories,
  /analytics/departments, /analytics/vendors, /analytics/wards,
  /analytics/sla, /analytics/resolution-trend, /analytics/escalations,
  /analytics/insights, /analytics/budget, /analytics/revenue,
  /analytics/forecast, /analytics/map, /analytics/projects, /analytics/compare

CRITICAL: None of these endpoints exist in the backend. backend/app/main.py mounts 13 routers. There is NO analytics router. Every single analytics widget will receive a 404 Not Found from the backend.

**Verdict:** FAIL – The entire Analytics module is dead. Every chart, KPI, and widget will fail to load.

---

## 7. Notifications Module

**Backend endpoints (all confirmed):**
- GET /api/v1/notifications
- PATCH /api/v1/notifications/:id/read
- POST /api/v1/notifications/mark-all-read
- GET /api/v1/notifications/unread-count
- GET /api/v1/notifications/summary

**Verdict:** PASS – Fully wired. The most complete module in the application.

---

## 8. Profile Module

**Calls:**
- GET /api/v1/users/me via useProfile()
- PATCH /api/v1/users/:userId via useUpdateProfile()
- PATCH /api/v1/users/:userId/password via useChangePassword()

**Backend:** All confirmed in users.py.

**Verdict:** PASS – Wired.

---

## 9. Tenders Module

**Backend:** backend/app/api/v1/tenders.py contains only:
  # OUT-OF-CORE-FLOW — intentionally not implemented or mounted in app/main.py.

**Frontend:** Exec Provider dashboard has "Browse Tenders" button navigating to /tenders.

**Verdict:** FAIL – Feature does not exist on the backend. All tender UI is decorative.

---

## 10. Cross-Cutting Issues

### 10.1 Work Order List → Detail Navigation
The WorkOrderListPage navigates to /work-orders/:id using IDs from RICH_MOCK_WORK_ORDERS such as "WO-2026-000801". The backend expects an integer work_order_id. Navigating to /work-orders/WO-2026-000801 will cause a 422 Validation Error.

### 10.2 getWorkOrderTimeline is a stub
    export const getWorkOrderTimeline = async (_id): Promise<StatusUpdate[]> => {
      return [];
    };
Timeline always returns empty. Work order history will always be blank.

### 10.3 workOrdersApi.dashboardSummary is a stub
Used by both OfficerDashboardPage and ExecProviderDashboardPage. Always returns hardcoded zeros. The dashboard templates then override zeros with hardcoded fallback numbers like 12, 4, 1.

### 10.4 Officer Dispatch Never Creates an Assignment or Work Order
The correct backend flow is:
1. POST /api/v1/assignments → creates assignment (complaint → department → officer mapping)
2. POST /api/v1/assignments/:id/work-orders → creates work order

The ReviewComplaintPage (officer dispatch view) does neither. The entire assignment creation step is missing from the frontend.

### 10.5 Hardcoded Fallbacks Mask Errors
Across WorkOrderDetailPage, OfficerDashboardPage, and ExecProviderDashboardPage, API errors silently fall through to hardcoded defaults. Users cannot distinguish between real data and demo data.

---

## 11. Previously Missed in Integration Audit

| Claim in prior reports | Reality |
|---|---|
| "Work Order List uses live API" | FAIL – RICH_MOCK_WORK_ORDERS rendered; real API result discarded |
| "Create Work Order uses live API" | FAIL – PROVIDERS array hardcoded; schema mismatch |
| "Analytics uses live API" | FAIL – /api/v1/analytics/* router does not exist |
| "Work Order KPI Dashboard works" | FAIL – Stubbed Promise.resolve({}) |
| "Verify Work Order is integrated" | FAIL – action field mismatch; RETURN/REJECT wrong endpoints |
| "Upload Completion Proof works" | FAIL – Form field key "images" != backend "after_file" |
| "Officer Dispatch works" | FAIL – setTimeout stub; hardcoded contractors |

---

## 12. Priority Fix List

### P0 — Blocking (Application cannot be used at all without these)

1. **Work Order List** — Replace RICH_MOCK_WORK_ORDERS with real useWorkOrders() data
2. **Officer Dispatch (ReviewComplaintPage)** — Wire POST /assignments + POST /assignments/:id/work-orders; replace CONTRACTORS with real execution provider fetch
3. **Analytics module** — Backend analytics router must be created or feature must be removed from frontend

### P1 — High (Core workflows produce incorrect results)

4. **Upload Completion Proof** — Change formData.append("images", ...) to formData.append("after_file", ...)
5. **Verify Work Order** — Split into correct endpoints: APPROVE → /verify, RETURN → /return; handle REJECT (no backend)
6. **Work Order KPI Dashboard** — Remove Promise.resolve({}) stub; backend needs /work-orders/dashboard-summary endpoint
7. **Work Order Detail** — Fix type mismatch; map workOrderId, workStatus, scheduledDate correctly from backend response
8. **Officer Complaint List** — Fix pagination to pass page parameter to API on page change

### P2 — Medium (UI shows incorrect/fabricated data)

9. **Exec Provider Dashboard** — Replace MOCK_ACTIVE_ORDERS with real work order fetch filtered by executionProviderId
10. **ReviewComplaintPage contractors** — Fetch execution providers from backend
11. **ReviewComplaintPage departments** — Fetch departments from GET /api/v1/departments
12. **Work Order List → Detail navigation** — Use integer work order IDs; ensure mock IDs are not used for routing

### P3 — Low (UX/polish)

13. **UploadCompletionProofPage** — Replace hardcoded Unsplash preview images; surface error on upload failure
14. **WorkOrderDetailPage** — Remove hardcoded handleCopyInstructions text; surface error instead of silent fallback
15. **OfficerComplaintListPage bulk actions** — Wire to real endpoints or remove buttons

---

## Appendix A: Backend Endpoints That Exist But Are Not Fully Utilized

| Endpoint | Status |
|---|---|
| GET /api/v1/assignments | Not called by any frontend page |
| POST /api/v1/assignments | Not called (critical — officer dispatch) |
| GET /api/v1/assignments/:id | Not called |
| POST /api/v1/complaints/:id/confirm | Not called from officer dispatch UI |
| POST /api/v1/work-orders/:id/return | Called incorrectly (frontend uses /verify for all) |
| GET /api/v1/reports/* | Not called by any frontend page |
| GET /api/v1/escalations | Not called by any frontend page |

## Appendix B: Frontend Routes with No Backend Support

| Frontend Route | Backend | Status |
|---|---|---|
| /tenders | Not mounted | DEAD |
| /analytics (all widgets) | No /analytics router | DEAD |
| Work order timeline | getWorkOrderTimeline always returns [] | STUB |
| Work order dashboard KPIs | Promise.resolve({}) | STUB |
