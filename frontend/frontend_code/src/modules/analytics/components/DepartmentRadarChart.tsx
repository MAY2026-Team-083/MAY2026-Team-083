// ─────────────────────────────────────────────────────────────────────────────
// Department Performance Chart — Radar + Horizontal Bar switcher
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LabelList,
} from "recharts";
import type { DepartmentPerformancePoint } from "../types/analytics.types";
import {
  AnalyticsTooltip, ChartError, ChartSkeleton, ChartTypeToggle,
} from "./ChartPrimitives";
import { SLA_STATUS_COLOR, fmtCurrency } from "../utils/chart.utils";

type DeptChartType = "radar" | "bar";

interface DepartmentRadarChartProps {
  departments?: DepartmentPerformancePoint[];
  cityAvgResolved?: number;
  cityAvgMttr?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onDeptClick?: (deptId: number, name: string) => void;
}

const CHART_OPTS: { value: DeptChartType; icon: string; label: string }[] = [
  { value: "radar", icon: "radar",     label: "Radar Chart"      },
  { value: "bar",   icon: "bar_chart", label: "Horizontal Bar"   },
];

const STATUS_LABEL: Record<string, string> = {
  ON_TARGET:    "On Target",
  WARNING:      "At Risk",
  EXCEEDS_LIMIT:"SLA Breach",
};

function DepartmentRadarChartInner({
  departments, cityAvgResolved, cityAvgMttr, isLoading, isError, onRetry, onDeptClick,
}: DepartmentRadarChartProps) {
  const [chartType, setChartType] = useState<DeptChartType>("bar");
  const [metric, setMetric] = useState<"resolvedPct" | "slaCompliancePct" | "avgCitizenRating">("resolvedPct");

  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!departments || departments.length === 0) return <ChartSkeleton />;

  // Radar needs scalar data
  const radarData = departments.map((d) => ({
    dept: d.shortName,
    Resolved: d.resolvedPct,
    SLA: d.slaCompliancePct,
    Rating: d.avgCitizenRating * 20, // scale 0-5 → 0-100
  }));

  const METRIC_OPTS: { value: typeof metric; label: string }[] = [
    { value: "resolvedPct",       label: "Resolution %"  },
    { value: "slaCompliancePct",  label: "SLA %"          },
    { value: "avgCitizenRating",  label: "Citizen Rating" },
  ];

  const metricLabel = {
    resolvedPct: "Resolution %",
    slaCompliancePct: "SLA Compliance %",
    avgCitizenRating: "Citizen Rating",
  }[metric];

  const sorted = [...departments].sort((a, b) => b[metric] - a[metric]);

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Department Performance</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            City avg: {cityAvgResolved}% resolved · {cityAvgMttr}h MTTR
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40">
            {METRIC_OPTS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={metric === opt.value}
                onClick={() => setMetric(opt.value)}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all ${
                  metric === opt.value ? "bg-blue-600 text-white" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <ChartTypeToggle options={CHART_OPTS} value={chartType} onChange={setChartType} />
        </div>
      </div>

      {/* Chart */}
      {chartType === "radar" ? (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(255,255,255,0.08)" />
              <PolarAngleAxis
                dataKey="dept"
                tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
              />
              <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} stroke="transparent" />
              <Radar name="Resolution %" dataKey="Resolved" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.18} strokeWidth={2} />
              <Radar name="SLA %"        dataKey="SLA"      stroke="#22c55e" fill="#22c55e" fillOpacity={0.14} strokeWidth={2} />
              <Radar name="Rating×20"    dataKey="Rating"   stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.10} strokeWidth={2} />
              <Tooltip
                formatter={(v: number, n: string) => [
                  n === "Rating×20" ? (v / 20).toFixed(1) + " / 5" : `${v}%`,
                  n,
                ]}
                contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-outline-variant)", borderRadius: "12px", fontSize: "11px" }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={sorted}
              margin={{ top: 4, right: 40, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="shortName" width={88} tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }} tickLine={false} axisLine={false} />
              <Tooltip
                content={(props) => (
                  <AnalyticsTooltip
                    {...props}
                    formatter={(v, _n) => [metric === "avgCitizenRating" ? `${v} / 5` : `${v}%`, metricLabel]}
                  />
                )}
                cursor={{ fill: "rgba(255,255,255,0.04)" }}
              />
              <Bar
                dataKey={metric}
                radius={[0, 4, 4, 0]}
                maxBarSize={18}
                onClick={(d: DepartmentPerformancePoint) => onDeptClick?.(d.departmentId, d.name)}
                style={{ cursor: onDeptClick ? "pointer" : "default" }}
              >
                {sorted.map((d) => (
                  <Cell key={d.departmentId} fill={SLA_STATUS_COLOR[d.status] ?? "#3b82f6"} />
                ))}
                <LabelList
                  dataKey={metric}
                  position="right"
                  formatter={(v: number) => metric === "avgCitizenRating" ? `${v.toFixed(1)}★` : `${v}%`}
                  style={{ fontSize: 10, fontWeight: 800, fill: "var(--color-on-surface-variant)" }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Status legend */}
      <div className="flex items-center gap-4 pt-2 border-t border-outline-variant/30">
        {Object.entries(STATUS_LABEL).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1.5 text-[10px] font-bold text-on-surface-variant">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: SLA_STATUS_COLOR[k] }} />
            {v}
          </span>
        ))}
      </div>

      {/* Department Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs font-medium">
          <thead>
            <tr className="text-[10px] font-black text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/30">
              <th className="text-left pb-2 pr-4">Department</th>
              <th className="text-right pb-2 pr-4">Resolved %</th>
              <th className="text-right pb-2 pr-4">SLA %</th>
              <th className="text-right pb-2 pr-4">MTTR</th>
              <th className="text-right pb-2 pr-4">Budget</th>
              <th className="text-right pb-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/20">
            {departments.map((d) => (
              <tr
                key={d.departmentId}
                onClick={() => onDeptClick?.(d.departmentId, d.name)}
                className={`hover:bg-surface-container-low transition-colors ${onDeptClick ? "cursor-pointer" : ""}`}
              >
                <td className="py-2.5 pr-4 font-bold text-on-surface">{d.shortName}</td>
                <td className="py-2.5 pr-4 text-right font-extrabold text-on-surface">{d.resolvedPct}%</td>
                <td className="py-2.5 pr-4 text-right" style={{ color: SLA_STATUS_COLOR[d.status] }}>{d.slaCompliancePct}%</td>
                <td className="py-2.5 pr-4 text-right text-on-surface-variant">{d.mttrHours}h</td>
                <td className="py-2.5 pr-4 text-right text-on-surface-variant">{fmtCurrency(d.budget)}</td>
                <td className="py-2.5 text-right">
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black" style={{ backgroundColor: SLA_STATUS_COLOR[d.status] + "22", color: SLA_STATUS_COLOR[d.status] }}>
                    {STATUS_LABEL[d.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const DepartmentRadarChart = memo(DepartmentRadarChartInner);
