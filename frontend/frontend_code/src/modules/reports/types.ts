import type { ExportFormat, PriorityLevel, ReportType } from "@/types/enums";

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
  priority: PriorityLevel;
  count:    number;
  pct:      number;
}

export type ReportStatus = "READY" | "GENERATING" | "FAILED";

/** POST /reports response · GET /reports/{reportId} · one row of GET /reports. */
export interface ReportSummary {
  reportId:     number;
  reportType:   ReportType;
  timePeriod:   string;
  exportFormat: ExportFormat;
  status:       ReportStatus;
  generatedAt:  string;
  downloadUrl:  string | null;
  departmentId?: number;
}

export interface ReportResponseBackend {
  reportId: number;
  reportType: ReportType;
  timePeriod?: string;
  exportFormat?: ExportFormat;
  generatedAt: string;
  downloadUrl?: string | null;
}

/** POST /reports request body. */
export interface GenerateReportRequest {
  reportType:    ReportType;
  timePeriod:    string;
  exportFormat:  ExportFormat;
  departmentId?: number;
}

/** GET /reports query params. */
export interface ReportHistoryFilters {
  reportType?:   ReportType;
  departmentId?: number;
  dateFrom?:     string;
  dateTo?:       string;
  page?:         number;
  pageSize?:     number;
}

export interface ReportHistoryResult {
  data: ReportSummary[];
  meta: { page: number; pageSize: number; total: number };
}

/** Minimal department option for the Reports filter bar — mirrors DepartmentPerformance's identity fields. */
export interface DepartmentOption {
  departmentId: number;
  name:         string;
}
