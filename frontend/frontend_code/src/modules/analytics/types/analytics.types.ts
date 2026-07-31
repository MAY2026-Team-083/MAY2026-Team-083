// ─────────────────────────────────────────────────────────────────────────────
// Analytics Module — TypeScript Types
// All types for the BI dashboard. Strictly typed, no `any`.
// ─────────────────────────────────────────────────────────────────────────────

/** Supported chart visualization types across all widgets */
export type ChartType =
  | "bar" | "line" | "area" | "stacked_bar" | "grouped_bar"
  | "pie" | "donut" | "treemap"
  | "radar" | "radial_bar" | "scatter"
  | "gauge" | "leaderboard" | "heatmap_grid";

/** Date range presets */
export type DateRangePreset =
  | "today" | "yesterday" | "last_7d" | "last_30d"
  | "this_month" | "last_month" | "this_quarter" | "this_year" | "custom";

/** Trend direction */
export type TrendDirection = "up" | "down" | "neutral";

/** Unified analytics filter state */
export interface AnalyticsFilters {
  dateRange: DateRangePreset;
  dateFrom?: string;
  dateTo?: string;
  department: string;
  ward: string;
  zone: string;
  category: string;
  priority: string;
  status: string;
  source: string;
  slaStatus: string;
  vendor: string;
}

/** Default empty analytics filter */
export const DEFAULT_FILTERS: AnalyticsFilters = {
  dateRange: "last_30d",
  department: "ALL",
  ward: "ALL",
  zone: "ALL",
  category: "ALL",
  priority: "ALL",
  status: "ALL",
  source: "ALL",
  slaStatus: "ALL",
  vendor: "ALL",
};

// ─────────────────────────────────────────────────────────────────────────────
// KPI Cards
// ─────────────────────────────────────────────────────────────────────────────

export interface KpiMetric {
  id: string;
  label: string;
  value: number | string;
  unit?: string;
  trend: TrendDirection;
  trendPct: number;
  trendLabel: string;
  target?: number | string;
  forecast?: number | string;
  sparkline: number[];
  accentColor: "blue" | "emerald" | "amber" | "red" | "purple" | "indigo";
  icon: string;
  drillDownRoute?: string;
  warning?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Complaint Volume
// ─────────────────────────────────────────────────────────────────────────────

export interface ComplaintVolumeTrendPoint {
  period: string;
  currentYear: number;
  lastYear: number;
  resolved: number;
  pending: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Category Distribution
// ─────────────────────────────────────────────────────────────────────────────

export interface CategorySlice {
  category: string;
  count: number;
  pct: number;
  color: string;
  trend: TrendDirection;
  trendPct: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Department Performance
// ─────────────────────────────────────────────────────────────────────────────

export type DeptSlaStatus = "ON_TARGET" | "WARNING" | "EXCEEDS_LIMIT";

export interface DepartmentPerformancePoint {
  departmentId: number;
  name: string;
  shortName: string;
  resolvedPct: number;
  slaCompliancePct: number;
  mttrHours: number;
  openComplaints: number;
  totalComplaints: number;
  avgCitizenRating: number;
  status: DeptSlaStatus;
  budget: number;
  spent: number;
  officers: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Vendor Leaderboard
// ─────────────────────────────────────────────────────────────────────────────

export interface VendorPerformancePoint {
  vendorId: number;
  name: string;
  completionRate: number;
  onTimeRate: number;
  avgRating: number;
  activeOrders: number;
  totalOrders: number;
  slaBreaches: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Ward Heatmap
// ─────────────────────────────────────────────────────────────────────────────

export interface WardDataPoint {
  wardId: number;
  wardName: string;
  complaints: number;
  resolved: number;
  resolutionPct: number;
  slaBreaches: number;
  mttrHours: number;
  intensity: number; // 0-10 for color coding
}

// ─────────────────────────────────────────────────────────────────────────────
// SLA Gauge
// ─────────────────────────────────────────────────────────────────────────────

export interface SlaGaugeData {
  overall: number;
  target: number;
  perDepartment: Array<{ name: string; pct: number; status: DeptSlaStatus }>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Resolution Trend
// ─────────────────────────────────────────────────────────────────────────────

export interface ResolutionTrendPoint {
  period: string;
  avgDays: number;
  target: number;
  p90Days: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Escalation Timeline
// ─────────────────────────────────────────────────────────────────────────────

export interface EscalationPoint {
  period: string;
  escalations: number;
  resolved: number;
  critical: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Insight Card
// ─────────────────────────────────────────────────────────────────────────────

export type InsightSeverity = "critical" | "warning" | "positive" | "info";

export interface AiInsight {
  id: string;
  title: string;
  description: string;
  severity: InsightSeverity;
  metric?: string;
  metricUnit?: string;
  confidence: number; // 0-100
  drillDownLabel?: string;
  drillDownRoute?: string;
  department?: string;
  ward?: string;
  icon: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Full BI Dashboard API Response shapes
// ─────────────────────────────────────────────────────────────────────────────

export interface AnalyticsKpiResponse {
  metrics: KpiMetric[];
}

export interface ComplaintVolumeResponse {
  data: ComplaintVolumeTrendPoint[];
  totalCurrentYear: number;
  totalLastYear: number;
  yoyChangePct: number;
}

export interface CategoryDistributionResponse {
  slices: CategorySlice[];
  totalComplaints: number;
  period: string;
}

export interface DepartmentPerformanceResponse {
  departments: DepartmentPerformancePoint[];
  cityAvgResolved: number;
  cityAvgMttr: number;
  period: string;
}

export interface VendorLeaderboardResponse {
  vendors: VendorPerformancePoint[];
  period: string;
}

export interface WardHeatmapResponse {
  wards: WardDataPoint[];
  period: string;
  totalComplaints: number;
}

export interface SlaGaugeResponse {
  data: SlaGaugeData;
  period: string;
}

export interface ResolutionTrendResponse {
  data: ResolutionTrendPoint[];
  currentAvg: number;
  target: number;
  trend: TrendDirection;
}

export interface EscalationTrendResponse {
  data: EscalationPoint[];
  totalEscalations: number;
  trend: TrendDirection;
}

export interface AiInsightsResponse {
  insights: AiInsight[];
  generatedAt: string;
}

/** Auto-refresh interval options in milliseconds. 0 = manual only. */
export type RefreshInterval = 0 | 30_000 | 60_000 | 300_000 | 900_000;

// ── Budget Analytics ──────────────────────────────────────────────────────────
export interface BudgetWaterfallPoint {
  category: string;
  allocated: number;
  spent: number;
  remaining: number;
  variance: number; // positive = under budget, negative = over
  pct: number; // spent%
}

export interface BudgetAnalyticsResponse {
  items: BudgetWaterfallPoint[];
  totalAllocated: number;
  totalSpent: number;
  overallPct: number;
  period: string;
}

// ── Revenue / Finance ─────────────────────────────────────────────────────────
export interface RevenueDataPoint {
  period: string;
  revenue: number;
  expenses: number;
  netSavings: number;
  budgetUtilization: number; // 0-100
}

export interface RevenueAnalyticsResponse {
  data: RevenueDataPoint[];
  totalRevenue: number;
  totalExpenses: number;
  avgUtilization: number;
  period: string;
}

// ── Forecast ──────────────────────────────────────────────────────────────────
export interface ForecastPoint {
  period: string;
  actual?: number;
  forecast: number;
  lowerBound: number;
  upperBound: number;
  isProjected: boolean;
}

export interface ForecastAnalyticsResponse {
  data: ForecastPoint[];
  metric: string;
  unit: string;
  trend: TrendDirection;
  confidence: number; // 0-100
  aiNarrative: string;
}

// ── Map ───────────────────────────────────────────────────────────────────────
export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  type: 'complaint' | 'project' | 'vendor' | 'workorder';
  count?: number;
  label: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  status?: string;
}

export interface WardBoundary {
  wardId: number;
  wardName: string;
  center: [number, number];
  intensity: number; // 0-10
  complaints: number;
}

export interface MapAnalyticsResponse {
  markers: MapMarker[];
  wardBoundaries: WardBoundary[];
  center: [number, number];
  period: string;
}

// ── Compare Mode ─────────────────────────────────────────────────────────────
export type CompareEntity = 'department' | 'ward' | 'vendor' | 'category';

export interface CompareMetric {
  key: string;
  label: string;
  unit: string;
  format: 'number' | 'percent' | 'currency' | 'days';
}

export interface CompareDataPoint {
  entityId: string;
  entityName: string;
  metrics: Record<string, number>;
}

export interface CompareAnalyticsResponse {
  entityType: CompareEntity;
  items: CompareDataPoint[];
  availableMetrics: CompareMetric[];
  period: string;
}

// ── Project Timeline ──────────────────────────────────────────────────────────
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'overdue';

export interface ProjectTimelineItem {
  id: number;
  name: string;
  department: string;
  startDate: string;
  endDate: string;
  completionPct: number;
  budget: number;
  spent: number;
  status: ProjectStatus;
  milestones: Array<{ date: string; label: string; done: boolean }>;
}

export interface ProjectTimelineResponse {
  projects: ProjectTimelineItem[];
  totalBudget: number;
  totalSpent: number;
  period: string;
}

// ── Dashboard Layout (Dashboard Builder) ─────────────────────────────────────
export interface DashboardWidget {
  widgetId: string;
  order: number;
  hidden: boolean;
  pinned: boolean;
  colSpan: 1 | 2 | 3 | 4; // grid column span
}

export interface DashboardTab {
  tabId: string;
  tabName: string;
  widgets: DashboardWidget[];
  createdAt: string;
  isDefault: boolean;
}

export interface DashboardState {
  tabs: DashboardTab[];
  activeTabId: string;
  version: number;
}

// ── Widget Registry Type ──────────────────────────────────────────────────────
export type WidgetId =
  | 'kpis'
  | 'ai_insights'
  | 'complaint_volume'
  | 'category_distribution'
  | 'department_performance'
  | 'sla_gauge'
  | 'vendor_leaderboard'
  | 'ward_heatmap'
  | 'resolution_trend'
  | 'escalation_trend'
  | 'budget_waterfall'
  | 'revenue_area'
  | 'forecast'
  | 'project_timeline'
  | 'ward_map'
  | 'compare_mode';

export interface WidgetConfig {
  id: WidgetId;
  title: string;
  description: string;
  icon: string;
  defaultColSpan: 1 | 2 | 3 | 4;
  defaultTab: string;
  category: 'kpi' | 'complaints' | 'finance' | 'projects' | 'vendors' | 'maps' | 'compare' | 'ai';
}
