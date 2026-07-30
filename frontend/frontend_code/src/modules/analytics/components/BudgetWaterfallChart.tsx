// ─────────────────────────────────────────────────────────────────────────────
// Budget Waterfall / Breakdown Chart — Department budget vs spent
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell,
} from "recharts";
import type { BudgetWaterfallPoint } from "../types/analytics.types";
import { AnalyticsTooltip, ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { fmtCurrency } from "../utils/chart.utils";

interface BudgetWaterfallChartProps {
  data?: BudgetWaterfallPoint[];
  totalAllocated?: number;
  totalSpent?: number;
  overallPct?: number;
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function BudgetWaterfallChartInner({
  data, totalAllocated, totalSpent, overallPct, period, isLoading, isError, onRetry,
}: BudgetWaterfallChartProps) {
  const [viewMode, setViewMode] = useState<"bar" | "progress">("bar");

  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data || data.length === 0) return <ChartEmpty />;

  function getBarColor(pct: number) {
    if (pct > 100) return "#ef4444"; // over budget
    if (pct >= 90) return "#f59e0b"; // warning
    return "#3b82f6"; // normal
  }

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Budget Utilization</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Departmental allocation vs actual expenditure — {period ?? "FY 2026"}
          </p>
          <div className="flex items-center gap-4 mt-2">
            <div>
              <span className="text-2xl font-black text-on-surface">
                {totalSpent ? fmtCurrency(totalSpent) : "₹0"}
              </span>
              <span className="text-xs text-on-surface-variant font-medium ml-1">
                spent of {totalAllocated ? fmtCurrency(totalAllocated) : "₹0"}
              </span>
            </div>
            {overallPct !== undefined && (
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${
                overallPct > 95
                  ? "bg-red-500/10 border-red-500/30 text-red-400"
                  : overallPct > 85
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                  : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              }`}>
                {overallPct}% Utilized
              </span>
            )}
          </div>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40">
          {(["bar", "progress"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setViewMode(m)}
              className={`px-3 py-1 rounded-lg text-[10px] font-black transition-all ${
                viewMode === m ? "bg-blue-600 text-white" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {m === "bar" ? "Grouped Bar" : "Progress List"}
            </button>
          ))}
        </div>
      </div>

      {/* Chart / List view */}
      {viewMode === "bar" ? (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={data}
              margin={{ top: 4, right: 30, left: 20, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v) => `₹${(v / 1_00_00_000).toFixed(0)}Cr`}
                tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="category"
                width={100}
                tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={(props) => (
                  <AnalyticsTooltip
                    {...props}
                    formatter={(v, name) => [
                      fmtCurrency(Number(v)),
                      name === "allocated" ? "Allocated Budget" : "Spent Amount",
                    ]}
                  />
                )}
              />
              <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} iconType="circle" iconSize={8} />
              <Bar dataKey="allocated" name="Allocated" fill="rgba(255,255,255,0.12)" radius={[0, 4, 4, 0]} maxBarSize={16} />
              <Bar dataKey="spent" name="Spent" radius={[0, 4, 4, 0]} maxBarSize={16}>
                {data.map((entry) => (
                  <Cell key={entry.category} fill={getBarColor(entry.pct)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="space-y-3.5">
          {data.map((item) => (
            <div key={item.category} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-on-surface">{item.category}</span>
                <div className="flex items-center gap-2">
                  <span className="text-on-surface-variant font-mono">
                    {fmtCurrency(item.spent)} / {fmtCurrency(item.allocated)}
                  </span>
                  <span
                    className="font-black text-[10px] w-9 text-right"
                    style={{ color: getBarColor(item.pct) }}
                  >
                    {item.pct}%
                  </span>
                </div>
              </div>
              <div className="h-2 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(item.pct, 100)}%`,
                    backgroundColor: getBarColor(item.pct),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Legend footer */}
      <div className="flex items-center gap-4 text-[10px] font-extrabold text-on-surface-variant pt-2 border-t border-outline-variant/30">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-blue-500" /> &lt;90% Normal
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> 90-100% Near Limit
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-red-500" /> &gt;100% Over Budget
        </span>
      </div>
    </div>
  );
}

export const BudgetWaterfallChart = memo(BudgetWaterfallChartInner);
