// ─────────────────────────────────────────────────────────────────────────────
// Category Distribution Chart — Donut / Pie / Legend list (Recharts)
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useCallback, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Sector } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";
import type { CategorySlice } from "../types/analytics.types";
import { ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { TREND_ICON } from "../utils/chart.utils";

type PieChartType = "donut" | "pie";

interface CategoryDonutChartProps {
  slices?: CategorySlice[];
  total?: number;
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onSliceClick?: (category: string) => void;
}

// Custom active shape for pie
function renderActiveShape(props: PieSectorDataItem) {
  const {
    cx = 0, cy = 0, innerRadius = 0, outerRadius = 0, startAngle, endAngle,
    fill, payload, percent,
  } = props as PieSectorDataItem & { payload: { category: string }; percent: number };

  return (
    <g>
      <text x={cx} y={cy - 10} textAnchor="middle" fill="var(--color-on-surface)" fontSize={18} fontWeight={900}>
        {((percent ?? 0) * 100).toFixed(0)}%
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fill="var(--color-on-surface-variant)" fontSize={9} fontWeight={700}>
        {(payload as { category: string }).category.toUpperCase()}
      </text>
      <Sector cx={cx} cy={cy} innerRadius={(innerRadius as number)} outerRadius={(outerRadius as number) + 8} startAngle={startAngle} endAngle={endAngle} fill={fill} />
      <Sector cx={cx} cy={cy} innerRadius={(outerRadius as number) + 12} outerRadius={(outerRadius as number) + 16} startAngle={startAngle} endAngle={endAngle} fill={fill} />
    </g>
  );
}

function CategoryDonutChartInner({
  slices, total, period, isLoading, isError, onRetry, onSliceClick,
}: CategoryDonutChartProps) {
  const [chartType, setChartType] = useState<PieChartType>("donut");
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const onPieEnter = useCallback((_: unknown, index: number) => {
    setActiveIndex(index);
  }, []);

  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!slices || slices.length === 0) return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm">
      <ChartEmpty />
    </div>
  );

  const innerR = chartType === "donut" ? 56 : 0;

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-black text-on-surface">Complaint Categories</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Distribution by type — {period ?? ""}
            {total !== undefined && ` · ${total.toLocaleString("en-IN")} total`}
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40">
          {(["donut", "pie"] as PieChartType[]).map((t) => (
            <button
              key={t}
              type="button"
              aria-label={t === "donut" ? "Donut chart" : "Pie chart"}
              aria-pressed={chartType === t}
              onClick={() => setChartType(t)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${
                chartType === t ? "bg-blue-600 text-white" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {t === "donut" ? "Donut" : "Pie"}
            </button>
          ))}
        </div>
      </div>

      {/* Chart + Legend */}
      <div className="flex flex-col sm:flex-row items-center gap-6">
        {/* Pie */}
        <div className="w-48 h-48 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                data={slices}
                dataKey="count"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={innerR}
                outerRadius={80}
                onMouseEnter={onPieEnter}
                onClick={(d: { category: string }) => onSliceClick?.(d.category)}
                style={{ cursor: onSliceClick ? "pointer" : "default", outline: "none" }}
              >
                {slices.map((s) => (
                  <Cell key={s.category} fill={s.color} stroke="transparent" />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: number) => [v.toLocaleString("en-IN"), "Complaints"]}
                contentStyle={{
                  background: "var(--color-surface)",
                  border: "1px solid var(--color-outline-variant)",
                  borderRadius: "12px",
                  fontSize: "11px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend list */}
        <div className="flex-1 space-y-2 w-full">
          {slices.map((s, i) => (
            <button
              key={s.category}
              type="button"
              onClick={() => onSliceClick?.(s.category)}
              onMouseEnter={() => setActiveIndex(i)}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-surface-container-low transition-colors text-left"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-xs font-bold text-on-surface">{s.category}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-on-surface-variant font-medium">
                  {s.count.toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-extrabold text-on-surface w-8 text-right font-mono">{s.pct}%</span>
                <span className={`flex items-center gap-0.5 text-[10px] font-bold ${s.trend === "up" ? "text-red-400" : s.trend === "down" ? "text-emerald-400" : "text-on-surface-variant"}`}>
                  <span className="material-symbols-outlined text-[11px]">{TREND_ICON[s.trend]}</span>
                  {s.trendPct > 0 ? s.trendPct : ""}%
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export const CategoryDonutChart = memo(CategoryDonutChartInner);
