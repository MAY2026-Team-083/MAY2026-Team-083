# Frontend Refactoring Plan

This document details the step-by-step refactoring plan executed across all 13 modules to establish 100% compatibility with the FastAPI backend without altering backend code.

---

## Refactoring Strategy & Guidelines
1. **READ-ONLY Backend Directive:** Keep `backend/` 100% clean and untouched.
2. **DTO & Serialization Alignment:** Ensure property names match backend wire format (camelCase via `CamelModel`).
3. **Response Unwrapping:** Unwrap `res.data.data` for `Envelope[T]` single-object responses and `res.data` for `ListEnvelope[T]` list responses.
4. **URL & Method Alignments:** Fix endpoint paths (e.g. `/users/me` instead of `/profile`, `/sla-policies` instead of `/escalations/sla-policies`, `POST /work-orders/{id}/verify` instead of `PATCH`).

---

## Module-by-Module Refactoring Action Items

### 1. Authentication Module
- **Files Modified:** `src/modules/auth/types.ts`, `src/modules/auth/api.ts`, `src/modules/auth/pages/LoginPage.tsx`, `src/modules/auth/pages/ForgotPasswordPage.tsx`, `src/modules/auth/pages/ResetPasswordPage.tsx`, `src/modules/auth/components/CitizenRegistrationForm.tsx`.
- **Changes:**
  - Update `AuthUser` interface to support nullable `fullName` and numeric `userId`.
  - Unwrap `Envelope<TokenPairData>` from `authApi.login` and `authApi.refreshToken`.
  - Connect `LoginPage` to live `authApi.login` endpoint.
  - Connect `ForgotPasswordPage` to `POST /auth/password/forgot` (`{ email }`).
  - Connect `ResetPasswordPage` to `POST /auth/password/reset` (`{ resetToken, newPassword }`).
  - Connect `CitizenRegistrationForm` to `POST /users/register` (`{ fullName, email, phoneNumber, password, ward }`).

### 2. Users / Profile Module
- **Files Modified:** `src/modules/profile/types.ts`, `src/modules/profile/api.ts`, `src/modules/profile/hooks/useProfile.ts`, `src/modules/profile/pages/ProfilePage.tsx`.
- **Changes:**
  - Change `getProfile` URL from `/profile` to `GET /users/me` and unwrap `res.data.data`.
  - Change `updateProfile` URL from `PUT /profile` to `PATCH /users/{user_id}`.
  - Change `changePassword` URL from `POST /profile/password` to `PATCH /users/{user_id}/password`.
  - Update `useUpdateProfile` and `useChangePassword` hooks to derive `userId` from `useAuth()`.

### 3. Complaints Module
- **Files Modified:** `src/modules/complaints/api.ts`, `src/modules/complaints/pages/CitizenDashboardPage.tsx`.
- **Changes:**
  - Unwrap `Envelope` for single complaint queries (`getComplaintById`, `getComplaintHistory`, `createComplaint`, `updateComplaint`, `reopenComplaint`).
  - Add `confirmComplaint` (`POST /complaints/{id}/confirm`) and `closeComplaint` (`POST /complaints/{id}/close`).
  - Add `listMyComplaints` (`GET /complaints/my`).

### 4. Assignments Module
- **Files Modified:** `src/modules/assignments/types.ts`, `src/modules/assignments/api.ts`, `src/modules/assignments/hooks/useAssignments.ts`.
- **Changes:**
  - Update assignment endpoints to complaint-nested paths: `GET /complaints/{complaint_id}/assignments` and `POST /complaints/{complaint_id}/assignments`.
  - Support `PATCH /assignments/{assignment_id}` and `DELETE /assignments/{assignment_id}`.

### 5. Work Orders Module
- **Files Modified:** `src/modules/work-orders/api.ts`.
- **Changes:**
  - Update `createWorkOrder` path to `POST /assignments/{assignment_id}/work-orders`.
  - Update `verifyWorkOrder` method to `POST /work-orders/{id}/verify`.
  - Add `returnWorkOrder` (`POST /work-orders/{id}/return`) and `getVerification` (`GET /work-orders/{id}/verification`).
  - Align `uploadCompletionProof` (`POST /work-orders/{id}/completion-proof`) for multipart form-data.

### 6. Notifications Module
- **Files Modified:** `src/modules/notifications/api.ts`.
- **Changes:**
  - Unwrap `Envelope` for `getUnreadCount` (`GET /notifications/unread-count`) and `summary` (`GET /notifications/summary`).
  - Ensure `markAllAsRead` uses `POST /notifications/mark-all-read`.

### 7. Departments Module
- **Files Modified:** `src/modules/departments/api.ts`.
- **Changes:**
  - Add `options` endpoint (`GET /departments/options`).
  - Unwrap `Envelope` / `ListEnvelope` for all CRUD functions (`list`, `getById`, `create`, `update`, `getOfficers`, `addOfficer`, `removeOfficer`).

### 8. Reports Module
- **Files Modified:** `src/modules/reports/api.ts`.
- **Changes:**
  - Unwrap `Envelope` for `kpiSummary` (`GET /dashboards/kpi`), `generateReport`, `departmentOptions`.
  - Add report schedules CRUD (`listSchedules`, `createSchedule`, `updateSchedule`, `deleteSchedule`).
  - Add `exportReport` (`GET /reports/{id}/export`).

### 9. Analytics Module
- **Files Modified:** `src/modules/analytics/api/analytics.api.ts`.
- **Changes:**
  - Connect `analyticsApi.kpis` to backend `GET /dashboards/kpi`.

### 10. SLA Policies & Escalations Module
- **Files Modified:** `src/modules/escalations/api.ts`.
- **Changes:**
  - Change URL paths from `/escalations/sla-policies` to `/sla-policies`.
  - Change `kpiSummary` path from `/escalations/kpi-summary` to `/sla-policies/kpi-summary`.
  - Change update method to `PATCH /sla-policies/{id}`.
  - Add `getOverdueComplaints` and `getChronicComplaints`.

### 11. Categories Module
- **Files Modified:** `src/modules/complaints/api.ts`.
- **Changes:**
  - Expose category parameters and support backend `GET /categories` listing.

### 12. Locations Module
- **Files Created:** `src/modules/complaints/locations.api.ts`.
- **Changes:**
  - Support `GET /complaints/{id}/location`, `PUT /complaints/{id}/location`, `POST /locations/reverse-geocode`, `POST /locations/validate`.

### 13. Media Module
- **Files Created:** `src/modules/complaints/media.api.ts`.
- **Changes:**
  - Support `POST /complaints/{id}/media` (multipart), `GET /complaints/{id}/media`, `GET /media/{media_id}`, `DELETE /media/{media_id}`.
