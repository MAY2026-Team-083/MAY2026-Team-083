# CivicSaathi — Frontend Folder Structure

> Stack: **React 18 + TypeScript + Vite + Tailwind CSS**
> Data: **TanStack Query (React Query)**
> Forms: **React Hook Form + Zod**
> Routing: **React Router v6**
> Mocks: **MSW v2 (Mock Service Worker)**
> Charts: **Recharts**

---

## Design Principles

| Principle | How it's enforced |
|---|---|
| **Theme in one place** | `src/theme/` — all color/spacing/type tokens live here; `tailwind.config.ts` imports from it |
| **Role-based sidebar without duplication** | `config/navigation.ts` defines nav items per role; `AppSidebar` reads the role from `AuthContext` and renders the right items — zero per-role sidebar files |
| **Reusability** | Shared UI primitives in `components/ui/`, shared page-level blocks in `components/page/`, shared complaint widgets in `components/complaint/` |
| **Modularity** | Each business domain is a self-contained `module/` with its own `api.ts`, `types.ts`, `schemas.ts`, `hooks/`, `components/`, `pages/` |
| **Mock-first Milestone 2** | `mocks/` folder with MSW handlers mirrors every API endpoint; swap to real API by removing the MSW setup in `main.tsx` |
| **Co-located tests** | Every component/hook folder has a `__tests__/` subfolder |

---

## Full Folder Tree

```
frontend/civicsaathi/
│
│   index.html
│   package.json
│   tsconfig.json
│   tsconfig.node.json
│   vite.config.ts
│   tailwind.config.ts          ← imports from src/theme/tailwind-preset.ts
│   postcss.config.js
│   eslint.config.js
│   .env.development             ← VITE_API_BASE_URL=http://localhost:8000/api/v1
│   .env.test                    ← VITE_API_BASE_URL=http://localhost:8000/api/v1
│
└───src/
    │   App.tsx                  ← RouterProvider + QueryClientProvider + AuthProvider
    │   main.tsx                 ← Starts MSW in dev, then mounts React
    │   router.tsx               ← All route definitions (role-guarded)
    │
    ├───theme/                   ─────────────────────────────────────────────────
    │   │                        SINGLE SOURCE OF TRUTH for all design tokens.
    │   │                        Tailwind config imports from here. No hardcoded
    │   │                        color strings anywhere else in the codebase.
    │   │
    │   ├── colors.ts            ← primary, secondary, surface, status, priority tokens
    │   ├── typography.ts        ← font families, sizes, weights, line heights
    │   ├── spacing.ts           ← 8px base unit scale (xs/sm/md/lg/xl/gutter)
    │   ├── radius.ts            ← sm/DEFAULT/md/lg/xl/full
    │   ├── shadows.ts           ← card shadow, modal shadow, none
    │   ├── tailwind-preset.ts   ← Exports tailwind `theme.extend` object — imported by tailwind.config.ts
    │   └── index.ts             ← Re-exports everything for use in JS/TS (not Tailwind)
    │
    ├───types/                   ─────────────────────────────────────────────────
    │   │                        Global TypeScript types shared across all modules.
    │   │                        Module-specific types stay inside the module.
    │   │
    │   ├── api.ts               ← Generic API envelopes: ApiResponse<T>, PaginatedResponse<T>, ApiError
    │   ├── enums.ts             ← UserRole, ComplaintStatus, Priority, Severity, WorkStatus,
    │   │                           AssignmentRole, NotificationType, AccountStatus (mirrors 00-enums.md)
    │   └── index.ts             ← Re-exports all types
    │
    ├───config/                  ─────────────────────────────────────────────────
    │   │                        App-wide configuration — not business logic.
    │   │
    │   ├── navigation.ts        ← NAV_CONFIG: Record<UserRole, NavItem[]>
    │   │                           This single file drives the sidebar for ALL roles.
    │   │                           Example structure:
    │   │                           {
    │   │                             CITIZEN: [
    │   │                               { label: 'Dashboard', icon: 'home', to: '/dashboard' },
    │   │                               { label: 'My Complaints', icon: 'list', to: '/complaints' },
    │   │                               { label: 'Track Complaint', icon: 'search', to: '/track' },
    │   │                               { label: 'Profile', icon: 'person', to: '/profile' },
    │   │                             ],
    │   │                             DEPARTMENT_OFFICER: [ ... ],
    │   │                             EXECUTION_PROVIDER: [ ... ],
    │   │                             GOVERNMENT_ANALYST: [ ... ],
    │   │                           }
    │   ├── routes.ts            ← Route path constants (ROUTES.LOGIN, ROUTES.COMPLAINTS, etc.)
    │   └── api-endpoints.ts     ← All API URL path constants (mirrors 05_List_of_APIs)
    │
    ├───lib/                     ─────────────────────────────────────────────────
    │   │                        Pure utility functions and infrastructure helpers.
    │   │
    │   ├── api-client.ts        ← Axios instance; injects Authorization header from storage;
    │   │                           handles 401 → redirect to login
    │   ├── query-client.ts      ← TanStack Query QueryClient instance + default options
    │   ├── storage-keys.ts      ← AUTH_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY constants
    │   ├── utils.ts             ← cn() (className merge), formatDate(), formatDocketNo(),
    │   │                           truncate(), capitalize()
    │   └── date-utils.ts        ← daysUntil(), isOverdue(), formatRelative()
    │
    ├───context/                 ─────────────────────────────────────────────────
    │   │                        Global React contexts. Keep small — business state
    │   │                        lives in TanStack Query, not context.
    │   │
    │   ├── AuthContext.tsx       ← user, role, accessToken, login(), logout(), isAuthenticated
    │   └── NotificationContext.tsx ← unreadCount, refetch() — wraps useNotifications hook
    │
    ├───layouts/                 ─────────────────────────────────────────────────
    │   │                        Shell components. No business logic here.
    │   │
    │   ├── AppShell.tsx         ← Composes AppSidebar + TopNavbar + <Outlet />
    │   │                           Used by every authenticated page
    │   ├── AppSidebar.tsx       ← Reads role from AuthContext → looks up NAV_CONFIG[role]
    │   │                           → renders nav items. ONE component for ALL roles.
    │   ├── TopNavbar.tsx        ← Search input + NotificationBell + UserAvatarDropdown
    │   ├── PublicLayout.tsx     ← Centered card layout (no sidebar) for auth pages
    │   └── RoleGuard.tsx        ← <RoleGuard allow={['GOVERNMENT_ANALYST']}> wrapper
    │
    ├───components/              ─────────────────────────────────────────────────
    │   │                        Domain-agnostic, purely reusable components.
    │   │                        RULE: nothing in here imports from modules/.
    │   │
    │   ├───ui/                  ← Primitive UI components (building blocks)
    │   │   ├── Button.tsx       ← variant: primary | secondary | ghost | destructive
    │   │   ├── Input.tsx        ← with icon slot, error state, helper text
    │   │   ├── Textarea.tsx
    │   │   ├── Select.tsx       ← searchable dropdown
    │   │   ├── Badge.tsx        ← status/priority pill — reads from theme tokens
    │   │   ├── Avatar.tsx       ← initials fallback, size variants
    │   │   ├── Card.tsx         ← surface card with optional hover shadow
    │   │   ├── Modal.tsx        ← accessible dialog with backdrop
    │   │   ├── SlidePanel.tsx   ← right-side slide-in panel (used for forms/details)
    │   │   ├── Tabs.tsx         ← controlled tabs component
    │   │   ├── Tooltip.tsx
    │   │   ├── Dropdown.tsx     ← menu dropdown (user avatar menu, action menus)
    │   │   ├── Switch.tsx       ← toggle switch
    │   │   ├── Skeleton.tsx     ← loading skeleton blocks
    │   │   ├── ProgressBar.tsx  ← linear progress (SLA, password strength)
    │   │   └── index.ts         ← re-exports all ui components
    │   │
    │   ├───feedback/            ← User feedback & state components
    │   │   ├── Alert.tsx        ← info | success | warning | error variants
    │   │   ├── Toast.tsx        ← top-right toast notification (wraps a toast library)
    │   │   ├── ConfirmDialog.tsx ← "Are you sure?" modal with confirm/cancel
    │   │   ├── LoadingSpinner.tsx
    │   │   ├── EmptyState.tsx   ← icon + heading + subtext + optional CTA
    │   │   └── ErrorBoundary.tsx
    │   │
    │   ├───page/                ← Reusable page-level building blocks
    │   │   ├── PageHeader.tsx   ← h1 + breadcrumb + right-side action buttons slot
    │   │   ├── DataTable.tsx    ← sortable, paginated table with loading/empty states
    │   │   ├── FilterBar.tsx    ← horizontal filter row + active filter chips
    │   │   ├── Pagination.tsx   ← prev/next + page numbers + "Showing X–Y of Z"
    │   │   ├── StatCard.tsx     ← KPI mini-card (icon + value + label + trend)
    │   │   └── SectionCard.tsx  ← labeled content section wrapper
    │   │
    │   ├───complaint/           ← Shared complaint display components
    │   │   │                       (used by citizen, officer, exec provider pages)
    │   │   ├── ComplaintStatusBadge.tsx  ← maps ComplaintStatus → badge color/label
    │   │   ├── PriorityIndicator.tsx     ← colored dot + label for Priority enum
    │   │   ├── StatusTimeline.tsx        ← vertical stepper from complaint history array
    │   │   ├── ComplaintCard.tsx         ← summary card (used in citizen dashboard list)
    │   │   └── LocationMap.tsx           ← static map embed with pin
    │   │
    │   └───charts/              ← Recharts wrappers with CivicSaathi styling
    │       ├── BarChart.tsx
    │       ├── LineChart.tsx
    │       ├── PieChart.tsx
    │       ├── DonutChart.tsx
    │       └── KpiSparkline.tsx
    │
    ├───modules/                 ─────────────────────────────────────────────────
    │   │                        Feature modules. Each is self-contained:
    │   │                        api.ts → types.ts → schemas.ts → hooks/ → components/ → pages/
    │   │                        Pages are the only things imported by router.tsx.
    │   │
    │   ├───auth/
    │   │   ├── api.ts           ← POST /auth/login | /logout | /token/refresh
    │   │   │                       POST /auth/password/forgot | /reset
    │   │   ├── types.ts         ← LoginRequest, LoginResponse, TokenPayload
    │   │   ├── schemas.ts       ← loginSchema, registerSchema, forgotSchema, resetSchema (Zod)
    │   │   ├── index.ts
    │   │   ├── components/
    │   │   │   └── ProtectedRoute.tsx  ← Redirects to /login if not authenticated
    │   │   └── pages/
    │   │       ├── LoginPage.tsx
    │   │       ├── RegisterPage.tsx
    │   │       ├── ForgotPasswordPage.tsx
    │   │       ├── ResetPasswordPage.tsx         ← reads token from URL params
    │   │       └── FirstLoginPasswordPage.tsx    ← forced gate for officers
    │   │
    │   ├───profile/
    │   │   ├── api.ts           ← GET /users/me | PATCH /users/{id} | PATCH /users/{id}/password
    │   │   ├── types.ts         ← UserProfile, UpdateProfileRequest, ChangePasswordRequest
    │   │   ├── schemas.ts       ← profileSchema, changePasswordSchema (Zod)
    │   │   ├── hooks/
    │   │   │   └── useProfile.ts  ← useQuery + useMutation wrappers
    │   │   └── pages/
    │   │       └── UserProfilePage.tsx  ← role-aware fields (address/ward for citizen,
    │   │                                    designation for officer)
    │   │
    │   ├───complaints/
    │   │   ├── api.ts           ← GET/POST /complaints | GET/PATCH /complaints/{id}
    │   │   │                       GET /complaints/{id}/history | POST /complaints/{id}/reopen
    │   │   ├── types.ts         ← Complaint, ComplaintSummary, ComplaintHistory, ComplaintFilters
    │   │   ├── schemas.ts       ← submitComplaintSchema (Zod)
    │   │   ├── index.ts
    │   │   ├── hooks/
    │   │   │   ├── useComplaints.ts      ← paginated list with filters
    │   │   │   ├── useComplaintDetail.ts ← single complaint + history
    │   │   │   └── useSubmitComplaint.ts ← mutation for POST /complaints
    │   │   ├── components/
    │   │   │   ├── ComplaintForm.tsx         ← multi-step: Category → Description → Location → Media → Review
    │   │   │   ├── ComplaintDetailView.tsx   ← full detail layout (shared by citizen + officer)
    │   │   │   ├── ComplaintListTable.tsx    ← officer's paginated/searchable table
    │   │   │   ├── ComplaintFilters.tsx      ← status/priority/category/dept/date filters
    │   │   │   ├── MediaUploader.tsx         ← drag-and-drop image upload with previews
    │   │   │   ├── LocationPicker.tsx        ← map + GPS auto-detect + address display
    │   │   │   └── EditComplaintModal.tsx    ← edit modal (only when SUBMITTED)
    │   │   └── pages/
    │   │       ├── CitizenDashboardPage.tsx      ← summary cards + recent complaint list
    │   │       ├── SubmitComplaintPage.tsx
    │   │       ├── ComplaintDetailPage.tsx       ← citizen view (tabs: Details | History)
    │   │       ├── PublicTrackerPage.tsx          ← no-auth docket lookup
    │   │       └── ComplaintListPage.tsx          ← officer view (full table)
    │   │
    │   ├───assignments/
    │   │   ├── api.ts           ← POST/GET /complaints/{id}/assignments
    │   │   │                       PATCH/DELETE /assignments/{id}
    │   │   ├── types.ts         ← Assignment, AssignmentRequest
    │   │   ├── schemas.ts       ← assignmentSchema (Zod)
    │   │   ├── hooks/
    │   │   │   └── useAssignments.ts
    │   │   └── components/
    │   │       ├── AssignDepartmentPanel.tsx  ← right slide-panel inside ReviewComplaintPage
    │   │       │                                  (dept picker, role, priority, severity, deadline)
    │   │       └── ReassignModal.tsx          ← update existing assignment
    │   │
    │   ├───work-orders/
    │   │   ├── api.ts           ← POST /assignments/{id}/work-orders
    │   │   │                       GET/PATCH /work-orders | GET /work-orders/{id}
    │   │   │                       POST/GET /work-order-batches | PUT/DELETE batch members
    │   │   ├── types.ts         ← WorkOrder, WorkOrderBatch, CreateWorkOrderRequest
    │   │   ├── schemas.ts       ← createWorkOrderSchema, progressUpdateSchema (Zod)
    │   │   ├── index.ts
    │   │   ├── hooks/
    │   │   │   ├── useWorkOrders.ts       ← list with filters (overdue, provider, status)
    │   │   │   └── useWorkOrderDetail.ts  ← single WO + verification record
    │   │   ├── components/
    │   │   │   ├── WorkOrderCard.tsx          ← used in exec provider dashboard list
    │   │   │   ├── WorkOrderTable.tsx         ← officer list table
    │   │   │   ├── CreateWorkOrderForm.tsx    ← provider picker + schedule + instructions
    │   │   │   ├── ProgressUpdatePanel.tsx    ← status dropdown button (exec provider)
    │   │   │   ├── BatchMap.tsx               ← map showing batch radius + WO pins
    │   │   │   └── VerificationDecisionCard.tsx ← Approve / Return / Reject buttons
    │   │   └── pages/
    │   │       ├── OfficerDashboardPage.tsx        ← officer home: KPI cards + complaint queue
    │   │       ├── ReviewComplaintPage.tsx          ← officer complaint review + assign panel
    │   │       ├── CreateWorkOrderPage.tsx
    │   │       ├── WorkOrderListPage.tsx            ← officer: searchable list + overdue filter
    │   │       ├── WorkOrderBatchPage.tsx
    │   │       ├── VerificationReviewPage.tsx       ← before/after images + approve/return
    │   │       ├── ExecProviderDashboardPage.tsx    ← exec home: assigned WO list
    │   │       ├── WorkOrderDetailExecPage.tsx      ← exec WO detail + progress update
    │   │       └── UploadCompletionProofPage.tsx    ← exec photo upload + remarks
    │   │
    │   ├───departments/
    │   │   ├── api.ts           ← POST/GET /departments | GET/PATCH /departments/{id}
    │   │   │                       POST/GET/DELETE /departments/{id}/officers
    │   │   ├── types.ts         ← Department, DepartmentOfficer, CreateDepartmentRequest
    │   │   ├── schemas.ts       ← departmentSchema, addOfficerSchema (Zod)
    │   │   ├── hooks/
    │   │   │   ├── useDepartments.ts
    │   │   │   └── useDepartmentDetail.ts
    │   │   ├── components/
    │   │   │   ├── DepartmentCard.tsx       ← grid card with icon, KPIs, link
    │   │   │   ├── DepartmentForm.tsx        ← create/edit form (shared for both modes)
    │   │   │   ├── OfficerRosterTable.tsx   ← table with deactivate action
    │   │   │   └── AddOfficerPanel.tsx      ← slide-panel for creating officer account
    │   │   └── pages/
    │   │       ├── DepartmentListPage.tsx
    │   │       ├── DepartmentDetailPage.tsx   ← tabs: Overview | Officers | Performance
    │   │       └── CreateEditDepartmentPage.tsx
    │   │
    │   ├───reports/
    │   │   ├── api.ts           ← POST/GET /reports | GET /reports/{id}/export
    │   │   │                       POST/GET/PATCH/DELETE /report-schedules
    │   │   │                       GET /dashboards/kpi
    │   │   ├── types.ts         ← Report, ReportSchedule, KpiData, ReportType, ExportFormat
    │   │   ├── schemas.ts       ← generateReportSchema, scheduleSchema (Zod)
    │   │   ├── hooks/
    │   │   │   ├── useReports.ts
    │   │   │   └── useKpiDashboard.ts
    │   │   ├── components/
    │   │   │   ├── KpiSummaryRow.tsx       ← row of 4 StatCards (total, resolved, avg, overdue)
    │   │   │   ├── ReportForm.tsx          ← type + period + format selectors
    │   │   │   ├── ReportHistoryTable.tsx
    │   │   │   └── ScheduleCard.tsx        ← schedule card with enabled toggle + edit/delete
    │   │   └── pages/
    │   │       ├── AnalyticsDashboardPage.tsx   ← KPI + Recharts (bar, line, pie, donut)
    │   │       ├── GenerateReportPage.tsx        ← form + history table on one page
    │   │       └── ReportSchedulesPage.tsx
    │   │
    │   ├───escalations/
    │   │   ├── api.ts           ← POST/GET/PATCH /sla-policies
    │   │   │                       GET /sla-policies/{id}/overdue-complaints
    │   │   │                       GET /sla-policies/{id}/chronic-complaints
    │   │   ├── types.ts         ← SLAPolicy, OverdueComplaint, ChronicIssue
    │   │   ├── schemas.ts       ← slaPolicySchema (Zod)
    │   │   ├── hooks/
    │   │   │   └── useEscalations.ts
    │   │   ├── components/
    │   │   │   ├── SLAPolicyTable.tsx
    │   │   │   ├── SLAPolicyFormModal.tsx   ← create/edit modal
    │   │   │   ├── OverdueTable.tsx         ← color-coded days-breached column
    │   │   │   └── ChronicIssueCard.tsx     ← card with "Flag for Tender" action
    │   │   └── pages/
    │   │       ├── SLAPolicyPage.tsx
    │   │       └── EscalationMonitorPage.tsx  ← two tabs: Overdue | Chronic
    │   │
    │   └───notifications/
    │       ├── api.ts           ← GET /notifications | PATCH /notifications/{id}/read
    │       │                       PATCH /notifications/read-all
    │       ├── types.ts         ← Notification, NotificationEventType
    │       ├── hooks/
    │       │   └── useNotifications.ts   ← polls unread count, marks read
    │       └── components/
    │           ├── NotificationPanel.tsx   ← slide-down/dropdown panel for TopNavbar bell
    │           └── NotificationItem.tsx    ← single notification row with event icon
    │
    ├───mocks/                   ─────────────────────────────────────────────────
    │   │                        MSW v2 mock handlers — the entire "mock API" for Milestone 2.
    │   │                        Mirrors every endpoint in 05_List_of_APIs_with_Interface/.
    │   │                        To switch to real API: remove startWorker() call in main.tsx.
    │   │
    │   ├── browser.ts           ← MSW setupWorker() — used in dev
    │   ├── server.ts            ← MSW setupServer() — used in tests
    │   ├── index.ts             ← aggregates all handlers into one array
    │   │
    │   ├───handlers/            ← One file per API domain (mirrors API catalogue files)
    │   │   ├── auth.handlers.ts          ← login, logout, forgot/reset password
    │   │   ├── users.handlers.ts         ← register, get/update profile, change password
    │   │   ├── complaints.handlers.ts    ← CRUD + history + reopen
    │   │   ├── assignments.handlers.ts   ← assign, reassign, delete assignment
    │   │   ├── work-orders.handlers.ts   ← create WO, progress update, batches,
    │   │   │                                completion proof, verify, return, close
    │   │   ├── departments.handlers.ts   ← CRUD departments + officer management
    │   │   ├── reports.handlers.ts       ← generate, list, export, schedules, KPI dashboard
    │   │   ├── escalations.handlers.ts   ← SLA policies, overdue, chronic
    │   │   └── notifications.handlers.ts ← list, mark-read, mark-all-read
    │   │
    │   └───data/                ← Static fixture data used by handlers
    │       ├── complaints.data.ts    ← 20 sample complaints in various statuses
    │       ├── users.data.ts         ← sample users per role (citizen, officer, exec, analyst)
    │       ├── departments.data.ts   ← BBMP Roads, BWSSB, BESCOM, etc.
    │       ├── work-orders.data.ts
    │       └── notifications.data.ts
    │
    ├───styles/
    │   └── globals.css          ← Tailwind directives + any global overrides
    │
    ├───test-utils/              ─────────────────────────────────────────────────
    │   ├── render-with-providers.tsx  ← wraps component with Router + QueryClient + AuthContext
    │   ├── mock-users.ts              ← pre-built user objects per role for tests
    │   └── msw-handlers.ts            ← re-exports mocks/server.ts for test use
    │
    └───tests/
        └───integration/
            ├── auth-flow.test.tsx              ← login → dashboard → logout
            ├── complaint-submission.test.tsx   ← submit → confirmation
            └── work-order-flow.test.tsx        ← create WO → proof → verify → close
```

---

## Key Architecture Decisions Explained

### 1. Role-based Sidebar — No Duplication

```ts
// config/navigation.ts
import { UserRole } from '@/types/enums'

export interface NavItem {
  label: string
  icon: string          // Material Symbol name
  to: string
  badge?: 'notifications' | 'count'  // optional dynamic badge
}

export const NAV_CONFIG: Record<UserRole, NavItem[]> = {
  CITIZEN: [
    { label: 'Dashboard',        icon: 'home',        to: '/dashboard' },
    { label: 'My Complaints',    icon: 'list_alt',    to: '/complaints' },
    { label: 'Track Complaint',  icon: 'travel_explore', to: '/track' },
    { label: 'Notifications',    icon: 'notifications', to: '/notifications', badge: 'notifications' },
    { label: 'Profile',          icon: 'person',      to: '/profile' },
  ],
  DEPARTMENT_OFFICER: [
    { label: 'Dashboard',        icon: 'dashboard',   to: '/dashboard' },
    { label: 'Complaints',       icon: 'list_alt',    to: '/complaints' },
    { label: 'Work Orders',      icon: 'construction',to: '/work-orders' },
    { label: 'Notifications',    icon: 'notifications', to: '/notifications', badge: 'notifications' },
    { label: 'Profile',          icon: 'person',      to: '/profile' },
  ],
  EXECUTION_PROVIDER: [
    { label: 'Dashboard',        icon: 'dashboard',   to: '/dashboard' },
    { label: 'My Work Orders',   icon: 'handyman',    to: '/work-orders' },
    { label: 'Completed',        icon: 'check_circle',to: '/work-orders/completed' },
    { label: 'Notifications',    icon: 'notifications', to: '/notifications', badge: 'notifications' },
    { label: 'Profile',          icon: 'person',      to: '/profile' },
  ],
  GOVERNMENT_ANALYST: [
    { label: 'Analytics',        icon: 'analytics',   to: '/analytics' },
    { label: 'Complaints',       icon: 'list_alt',    to: '/complaints' },
    { label: 'Departments',      icon: 'corporate_fare', to: '/departments' },
    { label: 'Reports',          icon: 'summarize',   to: '/reports' },
    { label: 'Escalations',      icon: 'warning',     to: '/escalations' },
    { label: 'SLA Policies',     icon: 'policy',      to: '/sla-policies' },
    { label: 'Notifications',    icon: 'notifications', to: '/notifications', badge: 'notifications' },
    { label: 'Profile',          icon: 'person',      to: '/profile' },
  ],
}
```

```tsx
// layouts/AppSidebar.tsx  — reads role, renders from config. One component for all roles.
const { user } = useAuth()
const navItems = NAV_CONFIG[user.role]
return <nav>{navItems.map(item => <NavLink key={item.to} .../>)}</nav>
```

---

### 2. Theme — Single Source of Truth

```ts
// theme/colors.ts
export const colors = {
  primary:   '#004ac6',
  'primary-container': '#2563eb',
  'on-primary': '#ffffff',
  // ... all tokens from DESIGN.md
  status: {
    submitted:  { bg: '#FFF7ED', text: '#C2410C' },
    in_progress:{ bg: '#EFF6FF', text: '#1D4ED8' },
    resolved:   { bg: '#F0FDF4', text: '#15803D' },
    closed:     { bg: '#F9FAFB', text: '#6B7280' },
    rejected:   { bg: '#FEF2F2', text: '#B91C1C' },
  },
  priority: {
    LOW:      '#22C55E',
    MEDIUM:   '#EAB308',
    HIGH:     '#F97316',
    CRITICAL: '#EF4444',
  },
} as const

// theme/tailwind-preset.ts
import { colors } from './colors'
import { spacing } from './spacing'
import { typography } from './typography'
import { radius } from './radius'
import { shadows } from './shadows'

export const civicSaathiPreset = {
  theme: { extend: { colors, spacing, fontFamily: typography.fontFamily,
                     borderRadius: radius, boxShadow: shadows } }
}

// tailwind.config.ts
import { civicSaathiPreset } from './src/theme/tailwind-preset'
export default { presets: [civicSaathiPreset], content: ['./src/**/*.{ts,tsx}'] }
```

---

### 3. MSW Mock — Swap to Real API in One Line

```ts
// src/main.tsx
async function enableMocking() {
  if (import.meta.env.DEV) {
    const { worker } = await import('./mocks/browser')
    return worker.start({ onUnhandledRequest: 'bypass' })
  }
}

enableMocking().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(<App />)
})
// To use real API: just comment out the enableMocking() call.
```

---

### 4. Module API Pattern (consistent across all modules)

```ts
// modules/complaints/api.ts
import { apiClient } from '@/lib/api-client'
import type { Complaint, ComplaintFilters, PaginatedResponse } from './types'

export const complaintsApi = {
  list: (filters: ComplaintFilters) =>
    apiClient.get<PaginatedResponse<Complaint>>('/complaints', { params: filters }),

  getById: (id: number) =>
    apiClient.get<Complaint>(`/complaints/${id}`),

  create: (data: CreateComplaintRequest) =>
    apiClient.post<Complaint>('/complaints', data),

  update: (id: number, data: Partial<Complaint>) =>
    apiClient.patch<Complaint>(`/complaints/${id}`, data),

  getHistory: (id: number) =>
    apiClient.get(`/complaints/${id}/history`),
}
```

---

## Package Dependencies

```json
{
  "dependencies": {
    "react": "^18",
    "react-dom": "^18",
    "react-router-dom": "^6",
    "@tanstack/react-query": "^5",
    "react-hook-form": "^7",
    "zod": "^3",
    "@hookform/resolvers": "^3",
    "recharts": "^2",
    "axios": "^1",
    "clsx": "^2",
    "tailwind-merge": "^2",
    "sonner": "^1"        ← toast notifications
  },
  "devDependencies": {
    "typescript": "^5",
    "vite": "^5",
    "@vitejs/plugin-react": "^4",
    "tailwindcss": "^3",
    "msw": "^2",
    "vitest": "^1",
    "@testing-library/react": "^14",
    "@testing-library/user-event": "^14"
  }
}
```

---

## Page → Module Mapping (for router.tsx)

| URL Path | Page Component | Module | Roles Allowed |
|---|---|---|---|
| `/login` | `auth/pages/LoginPage` | auth | Public |
| `/register` | `auth/pages/RegisterPage` | auth | Public |
| `/forgot-password` | `auth/pages/ForgotPasswordPage` | auth | Public |
| `/reset-password` | `auth/pages/ResetPasswordPage` | auth | Public |
| `/set-password` | `auth/pages/FirstLoginPasswordPage` | auth | Officer |
| `/track` | `complaints/pages/PublicTrackerPage` | complaints | Public |
| `/dashboard` | `complaints/pages/CitizenDashboardPage` | complaints | CITIZEN |
| `/dashboard` | `work-orders/pages/OfficerDashboardPage` | work-orders | DEPT_OFFICER |
| `/dashboard` | `work-orders/pages/ExecProviderDashboardPage` | work-orders | EXEC_PROVIDER |
| `/analytics` | `reports/pages/AnalyticsDashboardPage` | reports | ANALYST |
| `/complaints` | `complaints/pages/ComplaintListPage` | complaints | OFFICER, ANALYST |
| `/complaints/new` | `complaints/pages/SubmitComplaintPage` | complaints | CITIZEN |
| `/complaints/:id` | `complaints/pages/ComplaintDetailPage` | complaints | CITIZEN |
| `/complaints/:id/review` | `work-orders/pages/ReviewComplaintPage` | work-orders | OFFICER |
| `/work-orders` | `work-orders/pages/WorkOrderListPage` | work-orders | OFFICER |
| `/work-orders/new` | `work-orders/pages/CreateWorkOrderPage` | work-orders | OFFICER |
| `/work-orders/:id/verify` | `work-orders/pages/VerificationReviewPage` | work-orders | OFFICER |
| `/work-orders/:id` | `work-orders/pages/WorkOrderDetailExecPage` | work-orders | EXEC_PROVIDER |
| `/work-orders/:id/proof` | `work-orders/pages/UploadCompletionProofPage` | work-orders | EXEC_PROVIDER |
| `/work-orders/batches` | `work-orders/pages/WorkOrderBatchPage` | work-orders | OFFICER |
| `/departments` | `departments/pages/DepartmentListPage` | departments | ANALYST |
| `/departments/new` | `departments/pages/CreateEditDepartmentPage` | departments | ANALYST |
| `/departments/:id` | `departments/pages/DepartmentDetailPage` | departments | ANALYST, OFFICER |
| `/reports` | `reports/pages/GenerateReportPage` | reports | ANALYST, OFFICER |
| `/report-schedules` | `reports/pages/ReportSchedulesPage` | reports | ANALYST |
| `/sla-policies` | `escalations/pages/SLAPolicyPage` | escalations | ANALYST |
| `/escalations` | `escalations/pages/EscalationMonitorPage` | escalations | ANALYST |
| `/profile` | `profile/pages/UserProfilePage` | profile | All |
| `*` | Error pages | shared | All |


----------------------------------------------------------------------------------------


## What was created in frontend_code

  ###  Root config files

  package.json · tsconfig.json · vite.config.ts · tailwind.config.ts · index.html ·
  .env.development — all pre-configured and ready.

  ### src/theme/ — Design tokens

  colors.ts has all 30+ CivicSaathi color tokens including status/priority color maps.
  tailwind-preset.ts exports them to Tailwind. No hex code will ever be hardcoded in a
  component.

  ###  src/config/ — Fully written

  • navigation.ts → NAV_CONFIG object with all 4 roles' sidebar items defined. AppSidebar reads
  this — zero per-role duplication.
  • routes.ts → All route paths as constants
  • api-endpoints.ts → Placeholder for API path constants

  ###  src/layouts/ — Fully working skeletons

  AppShell, AppSidebar, TopNavbar, PublicLayout, RoleGuard — all with real logic. The sidebar
  renders the correct nav items based on the logged-in user's role automatically.

  ###  src/modules/ — 9 feature modules

  auth, profile, complaints, assignments, work-orders, departments, reports, escalations,
  notifications — each with api.ts, types.ts, schemas.ts, hooks/, components/, pages/ stubs.

  ###  src/mocks/ — MSW wired up

  browser.ts, server.ts, index.ts all connected. 9 handler files + 5 data fixture files ready
  to fill in.

  ###  Next step

  Run npm install in frontend_code/ to install all dependencies, then npm run dev to start.
