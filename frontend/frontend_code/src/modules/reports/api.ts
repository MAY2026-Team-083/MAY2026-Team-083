import { apiClient } from "@/lib/api-client";
import type {
  AnalyticsKpiSummary,
  CategoryDistributionSlice,
  ComplaintTrendPoint,
  DepartmentPerformance,
  PriorityDistributionSlice,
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
};
