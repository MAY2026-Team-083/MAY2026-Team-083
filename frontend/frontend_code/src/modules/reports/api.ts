import { apiClient } from "@/lib/api-client";
import type {
  AnalyticsKpiSummary,
  CategoryDistributionSlice,
  ComplaintTrendPoint,
  DepartmentOption,
  DepartmentPerformance,
  GenerateReportRequest,
  PriorityDistributionSlice,
  ReportHistoryFilters,
  ReportHistoryResult,
  ReportSummary,
  ResolutionTrendPoint,
} from "./types";

export const reportsApi = {
  kpiSummary: () =>
    apiClient.get<AnalyticsKpiSummary>("/dashboards/kpi").then((res) => res.data),

  complaintTrends: () =>
    apiClient.get<ComplaintTrendPoint[]>("/analytics/complaint-trends").then((res) => res.data),

  resolutionTrends: () =>
    apiClient.get<ResolutionTrendPoint[]>("/analytics/resolution-trends").then((res) => res.data),

  departmentPerformance: () =>
    apiClient.get<DepartmentPerformance[]>("/analytics/department-performance").then((res) => res.data),

  categoryDistribution: () =>
    apiClient.get<CategoryDistributionSlice[]>("/analytics/category-distribution").then((res) => res.data),

  priorityDistribution: () =>
    apiClient.get<PriorityDistributionSlice[]>("/analytics/priority-distribution").then((res) => res.data),

  generateReport: (body: GenerateReportRequest) =>
    apiClient.post<ReportSummary>("/reports", body).then((res) => res.data),

  reportHistory: (filters: ReportHistoryFilters) =>
    apiClient.get<ReportHistoryResult>("/reports", { params: filters }).then((res) => res.data),

  departmentOptions: () =>
    apiClient.get<DepartmentOption[]>("/departments/options").then((res) => res.data),
};
