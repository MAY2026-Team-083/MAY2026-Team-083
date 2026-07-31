// ─────────────────────────────────────────────────────────────────────────────
// Forecast Chart — AI-powered complaint volume prediction with confidence bands
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, ResponsiveContainer,
} from "recharts";
import type { ForecastPoint, TrendDirection } from "../types/analytics.types";
import { AnalyticsTooltip, ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { TREND_ICON } from "../utils/chart.utils";

interface ForecastChartProps {
  data?: ForecastPoint[];
  metric?: string;
  unit?: string;
  trend?: TrendDirection;
  confidence?: number;
  aiNarrative?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function ForecastChartInner({
  data, metric, unit, trend, confidence, aiNarrative, isLoading, isError, onRetry,
}: ForecastChartProps) {
  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data || data.length === 0) return <ChartEmpty />;

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-black text-on-surface">AI Predictive Forecast</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-[10px] font-black flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">auto_awesome</span>
              {confidence ?? 87}% Confidence
            </span>
          </div>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Projected {metric ?? "Grievance Volume"} ({unit ?? "complaints/month"}) for next 5 months
          </p>
        </div>

        {trend && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low border border-outline-variant/40">
            <span className="material-symbols-outlined text-purple-400 text-[18px]">{TREND_ICON[trend]}</span>
            <span className="text-xs font-black text-on-surface uppercase tracking-wider">
              {trend === "down" ? "Favorable Trend" : trend === "up" ? "High Risk Trend" : "Stable Trend"}
            </span>
          </div>
        )}
      </div>

      {/* Chart */}
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gradConfidence" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a855f7" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#a855f7" stopOpacity={0.02} />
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
              tick={{ fontSize: 10, fontWeight: 700, fill: "var(--color-on-surface-variant)" }}
              axisLine={false}
              tickLine={false}
              width={35}
            />
            <Tooltip
              content={(props) => (
                <AnalyticsTooltip
                  {...props}
                  formatter={(v, n) => [
                    v.toString(),
                    n === "actual" ? "Actual" : n === "forecast" ? "AI Forecast" : n === "upperBound" ? "Upper Limit" : "Lower Limit",
                  ]}
                />
              )}
            />
            <Legend wrapperStyle={{ fontSize: 10, fontWeight: 700 }} iconType="circle" iconSize={8} />

            <ReferenceLine
              x="Aug '26"
              stroke="#a855f7"
              strokeDasharray="4 4"
              label={{ value: "AI FORECAST ▶", fontSize: 9, fontWeight: 800, fill: "#a855f7", position: "top" }}
            />

            {/* Confidence Band Area */}
            <Area
              type="monotone"
              dataKey="upperBound"
              name="Confidence Range"
              stroke="transparent"
              fill="url(#gradConfidence)"
            />

            {/* Historical Actuals */}
            <Line
              type="monotone"
              dataKey="actual"
              name="Historical Actual"
              stroke="#3b82f6"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#3b82f6" }}
              connectNulls={false}
            />

            {/* AI Forecast */}
            <Line
              type="monotone"
              dataKey="forecast"
              name="AI Forecast"
              stroke="#a855f7"
              strokeWidth={2.5}
              strokeDasharray="5 3"
              dot={{ r: 3, fill: "#a855f7" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* AI Narrative Footer */}
      {aiNarrative && (
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-2xl p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-purple-400 text-[20px] shrink-0 mt-0.5">
            auto_awesome
          </span>
          <div>
            <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest block mb-0.5">
              AI Insight Summary
            </span>
            <p className="text-xs text-on-surface font-medium leading-relaxed">
              {aiNarrative}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export const ForecastChart = memo(ForecastChartInner);
