// ─────────────────────────────────────────────────────────────────────────────
// Analytics API Layer — Axios calls for all BI endpoints
// ─────────────────────────────────────────────────────────────────────────────
import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";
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

export const analyticsApi = {
  kpis: (params: Partial<AnalyticsFilters> = {}): Promise<AnalyticsKpiResponse> =>
    apiClient.get<Envelope<AnalyticsKpiResponse>>("/analytics/kpis", { params }).then((res) => res.data.data),

  complaintVolume: (params: Partial<AnalyticsFilters> = {}): Promise<ComplaintVolumeResponse> =>
    apiClient.get<Envelope<ComplaintVolumeResponse>>("/analytics/complaint-volume", { params }).then((res) => res.data.data),

  categories: (params: Partial<AnalyticsFilters> = {}): Promise<CategoryDistributionResponse> =>
    apiClient.get<Envelope<CategoryDistributionResponse>>("/analytics/categories", { params }).then((res) => res.data.data),

  departments: (params: Partial<AnalyticsFilters> = {}): Promise<DepartmentPerformanceResponse> =>
    apiClient.get<Envelope<DepartmentPerformanceResponse>>("/analytics/departments", { params }).then((res) => res.data.data),

  vendors: (params: Partial<AnalyticsFilters> = {}): Promise<VendorLeaderboardResponse> =>
    apiClient.get<Envelope<VendorLeaderboardResponse>>("/analytics/vendors", { params }).then((res) => res.data.data),

  wards: (params: Partial<AnalyticsFilters> = {}): Promise<WardHeatmapResponse> =>
    apiClient.get<Envelope<WardHeatmapResponse>>("/analytics/wards", { params }).then((res) => res.data.data),

  sla: (params: Partial<AnalyticsFilters> = {}): Promise<SlaGaugeResponse> =>
    apiClient.get<Envelope<SlaGaugeResponse>>("/analytics/sla", { params }).then((res) => res.data.data),

  resolutionTrend: (params: Partial<AnalyticsFilters> = {}): Promise<ResolutionTrendResponse> =>
    apiClient.get<Envelope<ResolutionTrendResponse>>("/analytics/resolution-trend", { params }).then((res) => res.data.data),

  escalations: (params: Partial<AnalyticsFilters> = {}): Promise<EscalationTrendResponse> =>
    apiClient.get<Envelope<EscalationTrendResponse>>("/analytics/escalations", { params }).then((res) => res.data.data),

  insights: (params: Partial<AnalyticsFilters> = {}): Promise<AiInsightsResponse> =>
    apiClient.get<Envelope<AiInsightsResponse>>("/analytics/insights", { params }).then((res) => res.data.data),

  budget: (params: Partial<AnalyticsFilters> = {}): Promise<BudgetAnalyticsResponse> =>
    apiClient.get<Envelope<BudgetAnalyticsResponse>>("/analytics/budget", { params }).then((res) => res.data.data),

  revenue: (params: Partial<AnalyticsFilters> = {}): Promise<RevenueAnalyticsResponse> =>
    apiClient.get<Envelope<RevenueAnalyticsResponse>>("/analytics/revenue", { params }).then((res) => res.data.data),

  forecast: (params: Partial<AnalyticsFilters> = {}): Promise<ForecastAnalyticsResponse> =>
    apiClient.get<Envelope<ForecastAnalyticsResponse>>("/analytics/forecast", { params }).then((res) => res.data.data),

  map: (params: Partial<AnalyticsFilters> = {}): Promise<MapAnalyticsResponse> =>
    apiClient.get<Envelope<MapAnalyticsResponse>>("/analytics/map", { params }).then((res) => res.data.data),

  projects: (params: Partial<AnalyticsFilters> = {}): Promise<ProjectTimelineResponse> =>
    apiClient.get<Envelope<ProjectTimelineResponse>>("/analytics/projects", { params }).then((res) => res.data.data),

  compare: (params: Partial<AnalyticsFilters> = {}): Promise<CompareAnalyticsResponse> =>
    apiClient.get<Envelope<CompareAnalyticsResponse>>("/analytics/compare", { params }).then((res) => res.data.data),
};
