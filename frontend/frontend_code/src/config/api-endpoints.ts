/**
 * All API URL path constants.
 * Mirrors 05_List_of_APIs_with_Interface/ specification.
 */

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",
    LOGOUT: "/auth/logout",
    REFRESH: "/auth/token/refresh",
    FORGOT_PASSWORD: "/auth/password/forgot",
    RESET_PASSWORD: "/auth/password/reset",
  },
  USERS: {
    ME: "/users/me",
    UPDATE: (id: number | string) => `/users/${id}`,
    CHANGE_PASSWORD: (id: number | string) => `/users/${id}/password`,
  },
  COMPLAINTS: {
    LIST: "/complaints",
    CREATE: "/complaints",
    DETAIL: (id: number | string) => `/complaints/${id}`,
    UPDATE: (id: number | string) => `/complaints/${id}`,
    HISTORY: (id: number | string) => `/complaints/${id}/history`,
    ASSIGNMENTS: (id: number | string) => `/complaints/${id}/assignments`,
    REOPEN: (id: number | string) => `/complaints/${id}/reopen`,
    CLOSE: (id: number | string) => `/complaints/${id}/close`,
  },
  ASSIGNMENTS: {
    CREATE: (complaintId: number | string) => `/complaints/${complaintId}/assignments`,
    UPDATE: (id: number | string) => `/assignments/${id}`,
    DELETE: (id: number | string) => `/assignments/${id}`,
    CREATE_WORK_ORDER: (assignmentId: number | string) => `/assignments/${assignmentId}/work-orders`,
  },
  WORK_ORDERS: {
    LIST: "/work-orders",
    DETAIL: (id: number | string) => `/work-orders/${id}`,
    UPDATE: (id: number | string) => `/work-orders/${id}`,
    VERIFY: (id: number | string) => `/work-orders/${id}/verify`,
    COMPLETION_PROOF: (id: number | string) => `/work-orders/${id}/completion-proof`,
    BATCHES: "/work-order-batches",
    BATCH_DETAIL: (id: number | string) => `/work-order-batches/${id}`,
  },
  DEPARTMENTS: {
    LIST: "/departments",
    CREATE: "/departments",
    DETAIL: (id: number | string) => `/departments/${id}`,
    UPDATE: (id: number | string) => `/departments/${id}`,
    OFFICERS: (id: number | string) => `/departments/${id}/officers`,
    REMOVE_OFFICER: (deptId: number | string, officerId: number | string) => `/departments/${deptId}/officers/${officerId}`,
  },
  REPORTS: {
    GENERATE: "/reports",
    LIST: "/reports",
    EXPORT: (id: number | string) => `/reports/${id}/export`,
    SCHEDULES: "/report-schedules",
    SCHEDULE_DETAIL: (id: number | string) => `/report-schedules/${id}`,
    KPI: "/dashboards/kpi",
  },
  ESCALATIONS: {
    POLICIES: "/sla-policies",
    POLICY_DETAIL: (id: number | string) => `/sla-policies/${id}`,
    OVERDUE: (policyId: number | string) => `/sla-policies/${policyId}/overdue-complaints`,
    CHRONIC: (policyId: number | string) => `/sla-policies/${policyId}/chronic-complaints`,
    KPI: "/escalations/kpi-summary",
  },
  NOTIFICATIONS: {
    LIST: "/notifications",
    MARK_READ: (id: number | string) => `/notifications/${id}/read`,
    MARK_ALL_READ: "/notifications/read-all",
  },
} as const;
