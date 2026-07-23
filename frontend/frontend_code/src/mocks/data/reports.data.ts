import { ExportFormat, Priority, ReportType } from "@/types/enums";
import type {
  AnalyticsKpiSummary,
  CategoryDistributionSlice,
  ComplaintTrendPoint,
  DepartmentOption,
  DepartmentPerformance,
  PriorityDistributionSlice,
  ReportSummary,
  ResolutionTrendPoint,
} from "@/modules/reports/types";

export const mockAnalyticsKpiSummary: AnalyticsKpiSummary = {
  totalComplaints:     1345,
  resolvedThisPeriod:  890,
  resolutionRatePct:   66.2,
  resolutionRateTrend: "+12% vs last period",
  avgResolutionDays:   4.2,
  avgResolutionTrend:  "-0.3d vs last period",
  overdueCount:        23,
  overdueTrend:        "Action required",
};

export const mockComplaintTrends: ComplaintTrendPoint[] = [
  { period: "Jan", count: 180 },
  { period: "Feb", count: 145 },
  { period: "Mar", count: 240 },
  { period: "Apr", count: 165 },
  { period: "May", count: 210 },
  { period: "Jun", count: 260 },
];

export const mockResolutionTrends: ResolutionTrendPoint[] = [
  { period: "Jan", avgResolutionDays: 5.4 },
  { period: "Feb", avgResolutionDays: 5.1 },
  { period: "Mar", avgResolutionDays: 4.8 },
  { period: "Apr", avgResolutionDays: 4.6 },
  { period: "May", avgResolutionDays: 4.3 },
  { period: "Jun", avgResolutionDays: 4.2 },
];

export const mockDepartmentPerformance: DepartmentPerformance[] = [
  { departmentId: 1, name: "Water Supply",     resolvedPct: 98, mttrHours: 8.2,  status: "ON_TARGET" },
  { departmentId: 2, name: "Waste Management", resolvedPct: 72, mttrHours: 22.5, status: "EXCEEDS_LIMIT" },
  { departmentId: 3, name: "Road Maintenance", resolvedPct: 85, mttrHours: 14.1, status: "WARNING" },
  { departmentId: 4, name: "Street Lighting",  resolvedPct: 94, mttrHours: 10.4, status: "ON_TARGET" },
];

export const mockCategoryDistribution: CategoryDistributionSlice[] = [
  { category: "Waste Management",  count: 565, pct: 42 },
  { category: "Water Supply",      count: 202, pct: 15 },
  { category: "Roads & Potholes",  count: 377, pct: 28 },
  { category: "Street Lighting",   count: 201, pct: 15 },
];

export const mockPriorityDistribution: PriorityDistributionSlice[] = [
  { priority: Priority.LOW,      count: 404, pct: 30 },
  { priority: Priority.MEDIUM,   count: 471, pct: 35 },
  { priority: Priority.HIGH,     count: 336, pct: 25 },
  { priority: Priority.CRITICAL, count: 134, pct: 10 },
];

export const mockDepartmentOptions: DepartmentOption[] = [
  { departmentId: 1, name: "Water Supply" },
  { departmentId: 2, name: "Waste Management" },
  { departmentId: 3, name: "Road Maintenance" },
  { departmentId: 4, name: "Street Lighting" },
];

// In-memory report history — POST /reports appends to this, GET /reports filters/paginates it.
export const mockReportHistory: ReportSummary[] = [
  { reportId: 55, reportType: ReportType.DEPARTMENT_PERFORMANCE, timePeriod: "2026-Q2", exportFormat: ExportFormat.PDF,   status: "READY",      generatedAt: "2026-07-15T14:30:00Z", downloadUrl: "#", departmentId: 1 },
  { reportId: 54, reportType: ReportType.RESOLUTION_TIME_TRENDS, timePeriod: "2026-Q1", exportFormat: ExportFormat.PDF,   status: "READY",      generatedAt: "2026-07-02T11:45:00Z", downloadUrl: "#" },
  { reportId: 53, reportType: ReportType.SLA_COMPLIANCE,         timePeriod: "2025-Annual", exportFormat: ExportFormat.EXCEL, status: "READY",  generatedAt: "2026-06-30T18:20:00Z", downloadUrl: "#" },
  { reportId: 52, reportType: ReportType.WARD_ANALYSIS,          timePeriod: "2026-07", exportFormat: ExportFormat.EXCEL, status: "GENERATING", generatedAt: "2026-07-16T09:12:00Z", downloadUrl: null },
  { reportId: 51, reportType: ReportType.CATEGORY_BREAKDOWN,     timePeriod: "2026-06", exportFormat: ExportFormat.PDF,   status: "READY",      generatedAt: "2026-06-28T09:05:00Z", downloadUrl: "#", departmentId: 2 },
  { reportId: 50, reportType: ReportType.COMPLAINT_VOLUME,       timePeriod: "2026-06", exportFormat: ExportFormat.PDF,   status: "READY",      generatedAt: "2026-06-25T16:40:00Z", downloadUrl: "#" },
  { reportId: 49, reportType: ReportType.OFFICER_WORKLOAD,       timePeriod: "2026-Q2", exportFormat: ExportFormat.EXCEL, status: "FAILED",     generatedAt: "2026-06-20T08:15:00Z", downloadUrl: null, departmentId: 3 },
  { reportId: 48, reportType: ReportType.OVERDUE_SUMMARY,        timePeriod: "2026-06", exportFormat: ExportFormat.PDF,   status: "READY",      generatedAt: "2026-06-18T13:00:00Z", downloadUrl: "#" },
  { reportId: 47, reportType: ReportType.DEPARTMENT_PERFORMANCE, timePeriod: "2026-Q1", exportFormat: ExportFormat.PDF,   status: "READY",      generatedAt: "2026-04-10T10:30:00Z", downloadUrl: "#", departmentId: 4 },
  { reportId: 46, reportType: ReportType.RESOLUTION_TIME_TRENDS, timePeriod: "2025-Q4", exportFormat: ExportFormat.EXCEL, status: "READY",      generatedAt: "2026-01-05T12:00:00Z", downloadUrl: "#" },
];
