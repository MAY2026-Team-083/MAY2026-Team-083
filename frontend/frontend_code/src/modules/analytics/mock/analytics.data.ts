// ─────────────────────────────────────────────────────────────────────────────
// Analytics Module — Realistic Municipal Mock Data
// All data is interconnected Bengaluru BBMP/BWSSB/BESCOM municipal data.
// ─────────────────────────────────────────────────────────────────────────────
import type {
  AiInsight,
  BudgetAnalyticsResponse,
  BudgetWaterfallPoint,
  CategorySlice,
  CompareAnalyticsResponse,
  ComplaintVolumeTrendPoint,
  DepartmentPerformancePoint,
  EscalationPoint,
  ForecastAnalyticsResponse,
  ForecastPoint,
  KpiMetric,
  MapAnalyticsResponse,
  MapMarker,
  ProjectTimelineItem,
  ProjectTimelineResponse,
  ResolutionTrendPoint,
  RevenueAnalyticsResponse,
  RevenueDataPoint,
  SlaGaugeData,
  VendorPerformancePoint,
  WardBoundary,
  WardDataPoint,
} from "@/modules/analytics/types/analytics.types";

// ─── KPI Metrics ─────────────────────────────────────────────────────────────

export const mockKpiMetrics: KpiMetric[] = [
  {
    id: "resolution_rate",
    label: "Resolution Rate",
    value: 94.2,
    unit: "%",
    trend: "up",
    trendPct: 3.4,
    trendLabel: "vs last month",
    target: 95,
    forecast: 95.8,
    sparkline: [88, 89, 91, 90, 92, 91, 93, 92, 94, 94, 94.2],
    accentColor: "blue",
    icon: "analytics",
    drillDownRoute: "/analytics/reports",
  },
  {
    id: "avg_mttr",
    label: "Avg. Resolution Time",
    value: 18.5,
    unit: "hrs",
    trend: "down",
    trendPct: 12,
    trendLabel: "vs last month",
    target: 12,
    warning: "4h above target SLA",
    sparkline: [28, 26, 24, 22, 21, 20, 19, 19, 18.8, 18.5],
    accentColor: "amber",
    icon: "timer",
    drillDownRoute: "/sla-policies",
  },
  {
    id: "open_complaints",
    label: "Open Complaints",
    value: 1204,
    trend: "down",
    trendPct: 8,
    trendLabel: "vs last week",
    sparkline: [1450, 1380, 1320, 1280, 1250, 1240, 1220, 1210, 1204],
    accentColor: "purple",
    icon: "assignment_late",
    drillDownRoute: "/complaints",
  },
  {
    id: "sla_compliance",
    label: "SLA Compliance",
    value: 88.4,
    unit: "%",
    trend: "up",
    trendPct: 2.1,
    trendLabel: "vs last quarter",
    target: 95,
    forecast: 91.2,
    sparkline: [82, 83, 84, 85, 85, 86, 87, 87, 88, 88.4],
    accentColor: "emerald",
    icon: "verified",
    drillDownRoute: "/sla-policies",
  },
  {
    id: "active_wards",
    label: "Active Wards",
    value: 52,
    trend: "neutral",
    trendPct: 0,
    trendLabel: "full city coverage",
    sparkline: [52, 52, 52, 52, 52, 52, 52, 52, 52, 52],
    accentColor: "indigo",
    icon: "map",
    drillDownRoute: "/departments",
  },
  {
    id: "escalations",
    label: "Active Escalations",
    value: 34,
    trend: "down",
    trendPct: 18,
    trendLabel: "vs last week",
    warning: "12 critical P1 breaches",
    sparkline: [52, 48, 44, 42, 40, 38, 38, 36, 35, 34],
    accentColor: "red",
    icon: "warning",
    drillDownRoute: "/escalations",
  },
];

// ─── Complaint Volume Trends (12 months) ────────────────────────────────────

export const mockComplaintVolumeTrends: ComplaintVolumeTrendPoint[] = [
  { period: "Aug '25", currentYear: 180, lastYear: 154, resolved: 162, pending: 18 },
  { period: "Sep '25", currentYear: 210, lastYear: 178, resolved: 192, pending: 18 },
  { period: "Oct '25", currentYear: 245, lastYear: 198, resolved: 220, pending: 25 },
  { period: "Nov '25", currentYear: 228, lastYear: 188, resolved: 205, pending: 23 },
  { period: "Dec '25", currentYear: 195, lastYear: 162, resolved: 178, pending: 17 },
  { period: "Jan '26", currentYear: 215, lastYear: 184, resolved: 196, pending: 19 },
  { period: "Feb '26", currentYear: 198, lastYear: 170, resolved: 181, pending: 17 },
  { period: "Mar '26", currentYear: 320, lastYear: 240, resolved: 288, pending: 32 },
  { period: "Apr '26", currentYear: 272, lastYear: 205, resolved: 248, pending: 24 },
  { period: "May '26", currentYear: 305, lastYear: 228, resolved: 274, pending: 31 },
  { period: "Jun '26", currentYear: 348, lastYear: 262, resolved: 311, pending: 37 },
  { period: "Jul '26", currentYear: 289, lastYear: 218, resolved: 258, pending: 31 },
];

// ─── Category Distribution ─────────────────────────────────────────────────

export const mockCategoryDistribution: CategorySlice[] = [
  { category: "Roads & Potholes",      count: 428, pct: 28, color: "#3b82f6", trend: "up",   trendPct: 18 },
  { category: "Solid Waste / Garbage", count: 412, pct: 27, color: "#f59e0b", trend: "down", trendPct: 4  },
  { category: "Water Supply",          count: 289, pct: 19, color: "#22c55e", trend: "down", trendPct: 12 },
  { category: "Street Lighting",       count: 214, pct: 14, color: "#8b5cf6", trend: "up",   trendPct: 6  },
  { category: "Storm Water / Drainage",count: 122, pct: 8,  color: "#06b6d4", trend: "up",   trendPct: 24 },
  { category: "Others",                count: 61,  pct: 4,  color: "#64748b", trend: "neutral", trendPct: 0 },
];

// ─── Department Performance ────────────────────────────────────────────────

export const mockDepartmentPerformance: DepartmentPerformancePoint[] = [
  {
    departmentId: 1,
    name: "BBMP Roads & Infrastructure",
    shortName: "BBMP Roads",
    resolvedPct: 82,
    slaCompliancePct: 76,
    mttrHours: 22.4,
    openComplaints: 428,
    totalComplaints: 1240,
    avgCitizenRating: 3.2,
    status: "EXCEEDS_LIMIT",
    budget: 48500000,
    spent: 38800000,
    officers: 24,
  },
  {
    departmentId: 2,
    name: "BWSSB Water Supply",
    shortName: "BWSSB",
    resolvedPct: 96,
    slaCompliancePct: 94,
    mttrHours: 8.6,
    openComplaints: 78,
    totalComplaints: 890,
    avgCitizenRating: 4.1,
    status: "ON_TARGET",
    budget: 32000000,
    spent: 24800000,
    officers: 18,
  },
  {
    departmentId: 3,
    name: "BESCOM Electricity",
    shortName: "BESCOM",
    resolvedPct: 98,
    slaCompliancePct: 96,
    mttrHours: 5.2,
    openComplaints: 42,
    totalComplaints: 720,
    avgCitizenRating: 4.4,
    status: "ON_TARGET",
    budget: 28000000,
    spent: 20400000,
    officers: 32,
  },
  {
    departmentId: 4,
    name: "BBMP Solid Waste",
    shortName: "BBMP Waste",
    resolvedPct: 74,
    slaCompliancePct: 68,
    mttrHours: 28.8,
    openComplaints: 412,
    totalComplaints: 980,
    avgCitizenRating: 2.8,
    status: "EXCEEDS_LIMIT",
    budget: 24000000,
    spent: 20160000,
    officers: 22,
  },
  {
    departmentId: 5,
    name: "BBMP Storm Water",
    shortName: "Storm Water",
    resolvedPct: 71,
    slaCompliancePct: 65,
    mttrHours: 34.2,
    openComplaints: 122,
    totalComplaints: 320,
    avgCitizenRating: 2.6,
    status: "EXCEEDS_LIMIT",
    budget: 18000000,
    spent: 12600000,
    officers: 14,
  },
  {
    departmentId: 6,
    name: "BBMP Street Lighting",
    shortName: "Lighting",
    resolvedPct: 91,
    slaCompliancePct: 88,
    mttrHours: 11.4,
    openComplaints: 214,
    totalComplaints: 640,
    avgCitizenRating: 3.8,
    status: "WARNING",
    budget: 16000000,
    spent: 11200000,
    officers: 12,
  },
];

// ─── Vendor Leaderboard ────────────────────────────────────────────────────

export const mockVendorLeaderboard: VendorPerformancePoint[] = [
  { vendorId: 1, name: "Apex Infra Pvt Ltd",         completionRate: 97, onTimeRate: 94, avgRating: 4.5, activeOrders: 12, totalOrders: 148, slaBreaches: 3  },
  { vendorId: 2, name: "Karunakar Constructions",    completionRate: 94, onTimeRate: 91, avgRating: 4.3, activeOrders: 8,  totalOrders: 122, slaBreaches: 7  },
  { vendorId: 3, name: "Siddarth Engineering Works", completionRate: 91, onTimeRate: 88, avgRating: 4.1, activeOrders: 14, totalOrders: 98,  slaBreaches: 9  },
  { vendorId: 4, name: "Green Civic Solutions",      completionRate: 89, onTimeRate: 85, avgRating: 3.9, activeOrders: 6,  totalOrders: 84,  slaBreaches: 12 },
  { vendorId: 5, name: "BMS Urban Works",            completionRate: 86, onTimeRate: 82, avgRating: 3.7, activeOrders: 18, totalOrders: 204, slaBreaches: 18 },
  { vendorId: 6, name: "Namma City Contractors",     completionRate: 82, onTimeRate: 76, avgRating: 3.4, activeOrders: 22, totalOrders: 178, slaBreaches: 28 },
  { vendorId: 7, name: "Metro Build Corp",           completionRate: 78, onTimeRate: 71, avgRating: 3.1, activeOrders: 9,  totalOrders: 66,  slaBreaches: 24 },
  { vendorId: 8, name: "Urban Repair Syndicate",     completionRate: 68, onTimeRate: 62, avgRating: 2.8, activeOrders: 28, totalOrders: 142, slaBreaches: 44 },
];

// ─── Ward Heatmap Data (20 key wards from 52) ─────────────────────────────

export const mockWardHeatmap: WardDataPoint[] = [
  { wardId: 42,  wardName: "CBD / MG Road",   complaints: 422, resolved: 358, resolutionPct: 85, slaBreaches: 42, mttrHours: 24, intensity: 9 },
  { wardId: 174, wardName: "Indiranagar",      complaints: 388, resolved: 312, resolutionPct: 80, slaBreaches: 58, mttrHours: 28, intensity: 10 },
  { wardId: 68,  wardName: "Koramangala",      complaints: 342, resolved: 295, resolutionPct: 86, slaBreaches: 32, mttrHours: 20, intensity: 8 },
  { wardId: 28,  wardName: "Whitefield",       complaints: 298, resolved: 268, resolutionPct: 90, slaBreaches: 18, mttrHours: 16, intensity: 7 },
  { wardId: 14,  wardName: "Bellandur",        complaints: 276, resolved: 228, resolutionPct: 83, slaBreaches: 28, mttrHours: 22, intensity: 8 },
  { wardId: 91,  wardName: "HSR Layout",       complaints: 248, resolved: 222, resolutionPct: 90, slaBreaches: 14, mttrHours: 14, intensity: 6 },
  { wardId: 5,   wardName: "Jayanagar",        complaints: 218, resolved: 204, resolutionPct: 94, slaBreaches: 8,  mttrHours: 10, intensity: 4 },
  { wardId: 33,  wardName: "Malleshwaram",     complaints: 204, resolved: 188, resolutionPct: 92, slaBreaches: 10, mttrHours: 12, intensity: 5 },
  { wardId: 52,  wardName: "Yelahanka",        complaints: 192, resolved: 158, resolutionPct: 82, slaBreaches: 24, mttrHours: 26, intensity: 7 },
  { wardId: 17,  wardName: "Electronic City",  complaints: 178, resolved: 162, resolutionPct: 91, slaBreaches: 12, mttrHours: 13, intensity: 5 },
  { wardId: 82,  wardName: "Rajajinagar",      complaints: 168, resolved: 148, resolutionPct: 88, slaBreaches: 16, mttrHours: 18, intensity: 6 },
  { wardId: 44,  wardName: "RT Nagar",         complaints: 154, resolved: 128, resolutionPct: 83, slaBreaches: 18, mttrHours: 20, intensity: 6 },
  { wardId: 62,  wardName: "Basavanagudi",     complaints: 142, resolved: 134, resolutionPct: 94, slaBreaches: 6,  mttrHours: 9,  intensity: 3 },
  { wardId: 77,  wardName: "Banashankari",     complaints: 138, resolved: 122, resolutionPct: 88, slaBreaches: 12, mttrHours: 16, intensity: 5 },
  { wardId: 19,  wardName: "Nagarbhavi",       complaints: 122, resolved: 98,  resolutionPct: 80, slaBreaches: 18, mttrHours: 24, intensity: 7 },
  { wardId: 39,  wardName: "Hebbal",           complaints: 112, resolved: 104, resolutionPct: 93, slaBreaches: 6,  mttrHours: 11, intensity: 3 },
  { wardId: 55,  wardName: "Kengeri",          complaints: 98,  resolved: 78,  resolutionPct: 80, slaBreaches: 14, mttrHours: 22, intensity: 6 },
  { wardId: 71,  wardName: "Bommanahalli",     complaints: 88,  resolved: 76,  resolutionPct: 86, slaBreaches: 8,  mttrHours: 18, intensity: 5 },
  { wardId: 12,  wardName: "Marathahalli",     complaints: 78,  resolved: 72,  resolutionPct: 92, slaBreaches: 4,  mttrHours: 12, intensity: 3 },
  { wardId: 23,  wardName: "Devanahalli",      complaints: 62,  resolved: 58,  resolutionPct: 94, slaBreaches: 2,  mttrHours: 8,  intensity: 1 },
];

// ─── SLA Gauge Data ────────────────────────────────────────────────────────

export const mockSlaGaugeData: SlaGaugeData = {
  overall: 88.4,
  target: 95,
  perDepartment: [
    { name: "BESCOM",       pct: 96,  status: "ON_TARGET"    },
    { name: "BWSSB",        pct: 94,  status: "ON_TARGET"    },
    { name: "Lighting",     pct: 88,  status: "WARNING"      },
    { name: "BBMP Roads",   pct: 76,  status: "EXCEEDS_LIMIT"},
    { name: "BBMP Waste",   pct: 68,  status: "EXCEEDS_LIMIT"},
    { name: "Storm Water",  pct: 65,  status: "EXCEEDS_LIMIT"},
  ],
};

// ─── Resolution Trend ──────────────────────────────────────────────────────

export const mockResolutionTrends: ResolutionTrendPoint[] = [
  { period: "Aug '25", avgDays: 7.8, target: 5, p90Days: 12.4 },
  { period: "Sep '25", avgDays: 7.2, target: 5, p90Days: 11.8 },
  { period: "Oct '25", avgDays: 6.8, target: 5, p90Days: 10.4 },
  { period: "Nov '25", avgDays: 6.4, target: 5, p90Days: 9.8  },
  { period: "Dec '25", avgDays: 6.1, target: 5, p90Days: 9.2  },
  { period: "Jan '26", avgDays: 5.8, target: 5, p90Days: 8.6  },
  { period: "Feb '26", avgDays: 5.5, target: 5, p90Days: 8.2  },
  { period: "Mar '26", avgDays: 5.8, target: 5, p90Days: 9.0  },
  { period: "Apr '26", avgDays: 5.2, target: 5, p90Days: 7.8  },
  { period: "May '26", avgDays: 4.9, target: 5, p90Days: 7.4  },
  { period: "Jun '26", avgDays: 4.6, target: 5, p90Days: 6.8  },
  { period: "Jul '26", avgDays: 4.2, target: 5, p90Days: 6.2  },
];

// ─── Escalation Timeline ───────────────────────────────────────────────────

export const mockEscalationTrends: EscalationPoint[] = [
  { period: "Aug '25", escalations: 68, resolved: 52, critical: 14 },
  { period: "Sep '25", escalations: 74, resolved: 58, critical: 18 },
  { period: "Oct '25", escalations: 82, resolved: 64, critical: 22 },
  { period: "Nov '25", escalations: 71, resolved: 58, critical: 16 },
  { period: "Dec '25", escalations: 64, resolved: 52, critical: 12 },
  { period: "Jan '26", escalations: 72, resolved: 60, critical: 16 },
  { period: "Feb '26", escalations: 58, resolved: 50, critical: 10 },
  { period: "Mar '26", escalations: 88, resolved: 68, critical: 24 },
  { period: "Apr '26", escalations: 62, resolved: 54, critical: 14 },
  { period: "May '26", escalations: 54, resolved: 48, critical: 10 },
  { period: "Jun '26", escalations: 48, resolved: 44, critical: 8  },
  { period: "Jul '26", escalations: 34, resolved: 22, critical: 12 },
];

// ─── AI Insights ───────────────────────────────────────────────────────────

export const mockAiInsights: AiInsight[] = [
  {
    id: "ai-1",
    title: "Road Complaints Surge +18% in Indiranagar",
    description: "Heavy monsoon rainfall caused 42 new pothole reports on 80 Feet Rd and 100 Feet Rd between Jul 24–30. Contractor deployment recommended.",
    severity: "critical",
    metric: "+18%",
    metricUnit: "complaints",
    confidence: 94,
    icon: "trending_up",
    drillDownLabel: "View Road Complaints",
    drillDownRoute: "/complaints",
    department: "BBMP Roads",
    ward: "Ward 174 – Indiranagar",
  },
  {
    id: "ai-2",
    title: "Ward 174 Approaching SLA Breach Threshold",
    description: "34 grievance tickets are approaching the 48-hour SLA resolution cap. Immediate action required by Senior Field Officer Priya Menon.",
    severity: "critical",
    metric: "34 tickets",
    confidence: 97,
    icon: "schedule",
    drillDownLabel: "View Escalations",
    drillDownRoute: "/escalations",
    ward: "Ward 174 – Indiranagar",
  },
  {
    id: "ai-3",
    title: "Water Supply Complaints Reduced by 12%",
    description: "Zone East main distribution pipeline overhaul (completed Jul 14) has significantly improved water pressure across 8 residential zones.",
    severity: "positive",
    metric: "-12%",
    metricUnit: "complaints",
    confidence: 91,
    icon: "water_drop",
    drillDownLabel: "View BWSSB Dashboard",
    department: "BWSSB Water Supply",
  },
  {
    id: "ai-4",
    title: "Urban Repair Syndicate Lowest SLA Compliance",
    description: "Vendor has a 44-breach record across 142 orders this quarter. 68% completion rate vs city average of 87%. Review contract terms.",
    severity: "warning",
    metric: "68%",
    metricUnit: "completion",
    confidence: 88,
    icon: "engineering",
    drillDownLabel: "View Vendor Performance",
  },
  {
    id: "ai-5",
    title: "Storm Water Drain Complaints +24%",
    description: "Pre-monsoon infrastructure gaps identified in 6 wards. 3 additional work orders recommended before August 15 to prevent flooding.",
    severity: "warning",
    metric: "+24%",
    metricUnit: "YoY",
    confidence: 86,
    icon: "water",
    drillDownLabel: "View Storm Water Dept",
    department: "BBMP Storm Water",
  },
  {
    id: "ai-6",
    title: "BESCOM Achieving 96% SLA — City Best",
    description: "BESCOM electricity department leads all departments with 96% SLA compliance and 5.2-hour average resolution time. Recommend sharing SOPs.",
    severity: "info",
    metric: "96%",
    metricUnit: "SLA",
    confidence: 99,
    icon: "bolt",
    department: "BESCOM Electricity",
  },
];

// ─── Extended Municipal BI Mock Data ──────────────────────────────────────

export const mockBudgetData: BudgetWaterfallPoint[] = [
  { category: 'BBMP Roads',       allocated: 485000000, spent: 412000000, remaining: 73000000,  variance: 73000000,  pct: 85 },
  { category: 'BWSSB Water',      allocated: 320000000, spent: 288000000, remaining: 32000000,  variance: 32000000,  pct: 90 },
  { category: 'BESCOM',           allocated: 225000000, spent: 241000000, remaining: -16000000, variance: -16000000, pct: 107 },
  { category: 'BBMP Waste',       allocated: 180000000, spent: 144000000, remaining: 36000000,  variance: 36000000,  pct: 80 },
  { category: 'Storm Water',      allocated: 120000000, spent: 96000000,  remaining: 24000000,  variance: 24000000,  pct: 80 },
  { category: 'Street Lighting',  allocated: 85000000,  spent: 80000000,  remaining: 5000000,   variance: 5000000,   pct: 94 },
];

export const mockBudgetAnalytics: BudgetAnalyticsResponse = {
  items: mockBudgetData,
  totalAllocated: 1415000000,
  totalSpent: 1261000000,
  overallPct: 89,
  period: 'FY 2026',
};

export const mockRevenueData: RevenueDataPoint[] = [
  { period: 'Jan', revenue: 128000000, expenses: 102000000, netSavings: 26000000, budgetUtilization: 78 },
  { period: 'Feb', revenue: 114000000, expenses: 98000000,  netSavings: 16000000, budgetUtilization: 82 },
  { period: 'Mar', revenue: 142000000, expenses: 124000000, netSavings: 18000000, budgetUtilization: 85 },
  { period: 'Apr', revenue: 136000000, expenses: 112000000, netSavings: 24000000, budgetUtilization: 80 },
  { period: 'May', revenue: 151000000, expenses: 138000000, netSavings: 13000000, budgetUtilization: 88 },
  { period: 'Jun', revenue: 164000000, expenses: 152000000, netSavings: 12000000, budgetUtilization: 92 },
  { period: 'Jul', revenue: 148000000, expenses: 136000000, netSavings: 12000000, budgetUtilization: 87 },
  { period: 'Aug', revenue: 132000000, expenses: 121000000, netSavings: 11000000, budgetUtilization: 84 },
  { period: 'Sep', revenue: 156000000, expenses: 144000000, netSavings: 12000000, budgetUtilization: 91 },
  { period: 'Oct', revenue: 172000000, expenses: 158000000, netSavings: 14000000, budgetUtilization: 93 },
  { period: 'Nov', revenue: 168000000, expenses: 146000000, netSavings: 22000000, budgetUtilization: 89 },
  { period: 'Dec', revenue: 184000000, expenses: 162000000, netSavings: 22000000, budgetUtilization: 95 },
];

export const mockRevenueAnalytics: RevenueAnalyticsResponse = {
  data: mockRevenueData,
  totalRevenue: 1795000000,
  totalExpenses: 1591000000,
  avgUtilization: 87,
  period: 'CY 2025',
};

export const mockForecastData: ForecastPoint[] = [
  { period: "Jan '26", actual: 1840, forecast: 1840, lowerBound: 1656, upperBound: 2024, isProjected: false },
  { period: "Feb '26", actual: 1620, forecast: 1620, lowerBound: 1458, upperBound: 1782, isProjected: false },
  { period: "Mar '26", actual: 1980, forecast: 1980, lowerBound: 1782, upperBound: 2178, isProjected: false },
  { period: "Apr '26", actual: 1840, forecast: 1840, lowerBound: 1656, upperBound: 2024, isProjected: false },
  { period: "May '26", actual: 2100, forecast: 2100, lowerBound: 1890, upperBound: 2310, isProjected: false },
  { period: "Jun '26", actual: 2280, forecast: 2280, lowerBound: 2052, upperBound: 2508, isProjected: false },
  { period: "Jul '26", actual: 2060, forecast: 2060, lowerBound: 1854, upperBound: 2266, isProjected: false },
  { period: "Aug '26", forecast: 2180, lowerBound: 1960, upperBound: 2400, isProjected: true },
  { period: "Sep '26", forecast: 2320, lowerBound: 2090, upperBound: 2550, isProjected: true },
  { period: "Oct '26", forecast: 2100, lowerBound: 1880, upperBound: 2320, isProjected: true },
  { period: "Nov '26", forecast: 1980, lowerBound: 1780, upperBound: 2180, isProjected: true },
  { period: "Dec '26", forecast: 1860, lowerBound: 1670, upperBound: 2050, isProjected: true },
];

export const mockForecastAnalytics: ForecastAnalyticsResponse = {
  data: mockForecastData,
  metric: 'Complaint Volume',
  unit: 'complaints/month',
  trend: 'down',
  confidence: 87,
  aiNarrative: 'Based on seasonal patterns and current resolution rates, complaint volume is forecast to decline through Q1 2027. Road complaints remain the primary driver. Ward 174 shows highest persistence.',
};

export const mockMapMarkers: MapMarker[] = [
  { id: 'm1',  lat: 12.9784, lng: 77.6408, type: 'complaint', count: 142, label: 'Indiranagar Pothole Cluster', severity: 'critical', status: 'In Progress' },
  { id: 'm2',  lat: 12.9352, lng: 77.6245, type: 'complaint', count: 98,  label: 'Koramangala Drainage Issue', severity: 'high',     status: 'Pending' },
  { id: 'm3',  lat: 12.9698, lng: 77.7499, type: 'project',   count: 1,   label: 'Whitefield Smart Road Project', severity: 'low',  status: 'Active' },
  { id: 'm4',  lat: 12.9260, lng: 77.6762, type: 'complaint', count: 124, label: 'Bellandur Water Logging', severity: 'critical', status: 'Escalated' },
  { id: 'm5',  lat: 12.9116, lng: 77.6389, type: 'vendor',    count: 3,   label: 'Apex Infra Depot HSR', severity: 'low',       status: 'Operational' },
  { id: 'm6',  lat: 12.9758, lng: 77.6096, type: 'workorder', count: 12,  label: 'MG Road Footpath Restoration', severity: 'medium', status: 'In Progress' },
  { id: 'm7',  lat: 12.9299, lng: 77.5820, type: 'complaint', count: 34,  label: 'Jayanagar Streetlight Defect', severity: 'medium', status: 'Resolved' },
  { id: 'm8',  lat: 12.8399, lng: 77.6770, type: 'project',   count: 1,   label: 'Electronic City Flyover Repair', severity: 'high', status: 'Active' },
  { id: 'm9',  lat: 12.9975, lng: 77.5530, type: 'workorder', count: 8,   label: 'Rajajinagar Pipe Replacement', severity: 'medium', status: 'Pending' },
  { id: 'm10', lat: 12.9716, lng: 77.5946, type: 'complaint', count: 188, label: 'CBD Traffic Signal Maintenance', severity: 'critical', status: 'In Progress' },
];

export const mockWardBoundaries: WardBoundary[] = [
  { wardId: 42,  wardName: 'CBD / MG Road',   center: [12.9716, 77.5946], intensity: 9,  complaints: 422 },
  { wardId: 174, wardName: 'Indiranagar',      center: [12.9784, 77.6408], intensity: 10, complaints: 388 },
  { wardId: 68,  wardName: 'Koramangala',      center: [12.9352, 77.6245], intensity: 8,  complaints: 342 },
  { wardId: 28,  wardName: 'Whitefield',       center: [12.9698, 77.7499], intensity: 7,  complaints: 298 },
  { wardId: 14,  wardName: 'Bellandur',        center: [12.9260, 77.6762], intensity: 8,  complaints: 276 },
  { wardId: 91,  wardName: 'HSR Layout',       center: [12.9116, 77.6389], intensity: 6,  complaints: 248 },
  { wardId: 5,   wardName: 'Jayanagar',        center: [12.9299, 77.5820], intensity: 4,  complaints: 218 },
  { wardId: 17,  wardName: 'Electronic City',  center: [12.8399, 77.6770], intensity: 5,  complaints: 178 },
  { wardId: 82,  wardName: 'Rajajinagar',      center: [12.9975, 77.5530], intensity: 6,  complaints: 168 },
  { wardId: 33,  wardName: 'Malleshwaram',     center: [13.0031, 77.5643], intensity: 5,  complaints: 204 },
];

export const mockMapAnalytics: MapAnalyticsResponse = {
  markers: mockMapMarkers,
  wardBoundaries: mockWardBoundaries,
  center: [12.9716, 77.5946],
  period: 'Jul 2026',
};

export const mockProjectTimeline: ProjectTimelineItem[] = [
  { id: 1, name: 'Road Repair - Indiranagar Sector 4', department: 'BBMP Roads', startDate: '2026-01-15', endDate: '2026-08-30', completionPct: 78, budget: 42000000, spent: 32700000, status: 'active', milestones: [{ date: '2026-02-15', label: 'Survey Done', done: true }, { date: '2026-04-30', label: '50% Complete', done: true }, { date: '2026-08-30', label: 'Handover', done: false }] },
  { id: 2, name: 'BWSSB Pipeline Upgrade - Zone 3',  department: 'BWSSB Water', startDate: '2026-03-01', endDate: '2026-10-31', completionPct: 45, budget: 85000000, spent: 38200000, status: 'active', milestones: [{ date: '2026-03-31', label: 'Design Approved', done: true }, { date: '2026-06-30', label: 'Phase 1 Done', done: true }, { date: '2026-10-31', label: 'Commissioning', done: false }] },
  { id: 3, name: 'Smart Streetlight - CBD',          department: 'BESCOM',      startDate: '2025-11-01', endDate: '2026-06-30', completionPct: 100,budget: 21000000, spent: 20800000, status: 'completed', milestones: [{ date: '2025-12-31', label: 'Procurement', done: true }, { date: '2026-03-31', label: 'Installation', done: true }, { date: '2026-06-30', label: 'Go Live', done: true }] },
  { id: 4, name: 'Solid Waste Processing Plant',     department: 'BBMP Waste',  startDate: '2026-05-01', endDate: '2027-04-30', completionPct: 18, budget: 240000000, spent: 43200000, status: 'active', milestones: [{ date: '2026-06-30', label: 'Foundation', done: true }, { date: '2026-12-31', label: 'Structure', done: false }, { date: '2027-04-30', label: 'Commission', done: false }] },
  { id: 5, name: 'Storm Drain Desilting - Phase 2',  department: 'Storm Water', startDate: '2026-06-15', endDate: '2026-09-30', completionPct: 5,  budget: 18000000, spent: 900000,   status: 'on_hold', milestones: [{ date: '2026-07-31', label: 'Mobilization', done: false }, { date: '2026-09-30', label: 'Completion', done: false }] },
  { id: 6, name: 'Footpath Repair - MG Road Stretch',department: 'BBMP Roads', startDate: '2026-02-01', endDate: '2026-07-15', completionPct: 92, budget: 9500000,  spent: 9400000,  status: 'overdue', milestones: [{ date: '2026-04-30', label: 'Phase 1', done: true }, { date: '2026-07-15', label: 'Final Handover', done: false }] },
];

export const mockProjectTimelineAnalytics: ProjectTimelineResponse = {
  projects: mockProjectTimeline,
  totalBudget: 415500000,
  totalSpent: 345200000,
  period: 'FY 2026',
};

export const mockCompareData: CompareAnalyticsResponse = {
  entityType: 'department',
  items: [
    { entityId: 'ROADS',  entityName: 'BBMP Roads',      metrics: { complaints: 842, resolvedPct: 74, slaCompliancePct: 71, mttrHours: 48, avgRating: 3.8, budget: 4850, spent: 4120 } },
    { entityId: 'WATER',  entityName: 'BWSSB Water',     metrics: { complaints: 548, resolvedPct: 82, slaCompliancePct: 79, mttrHours: 36, avgRating: 4.1, budget: 3200, spent: 2880 } },
    { entityId: 'BESCOM', entityName: 'BESCOM',           metrics: { complaints: 312, resolvedPct: 91, slaCompliancePct: 89, mttrHours: 18, avgRating: 4.4, budget: 2250, spent: 2410 } },
    { entityId: 'WASTE',  entityName: 'BBMP Waste',       metrics: { complaints: 421, resolvedPct: 68, slaCompliancePct: 64, mttrHours: 56, avgRating: 3.5, budget: 1800, spent: 1440 } },
    { entityId: 'STORM',  entityName: 'Storm Water',      metrics: { complaints: 198, resolvedPct: 77, slaCompliancePct: 74, mttrHours: 42, avgRating: 3.9, budget: 1200, spent: 960  } },
    { entityId: 'LIGHT',  entityName: 'Street Lighting',  metrics: { complaints: 87,  resolvedPct: 94, slaCompliancePct: 92, mttrHours: 12, avgRating: 4.6, budget: 850,  spent: 800  } },
  ],
  availableMetrics: [
    { key: 'complaints',       label: 'Total Complaints',   unit: '',   format: 'number'   },
    { key: 'resolvedPct',      label: 'Resolution %',       unit: '%',  format: 'percent'  },
    { key: 'slaCompliancePct', label: 'SLA Compliance %',   unit: '%',  format: 'percent'  },
    { key: 'mttrHours',        label: 'MTTR',               unit: 'h',  format: 'number'   },
    { key: 'avgRating',        label: 'Citizen Rating',     unit: '/5', format: 'number'   },
    { key: 'budget',           label: 'Budget (Lakhs)',      unit: 'L',  format: 'currency' },
    { key: 'spent',            label: 'Spent (Lakhs)',       unit: 'L',  format: 'currency' },
  ],
  period: 'Jul 2026',
};
