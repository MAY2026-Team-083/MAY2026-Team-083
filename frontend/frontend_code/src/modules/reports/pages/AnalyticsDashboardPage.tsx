import { PageHeader } from "@/components/page/PageHeader";
import { StatCard } from "@/components/page/StatCard";
import { Card } from "@/components/ui/Card";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { LineChart } from "@/components/charts/LineChart";
import { DonutChart } from "@/components/charts/DonutChart";
import { BarChart } from "@/components/charts/BarChart";
import { colors } from "@/theme/colors";
import { Priority } from "@/types/enums";
import type { DepartmentPerformanceStatus } from "../types";
import {
  useAnalyticsKpiSummary,
  useCategoryDistribution,
  useComplaintTrends,
  useDepartmentPerformance,
  usePriorityDistribution,
  useResolutionTrends,
} from "../hooks/useKpiDashboard";

// Categorical palette for category distribution — validated for adjacent + wrap-around
// CVD/contrast safety at 4 slots (see dataviz skill: references/palette.md method).
const CATEGORY_COLORS: Record<string, string> = {
  "Waste Management": "#004ac6",
  "Water Supply":      "#0f9b8e",
  "Roads & Potholes":  "#bc4800",
  "Street Lighting":   "#eda100",
};

const PRIORITY_LABELS: Record<Priority, string> = {
  [Priority.LOW]:      "Low",
  [Priority.MEDIUM]:   "Medium",
  [Priority.HIGH]:     "High",
  [Priority.CRITICAL]: "Critical",
};

const DEPT_STATUS: Record<DepartmentPerformanceStatus, { text: string; color: string }> = {
  ON_TARGET:     { text: "ON TARGET",     color: "#0ca30c" },
  WARNING:       { text: "WARNING",       color: "#fab219" },
  EXCEEDS_LIMIT: { text: "EXCEEDS LIMIT", color: "#d03b3b" },
};

export function AnalyticsDashboardPage() {
  const kpi          = useAnalyticsKpiSummary();
  const complaints    = useComplaintTrends();
  const resolution    = useResolutionTrends();
  const departments    = useDepartmentPerformance();
  const categories    = useCategoryDistribution();
  const priorities    = usePriorityDistribution();

  const topCategory = categories.data
    ? [...categories.data].sort((a, b) => b.pct - a.pct)[0]
    : undefined;

  const topDept = departments.data
    ? [...departments.data].sort((a, b) => b.resolvedPct - a.resolvedPct)[0]
    : undefined;
  const bottleneckDept = departments.data
    ? [...departments.data].sort((a, b) => a.resolvedPct - b.resolvedPct)[0]
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Governance Analytics"
        subtitle="Real-time performance metrics across complaints, resolutions, and departments."
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon="analytics"       label="Total Complaints" value={kpi.data?.totalComplaints ?? "–"} tone="primary" />
        <StatCard icon="check_circle"    label="Resolution Rate"  value={kpi.data ? `${kpi.data.resolutionRatePct}%` : "–"} trend={kpi.data?.resolutionRateTrend} tone="green" />
        <StatCard icon="timer"           label="Avg. Resolution"  value={kpi.data ? `${kpi.data.avgResolutionDays}d` : "–"} trend={kpi.data?.avgResolutionTrend} tone="blue" />
        <StatCard icon="assignment_late" label="Overdue"          value={kpi.data?.overdueCount ?? "–"} trend={kpi.data?.overdueTrend} tone="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-6">
          <h3 className="text-title-md font-bold text-on-surface">Complaint Volume Trends</h3>
          <p className="text-body-sm text-on-surface-variant mt-1 mb-4">Reports filed per month, last 6 months.</p>
          {complaints.isLoading && <LoadingSpinner />}
          {complaints.data && (
            <LineChart
              data={complaints.data}
              xKey="period"
              yKey="count"
              color={colors.primary}
              valueFormatter={(v) => `${v}`}
            />
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-title-md font-bold text-on-surface">Complaint Categories</h3>
          <p className="text-body-sm text-on-surface-variant mt-1 mb-4">Distribution of grievance types.</p>
          {categories.isLoading && <LoadingSpinner />}
          {categories.data && topCategory && (
            <DonutChart
              data={categories.data.map((c) => ({
                label: c.category,
                value: c.count,
                pct:   c.pct,
                color: CATEGORY_COLORS[c.category] ?? colors.outline,
              }))}
              centerValue={`${topCategory.pct}%`}
              centerLabel={topCategory.category.split(" ")[0]}
            />
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-6">
          <h3 className="text-title-md font-bold text-on-surface">Resolution Time Trends</h3>
          <p className="text-body-sm text-on-surface-variant mt-1 mb-4">Average days to resolve, last 6 months.</p>
          {resolution.isLoading && <LoadingSpinner />}
          {resolution.data && (
            <LineChart
              data={resolution.data}
              xKey="period"
              yKey="avgResolutionDays"
              color={colors.primary}
              valueFormatter={(v) => `${v}d`}
            />
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-title-md font-bold text-on-surface">Priority Distribution</h3>
          <p className="text-body-sm text-on-surface-variant mt-1 mb-4">Share of complaints by priority level.</p>
          {priorities.isLoading && <LoadingSpinner />}
          {priorities.data && (
            <BarChart
              items={priorities.data.map((p) => ({
                label:      PRIORITY_LABELS[p.priority],
                value:      p.pct,
                color:      colors.priority[p.priority].dot,
                valueLabel: `${p.pct}%`,
                footerLeft: `${p.count} complaints`,
              }))}
            />
          )}
        </Card>
      </div>

      <Card className="p-6">
        <h3 className="text-title-md font-bold text-on-surface">Department Performance</h3>
        <p className="text-body-sm text-on-surface-variant mt-1 mb-6">Efficiency metrics by governance body.</p>
        {departments.isLoading && <LoadingSpinner />}
        {departments.data && (
          <>
            <BarChart
              items={departments.data.map((d) => ({
                label:       d.name,
                value:       d.resolvedPct,
                color:       DEPT_STATUS[d.status].color,
                valueLabel:  `${d.resolvedPct}% Resolved`,
                footerLeft:  `MTTR: ${d.mttrHours}h`,
                footerRight: { text: DEPT_STATUS[d.status].text, color: DEPT_STATUS[d.status].color },
              }))}
            />
            {topDept && bottleneckDept && (
              <div className="mt-6 pt-6 border-t border-outline-variant grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-outline uppercase tracking-wider">Top Performing Dept</p>
                  <p className="text-title-md font-bold text-primary">{topDept.name}</p>
                  <p className="text-body-sm text-on-surface-variant">{topDept.resolvedPct}% resolved, MTTR {topDept.mttrHours}h</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-outline uppercase tracking-wider">Bottleneck Dept</p>
                  <p className="text-title-md font-bold text-tertiary">{bottleneckDept.name}</p>
                  <p className="text-body-sm text-on-surface-variant">{bottleneckDept.resolvedPct}% resolved, MTTR {bottleneckDept.mttrHours}h</p>
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
