// ─────────────────────────────────────────────────────────────────────────────
// WidgetRenderer — Dynamic resolver mapping widgetId to component + API query
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import type { AnalyticsFilters, WidgetId } from "../types/analytics.types";
import {
  useAiInsights,
  useAnalyticsKpis,
  useBudgetAnalytics,
  useCategoryDistribution,
  useCompareAnalytics,
  useComplaintVolume,
  useDepartmentPerformance,
  useEscalationTrend,
  useForecastAnalytics,
  useMapAnalytics,
  useProjectTimelineAnalytics,
  useResolutionTrend,
  useRevenueAnalytics,
  useSlaGauge,
  useVendorLeaderboard,
  useWardHeatmap,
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

interface WidgetRendererProps {
  widgetId: WidgetId;
  filters: AnalyticsFilters;
  onDrillDown?: (type: string, payload: unknown) => void;
}

function WidgetRendererInner({ widgetId, filters, onDrillDown }: WidgetRendererProps) {
  switch (widgetId) {
    case "kpis": {
      const q = useAnalyticsKpis(filters);
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {(q.data?.metrics ?? []).map((m) => (
            <KpiCard key={m.id} metric={m} onClick={() => onDrillDown?.("kpi", m)} />
          ))}
        </div>
      );
    }

    case "ai_insights": {
      const q = useAiInsights(filters);
      return (
        <AiInsightsPanel
          insights={q.data?.insights}
          generatedAt={q.data?.generatedAt}
          isLoading={q.isLoading}
        />
      );
    }

    case "complaint_volume": {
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

    case "category_distribution": {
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

    case "department_performance": {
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

    case "sla_gauge": {
      const q = useSlaGauge(filters);
      return (
        <SlaGaugeChart
          data={q.data?.data}
          period={q.data?.period}
          isLoading={q.isLoading}
          isError={q.isError}
          onRetry={q.refetch}
        />
      );
    }

    case "vendor_leaderboard": {
      const q = useVendorLeaderboard(filters);
      return (
        <VendorLeaderboard
          vendors={q.data?.vendors}
          period={q.data?.period}
          isLoading={q.isLoading}
          isError={q.isError}
          onRetry={q.refetch}
        />
      );
    }

    case "ward_heatmap": {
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

    case "resolution_trend": {
      const q = useResolutionTrend(filters);
      return (
        <ResolutionTrendChart
          data={q.data?.data}
          currentAvg={q.data?.currentAvg}
          target={q.data?.target}
          isLoading={q.isLoading}
          isError={q.isError}
          onRetry={q.refetch}
        />
      );
    }

    case "escalation_trend": {
      const q = useEscalationTrend(filters);
      return (
        <EscalationTrendChart
          data={q.data?.data}
          totalEscalations={q.data?.totalEscalations}
          isLoading={q.isLoading}
          isError={q.isError}
          onRetry={q.refetch}
        />
      );
    }

    case "budget_waterfall": {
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

    case "revenue_area": {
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

    case "forecast": {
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

    case "project_timeline": {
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

    case "ward_map": {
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

    case "compare_mode": {
      const q = useCompareAnalytics(filters);
      return (
        <CompareModePanel
          data={q.data}
          isLoading={q.isLoading}
          isError={q.isError}
          onRetry={q.refetch}
        />
      );
    }

    default:
      return null;
  }
}

export const WidgetRenderer = memo(WidgetRendererInner);
