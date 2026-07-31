// ─────────────────────────────────────────────────────────────────────────────
// Analytics MSW Handlers — All BI Dashboard Endpoints
// ─────────────────────────────────────────────────────────────────────────────
import { http, HttpResponse } from "msw";
import {
  mockKpiMetrics,
  mockComplaintVolumeTrends,
  mockCategoryDistribution,
  mockDepartmentPerformance,
  mockVendorLeaderboard,
  mockWardHeatmap,
  mockSlaGaugeData,
  mockResolutionTrends,
  mockEscalationTrends,
  mockAiInsights,
  mockBudgetAnalytics,
  mockRevenueAnalytics,
  mockForecastAnalytics,
  mockMapAnalytics,
  mockProjectTimelineAnalytics,
  mockCompareData,
} from "@/modules/analytics/mock/analytics.data";
import type {
  AiInsightsResponse,
  AnalyticsKpiResponse,
  CategoryDistributionResponse,
  ComplaintVolumeResponse,
  DepartmentPerformanceResponse,
  EscalationTrendResponse,
  ResolutionTrendResponse,
  SlaGaugeResponse,
  VendorLeaderboardResponse,
  WardHeatmapResponse,
} from "@/modules/analytics/types/analytics.types";

const BASE = "*/api/v1/analytics";

export const analyticsHandlers = [
  // ── KPIs ────────────────────────────────────────────────────────────────
  http.get(`${BASE}/kpis`, () => {
    const response: AnalyticsKpiResponse = { metrics: mockKpiMetrics };
    return HttpResponse.json(response);
  }),

  // ── Complaint Volume Trends ─────────────────────────────────────────────
  http.get(`${BASE}/complaint-volume`, ({ request }) => {
    const url = new URL(request.url);
    const dept = url.searchParams.get("department");
    let data = mockComplaintVolumeTrends;
    if (dept && dept !== "ALL") {
      const factor = dept === "ROADS" ? 0.35 : dept === "WASTE" ? 0.28 : dept === "WATER" ? 0.19 : 0.18;
      data = data.map((p) => ({
        ...p,
        currentYear: Math.round(p.currentYear * factor),
        lastYear: Math.round(p.lastYear * factor),
        resolved: Math.round(p.resolved * factor),
        pending: Math.round(p.pending * factor),
      }));
    }
    const totalCurrent = data.reduce((s, p) => s + p.currentYear, 0);
    const totalLast    = data.reduce((s, p) => s + p.lastYear, 0);
    const response: ComplaintVolumeResponse = {
      data,
      totalCurrentYear: totalCurrent,
      totalLastYear: totalLast,
      yoyChangePct: Math.round(((totalCurrent - totalLast) / totalLast) * 100 * 10) / 10,
    };
    return HttpResponse.json(response);
  }),

  // ── Category Distribution ───────────────────────────────────────────────
  http.get(`${BASE}/categories`, ({ request }) => {
    const url = new URL(request.url);
    const dept = url.searchParams.get("department");
    let slices = mockCategoryDistribution;
    if (dept === "ROADS") {
      slices = slices.map((s) =>
        s.category === "Roads & Potholes" ? { ...s, pct: 68, count: Math.round(s.count * 1.8) } : s
      );
    }
    const total = slices.reduce((sum, s) => sum + s.count, 0);
    const response: CategoryDistributionResponse = {
      slices,
      totalComplaints: total,
      period: "Jul 2026",
    };
    return HttpResponse.json(response);
  }),

  // ── Department Performance ──────────────────────────────────────────────
  http.get(`${BASE}/departments`, () => {
    const cityAvgResolved = Math.round(
      mockDepartmentPerformance.reduce((s, d) => s + d.resolvedPct, 0) / mockDepartmentPerformance.length
    );
    const cityAvgMttr = Math.round(
      (mockDepartmentPerformance.reduce((s, d) => s + d.mttrHours, 0) / mockDepartmentPerformance.length) * 10
    ) / 10;
    const response: DepartmentPerformanceResponse = {
      departments: mockDepartmentPerformance,
      cityAvgResolved,
      cityAvgMttr,
      period: "Jul 2026",
    };
    return HttpResponse.json(response);
  }),

  // ── Vendor Leaderboard ──────────────────────────────────────────────────
  http.get(`${BASE}/vendors`, () => {
    const response: VendorLeaderboardResponse = {
      vendors: mockVendorLeaderboard,
      period: "Q2 2026",
    };
    return HttpResponse.json(response);
  }),

  // ── Ward Heatmap ────────────────────────────────────────────────────────
  http.get(`${BASE}/wards`, () => {
    const total = mockWardHeatmap.reduce((s, w) => s + w.complaints, 0);
    const response: WardHeatmapResponse = {
      wards: mockWardHeatmap,
      period: "Jul 2026",
      totalComplaints: total,
    };
    return HttpResponse.json(response);
  }),

  // ── SLA Gauge ───────────────────────────────────────────────────────────
  http.get(`${BASE}/sla`, () => {
    const response: SlaGaugeResponse = {
      data: mockSlaGaugeData,
      period: "Jul 2026",
    };
    return HttpResponse.json(response);
  }),

  // ── Resolution Trend ────────────────────────────────────────────────────
  http.get(`${BASE}/resolution-trend`, () => {
    const latest = mockResolutionTrends[mockResolutionTrends.length - 1];
    const prev   = mockResolutionTrends[mockResolutionTrends.length - 2];
    const response: ResolutionTrendResponse = {
      data: mockResolutionTrends,
      currentAvg: latest.avgDays,
      target: latest.target,
      trend: latest.avgDays < prev.avgDays ? "down" : "up",
    };
    return HttpResponse.json(response);
  }),

  // ── Escalation Trend ────────────────────────────────────────────────────
  http.get(`${BASE}/escalations`, () => {
    const total = mockEscalationTrends.reduce((s, p) => s + p.escalations, 0);
    const latest = mockEscalationTrends[mockEscalationTrends.length - 1];
    const prev   = mockEscalationTrends[mockEscalationTrends.length - 2];
    const response: EscalationTrendResponse = {
      data: mockEscalationTrends,
      totalEscalations: total,
      trend: latest.escalations < prev.escalations ? "down" : "up",
    };
    return HttpResponse.json(response);
  }),

  // ── AI Insights ─────────────────────────────────────────────────────────
  http.get(`${BASE}/insights`, ({ request }) => {
    const url = new URL(request.url);
    const dept = url.searchParams.get("department");
    let insights = mockAiInsights;
    if (dept && dept !== "ALL") {
      insights = insights.filter(
        (i) => !i.department || i.department.includes(dept === "ROADS" ? "Roads" : dept === "WATER" ? "Water" : dept === "WASTE" ? "Waste" : dept)
      );
    }
    const response: AiInsightsResponse = {
      insights,
      generatedAt: new Date().toISOString(),
    };
    return HttpResponse.json(response);
  }),

  // ── Budget Analytics ────────────────────────────────────────────────────
  http.get(`${BASE}/budget`, () => {
    return HttpResponse.json(mockBudgetAnalytics);
  }),

  // ── Revenue Analytics ───────────────────────────────────────────────────
  http.get(`${BASE}/revenue`, () => {
    return HttpResponse.json(mockRevenueAnalytics);
  }),

  // ── Forecast Analytics ──────────────────────────────────────────────────
  http.get(`${BASE}/forecast`, () => {
    return HttpResponse.json(mockForecastAnalytics);
  }),

  // ── Map Analytics ───────────────────────────────────────────────────────
  http.get(`${BASE}/map`, () => {
    return HttpResponse.json(mockMapAnalytics);
  }),

  // ── Project Timeline Analytics ──────────────────────────────────────────
  http.get(`${BASE}/projects`, () => {
    return HttpResponse.json(mockProjectTimelineAnalytics);
  }),

  // ── Compare Analytics ───────────────────────────────────────────────────
  http.get(`${BASE}/compare`, () => {
    return HttpResponse.json(mockCompareData);
  }),

  // ── Legacy analytics endpoint (backwards compat) ────────────────────────
  http.get("*/api/v1/analytics", () => {
    return HttpResponse.json({
      data: {
        complaintTrends: mockComplaintVolumeTrends.map((p) => ({ name: p.period, value: p.currentYear })),
        statusDistribution: [
          { name: "Pending",     value: 35  },
          { name: "In Progress", value: 20  },
          { name: "Resolved",    value: 585 },
          { name: "Closed",      value: 280 },
        ],
        departmentComplaints: mockDepartmentPerformance.map((d) => ({
          name: d.shortName, value: d.openComplaints,
        })),
        monthlyPerformance: mockComplaintVolumeTrends.slice(-6).map((p) => ({
          name: p.period, value: p.currentYear,
        })),
        resolutionTimeTrends: mockResolutionTrends.slice(-4).map((p) => ({
          name: p.period, value: p.avgDays,
        })),
      },
    });
  }),
];
