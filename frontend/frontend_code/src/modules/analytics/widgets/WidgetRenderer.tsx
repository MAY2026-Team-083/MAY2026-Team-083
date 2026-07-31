import { memo } from "react";
import type { WidgetId, AnalyticsFilters, KpiMetric } from "../types/analytics.types";
import {
  useAnalyticsKpis,
  useAiInsights,
  useComplaintVolume,
  useCategoryDistribution,
  useDepartmentPerformance,
  useSlaGauge,
  useVendorLeaderboard,
  useWardHeatmap,
  useResolutionTrend,
  useEscalationTrend,
  useBudgetAnalytics,
  useRevenueAnalytics,
  useForecastAnalytics,
  useProjectTimelineAnalytics,
  useMapAnalytics,
  useCompareAnalytics,
} from "../hooks/useAnalytics";

import { KpiCard } from "../components/KpiCard";
import { AiInsightsPanel } from "../components/AiInsightsPanel";
import { ComplaintVolumeChart } from "../components/ComplaintVolumeChart";
import { CategoryDonutChart } from "../components/CategoryDonutChart";
import { DepartmentRadarChart } from "../components/DepartmentRadarChart";
import { SlaGaugeChart } from "../components/SlaGaugeChart";
import { VendorLeaderboard } from "../components/VendorLeaderboard";
import { WardHeatmap } from "../components/WardHeatmap";
import { ResolutionTrendChart, EscalationTrendChart } from "../components/TrendCharts";
import { BudgetWaterfallChart } from "../components/BudgetWaterfallChart";
import { RevenueStackedAreaChart } from "../components/RevenueStackedAreaChart";
import { ForecastChart } from "../components/ForecastChart";
import { ProjectTimelineChart } from "../components/ProjectTimelineChart";
import { WardMapView } from "../components/WardMapView";
import { CompareModePanel } from "../components/CompareModePanel";

interface WidgetProps {
  filters: AnalyticsFilters;
  onDrillDown?: (type: string, payload: unknown) => void;
}

function KpisWidget({ filters, onDrillDown }: WidgetProps) {
  const q = useAnalyticsKpis(filters);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {(q.data?.metrics ?? []).map((m: KpiMetric) => (
        <KpiCard key={m.id} metric={m} onClick={() => onDrillDown?.("kpi", m)} />
      ))}
    </div>
  );
}

function AiInsightsWidget({ filters }: WidgetProps) {
  const q = useAiInsights(filters);
  return <AiInsightsPanel insights={q.data?.insights} generatedAt={q.data?.generatedAt} isLoading={q.isLoading} />;
}

function ComplaintVolumeWidget({ filters, onDrillDown }: WidgetProps) {
  const q = useComplaintVolume(filters);
  return (
    <ComplaintVolumeChart
      data={q.data?.data}
      totalCurrentYear={q.data?.totalCurrentYear}
      yoyChangePct={q.data?.yoyChangePct}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
      onBarClick={(period) => onDrillDown?.("volume_period", period)}
    />
  );
}

function CategoryDistributionWidget({ filters, onDrillDown }: WidgetProps) {
  const q = useCategoryDistribution(filters);
  return (
    <CategoryDonutChart
      slices={q.data?.slices}
      total={q.data?.totalComplaints}
      period={q.data?.period}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
      onSliceClick={(cat) => onDrillDown?.("category", cat)}
    />
  );
}

function DepartmentPerformanceWidget({ filters, onDrillDown }: WidgetProps) {
  const q = useDepartmentPerformance(filters);
  return (
    <DepartmentRadarChart
      departments={q.data?.departments}
      cityAvgResolved={q.data?.cityAvgResolved}
      cityAvgMttr={q.data?.cityAvgMttr}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
      onDeptClick={(id, name) => onDrillDown?.("department", { id, name })}
    />
  );
}

function SlaGaugeWidget({ filters }: WidgetProps) {
  const q = useSlaGauge(filters);
  return <SlaGaugeChart data={q.data?.data} period={q.data?.period} isLoading={q.isLoading} isError={q.isError} onRetry={q.refetch} />;
}

function VendorLeaderboardWidget({ filters }: WidgetProps) {
  const q = useVendorLeaderboard(filters);
  return <VendorLeaderboard vendors={q.data?.vendors} period={q.data?.period} isLoading={q.isLoading} isError={q.isError} onRetry={q.refetch} />;
}

function WardHeatmapWidget({ filters, onDrillDown }: WidgetProps) {
  const q = useWardHeatmap(filters);
  return (
    <WardHeatmap
      wards={q.data?.wards}
      total={q.data?.totalComplaints}
      period={q.data?.period}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
      onWardClick={(id, name) => onDrillDown?.("ward", { id, name })}
    />
  );
}

function ResolutionTrendWidget({ filters }: WidgetProps) {
  const q = useResolutionTrend(filters);
  return <ResolutionTrendChart data={q.data?.data} currentAvg={q.data?.currentAvg} target={q.data?.target} isLoading={q.isLoading} isError={q.isError} onRetry={q.refetch} />;
}

function EscalationTrendWidget({ filters }: WidgetProps) {
  const q = useEscalationTrend(filters);
  return <EscalationTrendChart data={q.data?.data} totalEscalations={q.data?.totalEscalations} isLoading={q.isLoading} isError={q.isError} onRetry={q.refetch} />;
}

function BudgetWaterfallWidget({ filters }: WidgetProps) {
  const q = useBudgetAnalytics(filters);
  return (
    <BudgetWaterfallChart
      data={q.data?.items}
      totalAllocated={q.data?.totalAllocated}
      totalSpent={q.data?.totalSpent}
      overallPct={q.data?.overallPct}
      period={q.data?.period}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
    />
  );
}

function RevenueAreaWidget({ filters }: WidgetProps) {
  const q = useRevenueAnalytics(filters);
  return (
    <RevenueStackedAreaChart
      data={q.data?.data}
      totalRevenue={q.data?.totalRevenue}
      totalExpenses={q.data?.totalExpenses}
      avgUtilization={q.data?.avgUtilization}
      period={q.data?.period}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
    />
  );
}

function ForecastWidget({ filters }: WidgetProps) {
  const q = useForecastAnalytics(filters);
  return (
    <ForecastChart
      data={q.data?.data}
      metric={q.data?.metric}
      unit={q.data?.unit}
      trend={q.data?.trend}
      confidence={q.data?.confidence}
      aiNarrative={q.data?.aiNarrative}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
    />
  );
}

function ProjectTimelineWidget({ filters, onDrillDown }: WidgetProps) {
  const q = useProjectTimelineAnalytics(filters);
  return (
    <ProjectTimelineChart
      projects={q.data?.projects}
      totalBudget={q.data?.totalBudget}
      totalSpent={q.data?.totalSpent}
      period={q.data?.period}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
      onProjectClick={(id) => onDrillDown?.("project", id)}
    />
  );
}

function WardMapWidget({ filters, onDrillDown }: WidgetProps) {
  const q = useMapAnalytics(filters);
  return (
    <WardMapView
      markers={q.data?.markers}
      wardBoundaries={q.data?.wardBoundaries}
      center={q.data?.center}
      period={q.data?.period}
      isLoading={q.isLoading}
      isError={q.isError}
      onRetry={q.refetch}
      onMarkerClick={(m) => onDrillDown?.("map_marker", m)}
    />
  );
}

function CompareModeWidget({ filters }: WidgetProps) {
  const q = useCompareAnalytics(filters);
  return <CompareModePanel data={q.data} isLoading={q.isLoading} isError={q.isError} onRetry={q.refetch} />;
}

interface WidgetRendererProps {
  widgetId: WidgetId;
  filters: AnalyticsFilters;
  onDrillDown?: (type: string, payload: unknown) => void;
}

function WidgetRendererInner({ widgetId, filters, onDrillDown }: WidgetRendererProps) {
  switch (widgetId) {
    case "kpis": return <KpisWidget filters={filters} onDrillDown={onDrillDown} />;
    case "ai_insights": return <AiInsightsWidget filters={filters} onDrillDown={onDrillDown} />;
    case "complaint_volume": return <ComplaintVolumeWidget filters={filters} onDrillDown={onDrillDown} />;
    case "category_distribution": return <CategoryDistributionWidget filters={filters} onDrillDown={onDrillDown} />;
    case "department_performance": return <DepartmentPerformanceWidget filters={filters} onDrillDown={onDrillDown} />;
    case "sla_gauge": return <SlaGaugeWidget filters={filters} onDrillDown={onDrillDown} />;
    case "vendor_leaderboard": return <VendorLeaderboardWidget filters={filters} onDrillDown={onDrillDown} />;
    case "ward_heatmap": return <WardHeatmapWidget filters={filters} onDrillDown={onDrillDown} />;
    case "resolution_trend": return <ResolutionTrendWidget filters={filters} onDrillDown={onDrillDown} />;
    case "escalation_trend": return <EscalationTrendWidget filters={filters} onDrillDown={onDrillDown} />;
    case "budget_waterfall": return <BudgetWaterfallWidget filters={filters} onDrillDown={onDrillDown} />;
    case "revenue_area": return <RevenueAreaWidget filters={filters} onDrillDown={onDrillDown} />;
    case "forecast": return <ForecastWidget filters={filters} onDrillDown={onDrillDown} />;
    case "project_timeline": return <ProjectTimelineWidget filters={filters} onDrillDown={onDrillDown} />;
    case "ward_map": return <WardMapWidget filters={filters} onDrillDown={onDrillDown} />;
    case "compare_mode": return <CompareModeWidget filters={filters} onDrillDown={onDrillDown} />;
    default: return null;
  }
}

export const WidgetRenderer = memo(WidgetRendererInner);
