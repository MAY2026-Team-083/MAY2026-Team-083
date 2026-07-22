import type { Priority } from "@/types/enums";

/** GET /dashboards/kpi (see 11-reporting-analytics-apis.md) — Analytics page KPI row. */
export interface AnalyticsKpiSummary {
  totalComplaints:     number;
  resolvedThisPeriod:  number;
  resolutionRatePct:   number;
  resolutionRateTrend: string;
  avgResolutionDays:   number;
  avgResolutionTrend:  string;
  overdueCount:        number;
  overdueTrend:        string;
}

/** GET /analytics/complaint-trends — Complaint Volume Trends line chart. */
export interface ComplaintTrendPoint {
  period: string;
  count:  number;
}

/** GET /analytics/resolution-trends — ReportType.RESOLUTION_TIME_TRENDS. */
export interface ResolutionTrendPoint {
  period:            string;
  avgResolutionDays: number;
}

export type DepartmentPerformanceStatus = "ON_TARGET" | "WARNING" | "EXCEEDS_LIMIT";

/** GET /analytics/department-performance — ReportType.DEPARTMENT_PERFORMANCE. */
export interface DepartmentPerformance {
  departmentId: number;
  name:         string;
  resolvedPct:  number;
  mttrHours:    number;
  status:       DepartmentPerformanceStatus;
}

/** GET /analytics/category-distribution — ReportType.CATEGORY_BREAKDOWN / byCategory. */
export interface CategoryDistributionSlice {
  category: string;
  count:    number;
  pct:      number;
}

/** GET /analytics/priority-distribution — breakdown by Priority. */
export interface PriorityDistributionSlice {
  priority: Priority;
  count:    number;
  pct:      number;
}
