import { useQuery } from "@tanstack/react-query";
import { reportsApi } from "../api";

export function useAnalyticsKpiSummary(params?: { departmentId?: number; dateFrom?: string; dateTo?: string }) {
  return useQuery({
    queryKey: ["reports", "kpi-summary", params],
    queryFn: () => reportsApi.kpiSummary(params),
  });
}

export function useComplaintTrends() {
  return useQuery({
    queryKey: ["reports", "complaint-trends"],
    queryFn:  reportsApi.complaintTrends,
  });
}

export function useResolutionTrends() {
  return useQuery({
    queryKey: ["reports", "resolution-trends"],
    queryFn:  reportsApi.resolutionTrends,
  });
}

export function useDepartmentPerformance() {
  return useQuery({
    queryKey: ["reports", "department-performance"],
    queryFn:  reportsApi.departmentPerformance,
  });
}

export function useCategoryDistribution() {
  return useQuery({
    queryKey: ["reports", "category-distribution"],
    queryFn:  reportsApi.categoryDistribution,
  });
}

export function usePriorityDistribution() {
  return useQuery({
    queryKey: ["reports", "priority-distribution"],
    queryFn:  reportsApi.priorityDistribution,
  });
}
