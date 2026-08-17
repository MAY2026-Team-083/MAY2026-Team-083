import type { ExportFormat, PriorityLevel, ReportType } from "@/types/enums";

/** GET /dashboards/kpi (see 11-reporting-analytics-apis.md) — Analytics page KPI row. */
export interface AnalyticsKpiSummary {
  totalComplaints: number;
  resolvedThisPeriod: number;
  avgResolutionDays?: number | null;
  overdueCount: number;
  byCategory?: Array<{ categoryId: number; count: number }>;
}

export interface AnalyticsKpiSummaryUI extends AnalyticsKpiSummary {
  resolutionRatePct?: number;
  resolutionRateTrend?: string;
  avgResolutionTrend?: string;
  overdueTrend?: string;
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
  reportId: number;
  reportType: ReportType;
  timePeriod?: string | null;
  exportFormat?: ExportFormat | null;
  generatedAt: string;
  downloadUrl?: string | null;
}

export interface ReportSummaryUI extends ReportSummary {
  status?: ReportStatus;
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

export interface CreateReportScheduleRequest {
  reportId: number;
  frequency: string;
  enabled?: boolean;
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

export interface DepartmentOption {
  departmentId: number;
  departmentName: string;
  description?: string | null;
  email?: string | null;
  contactNumber?: string | null;
}
