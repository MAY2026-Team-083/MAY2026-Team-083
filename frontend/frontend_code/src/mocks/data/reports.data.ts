import { Priority } from "@/types/enums";
import type {
  AnalyticsKpiSummary,
  CategoryDistributionSlice,
  ComplaintTrendPoint,
  DepartmentPerformance,
  PriorityDistributionSlice,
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
