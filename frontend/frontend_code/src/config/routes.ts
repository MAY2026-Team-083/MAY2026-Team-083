// Centralised route path constants. Import ROUTES.X instead of hardcoding strings.
export const ROUTES = {
  // Public
  LANDING:          "/",
  LOGIN:            "/login",
  REGISTER:         "/register",
  FORGOT_PASSWORD:  "/forgot-password",
  RESET_PASSWORD:   "/reset-password",
  SET_PASSWORD:     "/set-password",
  TRACK_COMPLAINT:  "/track",
  TERMS:            "/terms",
  PRIVACY:          "/privacy",
  EXEC_AGREEMENT:   "/execution-provider/agreement",
  EXEC_COMPLIANCE:  "/execution-provider/compliance",

  // Shared (authenticated)
  PROFILE:          "/profile",
  NOTIFICATIONS:    "/notifications",

  // Citizen
  CITIZEN_DASHBOARD: "/dashboard",
  SUBMIT_COMPLAINT:  "/complaints/new",
  COMPLAINT_DETAIL:  "/complaints/:id",

  // Officer
  OFFICER_DASHBOARD:   "/dashboard",
  COMPLAINT_LIST:      "/complaints",
  REVIEW_COMPLAINT:    "/complaints/:id/review",
  WORK_ORDER_LIST:     "/work-orders",
  CREATE_WORK_ORDER:   "/work-orders/new",
  VERIFY_WORK_ORDER:   "/work-orders/:id/verify",
  WORK_ORDER_BATCHES:  "/work-orders/batches",

  // Execution Provider / Vendor
  EXEC_DASHBOARD:      "/dashboard",
  VENDOR_DASHBOARD:    "/vendor/dashboard",
  WORK_ORDER_DETAIL:   "/work-orders/:id",
  UPLOAD_PROOF:        "/work-orders/:id/proof",

  // Analyst
  ANALYTICS:           "/analytics",
  DEPARTMENTS:         "/departments",
  DEPARTMENT_DETAIL:   "/departments/:id",
  CREATE_DEPARTMENT:   "/departments/new",
  REPORTS:             "/reports",
  REPORT_SCHEDULES:    "/report-schedules",
  SLA_POLICIES:        "/sla-policies",
  ESCALATIONS:         "/escalations",
  TENDERS:             "/tenders",
  TENDER_DETAIL:       "/tenders/:id",
  PROJECTS:            "/projects",
  PROJECT_DETAIL:      "/projects/:id",
} as const;
