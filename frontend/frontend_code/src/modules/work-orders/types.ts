import type { Priority, WorkStatus } from "@/types/enums";

/** Row shape returned by GET /work-orders — used by dashboard recent-work-order tables. */
export interface WorkOrderListItem {
  workOrderId:  number;
  orderNumber:  string;
  title:        string;
  location:     string;
  priority:     Priority;
  status:       WorkStatus;
  deadline:     string;
  assignedTo?:  string;
}

/** GET /work-orders/dashboard-summary — powers the Overview KPI row on officer + exec-provider dashboards. */
export interface WorkOrderDashboardSummary {
  assigned:          number;
  dueToday:          number;
  overdue:           number;
  completedThisWeek: number;
  efficiencyPct:     number;
}
