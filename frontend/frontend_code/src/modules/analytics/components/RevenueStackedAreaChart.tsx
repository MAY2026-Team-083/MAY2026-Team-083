// ─────────────────────────────────────────────────────────────────────────────
// Revenue & Budget Utilization Chart — Area + Utilization line
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import type { RevenueDataPoint } from "../types/analytics.types";
import { AnalyticsTooltip, ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { fmtCurrency } from "../utils/chart.utils";

interface RevenueStackedAreaChartProps {
  data?: RevenueDataPoint[];
  totalRevenue?: number;
  totalExpenses?: number;
  avgUtilization?: number;
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function RevenueStackedAreaChartInner({
  data, totalRevenue, totalExpenses, avgUtilization, period, isLoading, isError, onRetry,
}: RevenueStackedAreaChartProps) {
  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data || data.length === 0) return <ChartEmpty />;

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Revenue & Expenditure</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Monthly municipal revenue collection vs operational expenses — {period ?? "2025-2026"}
          </p>
          <div className="flex items-center gap-4 mt-2">
            <span className="text-xs font-bold text-emerald-400">
              Rev: {totalRevenue ? fmtCurrency(totalRevenue) : "₹0"}
            </span>
            <span className="text-xs font-bold text-red-400">
              Exp: {totalExpenses ? fmtCurrency(totalExpenses) : "₹0"}
            </span>
            {avgUtilization !== undefined && (
              <span className="text-xs font-bold text-amber-400">
                Avg Util: {avgUtilization}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradExpenses" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="period"
              tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              yAxisId="left"
              tickFormatter={(v) => `₹${(v / 1_00_00_000).toFixed(0)}Cr`}
              tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
              axisLine={false}
              tickLine={false}
              width={40}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 10, fontWeight: 700, fill: "#f59e0b" }}
              axisLine={false}
              tickLine={false}
              width={35}
            />
            <Tooltip
              content={(props) => (
                <AnalyticsTooltip
                  {...props}
                  formatter={(v, n) => [
                    n === "budgetUtilization" ? `${v}%` : fmtCurrency(Number(v)),
                    n === "revenue" ? "Revenue" : n === "expenses" ? "Expenses" : "Utilization Rate",
                  ]}
                />
              )}
            />
            <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} iconType="circle" iconSize={8} />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="#22c55e"
              strokeWidth={2.5}
              fill="url(#gradRevenue)"
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="expenses"
              name="Expenses"
              stroke="#ef4444"
              strokeWidth={2}
              fill="url(#gradExpenses)"
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="budgetUtilization"
              name="Utilization Rate"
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

export const RevenueStackedAreaChart = memo(RevenueStackedAreaChartInner);
