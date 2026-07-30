// ─────────────────────────────────────────────────────────────────────────────
// Complaint Volume Chart — Bar / Line / Area / Stacked switcher (Recharts)
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import {
  AreaChart, BarChart, LineChart,
  Area, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, Brush,
} from "recharts";
import type { ComplaintVolumeTrendPoint } from "../types/analytics.types";
import {
  AnalyticsTooltip, ChartEmpty, ChartError, ChartSkeleton, ChartTypeToggle,
} from "./ChartPrimitives";

type VolumeChartType = "bar" | "line" | "area" | "stacked";

interface ComplaintVolumeChartProps {
  data?: ComplaintVolumeTrendPoint[];
  totalCurrentYear?: number;
  yoyChangePct?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onBarClick?: (category: string) => void;
}

const CHART_OPTS: { value: VolumeChartType; icon: string; label: string }[] = [
  { value: "bar",     icon: "bar_chart",           label: "Bar Chart"   },
  { value: "line",    icon: "show_chart",           label: "Line Chart"  },
  { value: "area",    icon: "area_chart",           label: "Area Chart"  },
  { value: "stacked", icon: "stacked_bar_chart",    label: "Stacked Bar" },
];

function ComplaintVolumeChartInner({
  data, totalCurrentYear, yoyChangePct, isLoading, isError, onRetry, onBarClick,
}: ComplaintVolumeChartProps) {
  const [chartType, setChartType] = useState<VolumeChartType>("bar");
  const [brushActive, setBrushActive] = useState(false);

  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data || data.length === 0) return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm">
      <ChartEmpty />
    </div>
  );

  const yoyClass = (yoyChangePct ?? 0) > 0 ? "text-red-400" : "text-emerald-400";
  const yoyPrefix = (yoyChangePct ?? 0) > 0 ? "▲" : "▼";

  function renderChart() {
    const common = {
      data,
      margin: { top: 8, right: 16, left: -8, bottom: 0 },
    };
    const xAxis = (
      <XAxis
        dataKey="period"
        tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
        tickLine={false}
        axisLine={false}
      />
    );
    const yAxis = (
      <YAxis
        tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
        tickLine={false}
        axisLine={false}
        width={32}
      />
    );
    const grid   = <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />;
    const legend = <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} iconType="circle" iconSize={8} />;
    const brushEl = brushActive ? (
      <Brush dataKey="period" height={20} stroke="rgba(59,130,246,0.3)" fill="rgba(59,130,246,0.05)" travellerWidth={6} />
    ) : null;
    const tooltip = (
      <Tooltip
        content={(props) => (
          <AnalyticsTooltip
            {...props}
            formatter={(v, n) => [v.toLocaleString("en-IN"), n === "currentYear" ? "This Year" : n === "lastYear" ? "Last Year" : n === "resolved" ? "Resolved" : "Pending"]}
          />
        )}
        cursor={{ fill: "rgba(255,255,255,0.04)" }}
      />
    );

    if (chartType === "bar") {
      return (
        <BarChart {...common}>
          {grid}{xAxis}{yAxis}{tooltip}{legend}{brushEl}
          <Bar dataKey="currentYear" name="This Year" fill="#3b82f6" radius={[4,4,0,0]} maxBarSize={28}
            onClick={(d) => onBarClick?.(d.period)} style={{ cursor: onBarClick ? "pointer" : "default" }} />
          <Bar dataKey="lastYear"    name="Last Year" fill="#1e3a5f"  radius={[4,4,0,0]} maxBarSize={28} />
        </BarChart>
      );
    }
    if (chartType === "stacked") {
      return (
        <BarChart {...common}>
          {grid}{xAxis}{yAxis}{tooltip}{legend}{brushEl}
          <Bar dataKey="resolved" name="Resolved" stackId="s" fill="#22c55e" radius={[0,0,0,0]} maxBarSize={28} />
          <Bar dataKey="pending"  name="Pending"  stackId="s" fill="#f59e0b" radius={[4,4,0,0]} maxBarSize={28} />
        </BarChart>
      );
    }
    if (chartType === "line") {
      return (
        <LineChart {...common}>
          {grid}{xAxis}{yAxis}{tooltip}{legend}{brushEl}
          <Line type="monotone" dataKey="currentYear" name="This Year" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3, fill: "#3b82f6" }} activeDot={{ r: 5 }} />
          <Line type="monotone" dataKey="lastYear"    name="Last Year" stroke="#1e40af" strokeWidth={2} strokeDasharray="4 2" dot={false} />
        </LineChart>
      );
    }
    // area
    return (
      <AreaChart {...common}>
        <defs>
          <linearGradient id="gradCurrent" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}    />
          </linearGradient>
          <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#22c55e" stopOpacity={0}   />
          </linearGradient>
        </defs>
        {grid}{xAxis}{yAxis}{tooltip}{legend}{brushEl}
        <Area type="monotone" dataKey="currentYear" name="This Year" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gradCurrent)" dot={false} activeDot={{ r: 5 }} />
        <Area type="monotone" dataKey="resolved"    name="Resolved"  stroke="#22c55e" strokeWidth={2}   fill="url(#gradResolved)"dot={false} />
      </AreaChart>
    );
  }

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Complaint Volume Trends</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Monthly grievance volumes across all categories (12 months)
          </p>
          <div className="flex items-center gap-4 mt-2">
            <span className="text-sm font-black text-on-surface">
              {totalCurrentYear?.toLocaleString("en-IN")} Total
            </span>
            {yoyChangePct !== undefined && (
              <span className={`text-xs font-extrabold ${yoyClass}`}>
                {yoyPrefix} {Math.abs(yoyChangePct)}% YoY
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Toggle zoom brush"
            aria-label="Toggle zoom brush"
            onClick={() => setBrushActive((p) => !p)}
            className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors ${
              brushActive
                ? "border-blue-500/60 bg-blue-500/10 text-blue-400"
                : "border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">zoom_in</span>
          </button>
          <ChartTypeToggle options={CHART_OPTS} value={chartType} onChange={setChartType} />
        </div>
      </div>

      {/* Chart */}
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          {renderChart()}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export const ComplaintVolumeChart = memo(ComplaintVolumeChartInner);
