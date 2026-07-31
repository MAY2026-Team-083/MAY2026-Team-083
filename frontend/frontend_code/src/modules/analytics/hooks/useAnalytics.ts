// ─────────────────────────────────────────────────────────────────────────────
// Analytics Data Hooks — React Query hooks for all BI endpoints
// ─────────────────────────────────────────────────────────────────────────────
import { useQuery } from "@tanstack/react-query";
import { analyticsApi } from "../api/analytics.api";
import type { AnalyticsFilters } from "../types/analytics.types";

/** Shared staleTime so we don't blast the mock API on every render */
const STALE_5MIN = 5 * 60 * 1_000;
const STALE_1MIN = 60 * 1_000;

export function useAnalyticsKpis(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "kpis", filters],
    queryFn: () => analyticsApi.kpis(filters),
    staleTime: STALE_1MIN,
  });
}

export function useComplaintVolume(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "complaint-volume", filters],
    queryFn: () => analyticsApi.complaintVolume(filters),
    staleTime: STALE_5MIN,
  });
}

export function useCategoryDistribution(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "categories", filters],
    queryFn: () => analyticsApi.categories(filters),
    staleTime: STALE_5MIN,
  });
}

export function useDepartmentPerformance(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "departments", filters],
    queryFn: () => analyticsApi.departments(filters),
    staleTime: STALE_5MIN,
  });
}

export function useVendorLeaderboard(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "vendors", filters],
    queryFn: () => analyticsApi.vendors(filters),
    staleTime: STALE_5MIN,
  });
}

export function useWardHeatmap(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "wards", filters],
    queryFn: () => analyticsApi.wards(filters),
    staleTime: STALE_5MIN,
  });
}

export function useSlaGauge(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "sla", filters],
    queryFn: () => analyticsApi.sla(filters),
    staleTime: STALE_5MIN,
  });
}

export function useResolutionTrend(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "resolution-trend", filters],
    queryFn: () => analyticsApi.resolutionTrend(filters),
    staleTime: STALE_5MIN,
  });
}

export function useEscalationTrend(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "escalations", filters],
    queryFn: () => analyticsApi.escalations(filters),
    staleTime: STALE_5MIN,
  });
}

export function useAiInsights(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "insights", filters],
    queryFn: () => analyticsApi.insights(filters),
    staleTime: STALE_1MIN,
  });
}

export function useBudgetAnalytics(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "budget", filters],
    queryFn: () => analyticsApi.budget(filters),
    staleTime: STALE_5MIN,
  });
}

export function useRevenueAnalytics(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "revenue", filters],
    queryFn: () => analyticsApi.revenue(filters),
    staleTime: STALE_5MIN,
  });
}

export function useForecastAnalytics(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "forecast", filters],
    queryFn: () => analyticsApi.forecast(filters),
    staleTime: STALE_5MIN,
  });
}

export function useMapAnalytics(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "map", filters],
    queryFn: () => analyticsApi.map(filters),
    staleTime: STALE_5MIN,
  });
}

export function useProjectTimelineAnalytics(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "projects", filters],
    queryFn: () => analyticsApi.projects(filters),
    staleTime: STALE_5MIN,
  });
}

export function useCompareAnalytics(filters: Partial<AnalyticsFilters>) {
  return useQuery({
    queryKey: ["analytics", "compare", filters],
    queryFn: () => analyticsApi.compare(filters),
    staleTime: STALE_5MIN,
  });
}
