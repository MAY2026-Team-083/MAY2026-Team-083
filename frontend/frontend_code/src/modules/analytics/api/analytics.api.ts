// ─────────────────────────────────────────────────────────────────────────────
// Analytics API Layer — Axios calls for all BI endpoints
// ─────────────────────────────────────────────────────────────────────────────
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

const ERR_UNAVAILABLE = "Service Unavailable: Analytics BI endpoints are not implemented.";

export const analyticsApi = {
  kpis: (_filters: Partial<AnalyticsFilters> = {}): Promise<AnalyticsKpiResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  complaintVolume: (_filters: Partial<AnalyticsFilters> = {}): Promise<ComplaintVolumeResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  categories: (_filters: Partial<AnalyticsFilters> = {}): Promise<CategoryDistributionResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  departments: (_filters: Partial<AnalyticsFilters> = {}): Promise<DepartmentPerformanceResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  vendors: (_filters: Partial<AnalyticsFilters> = {}): Promise<VendorLeaderboardResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  wards: (_filters: Partial<AnalyticsFilters> = {}): Promise<WardHeatmapResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  sla: (_filters: Partial<AnalyticsFilters> = {}): Promise<SlaGaugeResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  resolutionTrend: (_filters: Partial<AnalyticsFilters> = {}): Promise<ResolutionTrendResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  escalations: (_filters: Partial<AnalyticsFilters> = {}): Promise<EscalationTrendResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  insights: (_filters: Partial<AnalyticsFilters> = {}): Promise<AiInsightsResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  budget: (_filters: Partial<AnalyticsFilters> = {}): Promise<BudgetAnalyticsResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  revenue: (_filters: Partial<AnalyticsFilters> = {}): Promise<RevenueAnalyticsResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  forecast: (_filters: Partial<AnalyticsFilters> = {}): Promise<ForecastAnalyticsResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  map: (_filters: Partial<AnalyticsFilters> = {}): Promise<MapAnalyticsResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  projects: (_filters: Partial<AnalyticsFilters> = {}): Promise<ProjectTimelineResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),

  compare: (_filters: Partial<AnalyticsFilters> = {}): Promise<CompareAnalyticsResponse> =>
    Promise.reject(new Error(ERR_UNAVAILABLE)),
};
