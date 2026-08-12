// ─────────────────────────────────────────────────────────────────────────────
// Analytics API Layer — Axios calls for all BI endpoints
// ─────────────────────────────────────────────────────────────────────────────
import { apiClient } from "@/lib/api-client";
import type {
  AiInsightsResponse,
  AnalyticsFilters,
  AnalyticsKpiResponse,
  BudgetAnalyticsResponse,
  CategoryDistributionResponse,
  CompareAnalyticsResponse,
  ComplaintVolumeResponse,
  DepartmentPerformanceResponse,
  EscalationTrendResponse,
  ForecastAnalyticsResponse,
  MapAnalyticsResponse,
  ProjectTimelineResponse,
  ResolutionTrendResponse,
  RevenueAnalyticsResponse,
  SlaGaugeResponse,
  VendorLeaderboardResponse,
  WardHeatmapResponse,
} from "../types/analytics.types";

const BASE = "/analytics";

/** Build query params from filter object, omitting "ALL" defaults */
function buildParams(filters: Partial<AnalyticsFilters>): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.dateRange)                    params.dateRange   = filters.dateRange;
  if (filters.dateFrom)                     params.dateFrom    = filters.dateFrom;
  if (filters.dateTo)                       params.dateTo      = filters.dateTo;
  if (filters.department && filters.department !== "ALL") params.department = filters.department;
  if (filters.ward       && filters.ward       !== "ALL") params.ward       = filters.ward;
  if (filters.zone       && filters.zone       !== "ALL") params.zone       = filters.zone;
  if (filters.category   && filters.category   !== "ALL") params.category   = filters.category;
  if (filters.priority   && filters.priority   !== "ALL") params.priority   = filters.priority;
  if (filters.status     && filters.status     !== "ALL") params.status     = filters.status;
  if (filters.source     && filters.source     !== "ALL") params.source     = filters.source;
  if (filters.slaStatus  && filters.slaStatus  !== "ALL") params.slaStatus  = filters.slaStatus;
  if (filters.vendor     && filters.vendor     !== "ALL") params.vendor     = filters.vendor;
  return params;
}

export const analyticsApi = {
  kpis: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<AnalyticsKpiResponse>(`${BASE}/kpis`, { params: buildParams(filters) })
      .then((r) => r.data),

  complaintVolume: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<ComplaintVolumeResponse>(`${BASE}/complaint-volume`, { params: buildParams(filters) })
      .then((r) => r.data),

  categories: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<CategoryDistributionResponse>(`${BASE}/categories`, { params: buildParams(filters) })
      .then((r) => r.data),

  departments: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<DepartmentPerformanceResponse>(`${BASE}/departments`, { params: buildParams(filters) })
      .then((r) => r.data),

  vendors: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<VendorLeaderboardResponse>(`${BASE}/vendors`, { params: buildParams(filters) })
      .then((r) => r.data),

  wards: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<WardHeatmapResponse>(`${BASE}/wards`, { params: buildParams(filters) })
      .then((r) => r.data),

  sla: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<SlaGaugeResponse>(`${BASE}/sla`, { params: buildParams(filters) })
      .then((r) => r.data),

  resolutionTrend: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<ResolutionTrendResponse>(`${BASE}/resolution-trend`, { params: buildParams(filters) })
      .then((r) => r.data),

  escalations: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<EscalationTrendResponse>(`${BASE}/escalations`, { params: buildParams(filters) })
      .then((r) => r.data),

  insights: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<AiInsightsResponse>(`${BASE}/insights`, { params: buildParams(filters) })
      .then((r) => r.data),

  budget: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<BudgetAnalyticsResponse>(`${BASE}/budget`, { params: buildParams(filters) })
      .then((r) => r.data),

  revenue: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<RevenueAnalyticsResponse>(`${BASE}/revenue`, { params: buildParams(filters) })
      .then((r) => r.data),

  forecast: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<ForecastAnalyticsResponse>(`${BASE}/forecast`, { params: buildParams(filters) })
      .then((r) => r.data),

  map: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<MapAnalyticsResponse>(`${BASE}/map`, { params: buildParams(filters) })
      .then((r) => r.data),

  projects: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<ProjectTimelineResponse>(`${BASE}/projects`, { params: buildParams(filters) })
      .then((r) => r.data),

  compare: (filters: Partial<AnalyticsFilters> = {}) =>
    apiClient
      .get<CompareAnalyticsResponse>(`${BASE}/compare`, { params: buildParams(filters) })
      .then((r) => r.data),
};
