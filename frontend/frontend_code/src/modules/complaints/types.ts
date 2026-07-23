import type { ComplaintStatus, Priority } from "@/types/enums";

/** Row shape returned by GET /complaints — used by dashboard recent-complaint tables. */
export interface ComplaintListItem {
  complaintId:  number;
  docketNumber: string;
  category:     string;
  location:     string;
  ward:         string;
  status:       ComplaintStatus;
  priority:     Priority;
  updatedAt:    string;
}

/** GET /complaints/dashboard-summary — powers the Overview KPI row on the citizen dashboard. */
export interface ComplaintDashboardSummary {
  total:             number;
  resolved:          number;
  inProgress:        number;
  pending:           number;
  newThisMonth:      number;
  resolutionRatePct: number;
  avgResolutionDays: number;
}

/** GET /complaints/officer-dashboard-summary — powers the Overview KPI row on the officer "Department Overview" dashboard. */
export interface OfficerDashboardSummary {
  pendingComplaints: number;
  pendingTrend:      string;
  overdueSla:        number;
  avgResolutionDays: number;
  deptWorkloadPct:   number;
}
