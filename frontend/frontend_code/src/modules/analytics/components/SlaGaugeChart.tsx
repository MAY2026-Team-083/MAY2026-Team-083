// ─────────────────────────────────────────────────────────────────────────────
// SLA Gauge Chart — RadialBar with department breakdown
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts";
import type { SlaGaugeData } from "../types/analytics.types";
import { ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { SLA_STATUS_COLOR } from "../utils/chart.utils";

interface SlaGaugeChartProps {
  data?: SlaGaugeData;
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function SlaGaugeChartInner({ data, period, isLoading, isError, onRetry }: SlaGaugeChartProps) {
  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!data)     return <ChartEmpty />;

  const overallColor =
    data.overall >= data.target ? "#22c55e" :
    data.overall >= data.target - 10 ? "#f59e0b" : "#ef4444";

  // Build radial data: background track + actual value
  const radialData = [
    { name: "Target",  value: data.target,  fill: "rgba(255,255,255,0.06)" },
    { name: "Overall", value: data.overall, fill: overallColor },
  ];

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      <div>
        <h3 className="text-xl font-black text-on-surface">SLA Compliance</h3>
        <p className="text-xs text-on-surface-variant font-medium mt-0.5">
          City-wide SLA performance — {period ?? ""}
        </p>
      </div>

      {/* Gauge + center text */}
      <div className="relative h-56 flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="60%"
            innerRadius={60}
            outerRadius={100}
            startAngle={200}
            endAngle={-20}
            data={radialData}
            barSize={14}
          >
            <RadialBar background dataKey="value" cornerRadius={8} />
          </RadialBarChart>
        </ResponsiveContainer>
        {/* Center overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center mt-4 pointer-events-none">
          <span className="text-4xl font-black leading-none" style={{ color: overallColor }}>
            {data.overall}%
          </span>
          <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest mt-1">SLA Rate</span>
          <span className="text-[10px] font-medium text-on-surface-variant mt-0.5">
            Target: {data.target}%
          </span>
          <span className={`mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
            data.overall >= data.target
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
              : data.overall >= data.target - 10
              ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
              : "bg-red-500/10 border-red-500/30 text-red-400"
          }`}>
            {data.overall >= data.target ? "On Target" : `${(data.target - data.overall).toFixed(1)}% Below`}
          </span>
        </div>
      </div>

      {/* Per-department breakdown */}
      <div className="space-y-2">
        {data.perDepartment.map((dept) => (
          <div key={dept.name} className="flex items-center gap-3">
            <span className="text-[10px] font-bold text-on-surface-variant w-24 shrink-0">{dept.name}</span>
            <div className="flex-1 h-2 bg-surface-container-low rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${dept.pct}%`,
                  backgroundColor: SLA_STATUS_COLOR[dept.status] ?? "#3b82f6",
                }}
              />
            </div>
            <span className="text-[10px] font-extrabold w-8 text-right font-mono" style={{ color: SLA_STATUS_COLOR[dept.status] }}>
              {dept.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const SlaGaugeChart = memo(SlaGaugeChartInner);
