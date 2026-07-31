// ─────────────────────────────────────────────────────────────────────────────
// Resolution Trend Chart — Area chart with P90 line and SLA target
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ReferenceLine, ResponsiveContainer,
} from "recharts";
import type { ResolutionTrendPoint } from "../types/analytics.types";
import { AnalyticsTooltip, ChartError, ChartSkeleton } from "./ChartPrimitives";

interface ResolutionTrendChartProps {
  data?: ResolutionTrendPoint[];
  currentAvg?: number;
  target?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function ResolutionTrendChartInner({
  data, currentAvg, target, isLoading, isError, onRetry,
}: ResolutionTrendChartProps) {
  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data || data.length === 0) return <ChartSkeleton />;

  const isOnTarget = (currentAvg ?? 0) <= (target ?? Infinity);

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Resolution Time Trend</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Average complaint resolution time (days) — last 12 months
          </p>
          <div className="flex items-center gap-4 mt-2">
            <div>
              <span className={`text-2xl font-black ${isOnTarget ? "text-emerald-400" : "text-amber-400"}`}>
                {currentAvg?.toFixed(1)}d
              </span>
              <span className="text-xs text-on-surface-variant font-medium ml-1.5">current avg</span>
            </div>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
              isOnTarget
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                : "bg-amber-500/10 border-amber-500/30 text-amber-400"
            }`}>
              {isOnTarget ? "✓ Within SLA" : `${((currentAvg ?? 0) - (target ?? 0)).toFixed(1)}d Over Target`}
            </span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gradAvg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}    />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="period" tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }} tickLine={false} axisLine={false} width={28} />
            <Tooltip
              content={(props) => (
                <AnalyticsTooltip
                  {...props}
                  formatter={(v, n) => [
                    `${v.toFixed(1)} days`,
                    n === "avgDays" ? "Avg Resolution" : n === "p90Days" ? "P90 Resolution" : "Target",
                  ]}
                />
              )}
            />
            <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} iconType="circle" iconSize={8} />
            <ReferenceLine
              y={target}
              stroke="#22c55e"
              strokeDasharray="6 3"
              strokeWidth={1.5}
              label={{ value: `Target ${target}d`, fontSize: 9, fontWeight: 700, fill: "#22c55e", position: "insideTopRight" }}
            />
            <Area
              type="monotone"
              dataKey="avgDays"
              name="Avg Resolution"
              stroke="#3b82f6"
              strokeWidth={2.5}
              fill="url(#gradAvg)"
              dot={{ r: 3, fill: "#3b82f6", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="p90Days"
              name="P90 Resolution"
              stroke="#f59e0b"
              strokeWidth={2}
              strokeDasharray="4 2"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export const ResolutionTrendChart = memo(ResolutionTrendChartInner);

// ─────────────────────────────────────────────────────────────────────────────
// Escalation Trend Chart — Line/Area combo with critical markers
// ─────────────────────────────────────────────────────────────────────────────
import type { EscalationPoint } from "../types/analytics.types";

interface EscalationTrendChartProps {
  data?: EscalationPoint[];
  totalEscalations?: number;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function EscalationTrendChartInner({
  data, totalEscalations, isLoading, isError, onRetry,
}: EscalationTrendChartProps) {
  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data || data.length === 0) return <ChartSkeleton />;

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Escalation Monitor</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Monthly escalation volume vs resolutions (12 months)
          </p>
          {totalEscalations !== undefined && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-2xl font-black text-red-400">{totalEscalations.toLocaleString("en-IN")}</span>
              <span className="text-xs text-on-surface-variant font-medium">total escalations (YTD)</span>
            </div>
          )}
        </div>
      </div>

      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gradEsc" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#ef4444" stopOpacity={0.2}  />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0}    />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="period" tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }} tickLine={false} axisLine={false} width={28} />
            <Tooltip
              content={(props) => (
                <AnalyticsTooltip
                  {...props}
                  formatter={(v, n) => [
                    v.toString(),
                    n === "escalations" ? "New Escalations" : n === "resolved" ? "Resolved" : "Critical",
                  ]}
                />
              )}
            />
            <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} iconType="circle" iconSize={8} />
            <Area type="monotone" dataKey="escalations" name="New Escalations" stroke="#ef4444" fill="url(#gradEsc)" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="resolved"    name="Resolved"       stroke="#22c55e" strokeWidth={2} dot={{ r: 3, fill: "#22c55e", strokeWidth: 0 }} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="critical"    name="Critical"       stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 2" dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export const EscalationTrendChart = memo(EscalationTrendChartInner);
