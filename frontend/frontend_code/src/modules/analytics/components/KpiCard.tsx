// ─────────────────────────────────────────────────────────────────────────────
// KPI Card — Main metric + sparkline + trend + target
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { LineChart, Line, ResponsiveContainer } from "recharts";
import type { KpiMetric } from "../types/analytics.types";
import { ACCENT_BG, ACCENT_ICON_BG, fmtNumber, trendClass, TREND_ICON } from "../utils/chart.utils";

interface KpiCardProps {
  metric: KpiMetric;
  onClick?: () => void;
}

function KpiCardInner({ metric, onClick }: KpiCardProps) {
  const navigate = useNavigate();

  const sparkData = useMemo(
    () => metric.sparkline.map((v, i) => ({ i, v })),
    [metric.sparkline]
  );

  const isDownGood = metric.id === "avg_mttr" || metric.id === "open_complaints" || metric.id === "escalations";
  const trendColorClass = trendClass(metric.trend, isDownGood);
  const accentBg  = ACCENT_ICON_BG[metric.accentColor] ?? ACCENT_ICON_BG.blue;
  const badgeCls  = ACCENT_BG[metric.accentColor] ?? ACCENT_BG.blue;

  const displayValue =
    typeof metric.value === "number"
      ? `${fmtNumber(metric.value)}${metric.unit ? metric.unit : ""}`
      : metric.value;

  const sparkColor =
    metric.accentColor === "blue"   ? "#3b82f6" :
    metric.accentColor === "emerald"? "#22c55e" :
    metric.accentColor === "amber"  ? "#f59e0b" :
    metric.accentColor === "red"    ? "#ef4444" :
    metric.accentColor === "purple" ? "#8b5cf6" : "#6366f1";

  function handleClick() {
    if (onClick) {
      onClick();
    } else if (metric.drillDownRoute) {
      navigate(metric.drillDownRoute);
    }
  }

  const isClickable = Boolean(onClick || metric.drillDownRoute);

  return (
    <div
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
      onClick={handleClick}
      aria-label={`${metric.label}: ${displayValue}`}
      className={`bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-2.5 transition-all ${
        isClickable
          ? "cursor-pointer hover:border-blue-500/50 hover:shadow-lg hover:-translate-y-0.5"
          : ""
      } group`}
    >
      {/* Header row */}
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform ${accentBg}`}>
          <span className="material-symbols-outlined text-[20px]">{metric.icon}</span>
        </div>
        {/* Trend badge */}
        <span className={`px-2.5 py-1 rounded-full border text-[10px] font-black flex items-center gap-1 ${badgeCls}`}>
          <span className="material-symbols-outlined text-[12px]">{TREND_ICON[metric.trend]}</span>
          {metric.trendPct > 0 ? `${metric.trend === "down" ? "↓" : "↑"}${metric.trendPct}%` : "–"}
        </span>
      </div>

      {/* Value */}
      <div>
        <p className="text-[10px] font-black text-on-surface-variant uppercase tracking-widest">
          {metric.label}
        </p>
        <div className="flex items-baseline gap-1.5 mt-0.5">
          <span className="text-3xl font-black text-on-surface leading-none">{displayValue}</span>
          {metric.target && (
            <span className="text-[10px] font-bold text-on-surface-variant">
              / {metric.target}{metric.unit ?? ""}
            </span>
          )}
        </div>
      </div>

      {/* Sparkline */}
      <div className="h-10">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={sparkData}>
            <Line
              type="monotone"
              dataKey="v"
              stroke={sparkColor}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1.5 border-t border-outline-variant/30">
        <span className={`text-[11px] font-bold flex items-center gap-1 ${trendColorClass}`}>
          <span className="material-symbols-outlined text-[13px]">{TREND_ICON[metric.trend]}</span>
          {metric.trendPct}% {metric.trendLabel}
        </span>
        {metric.forecast && (
          <span className="text-[10px] text-on-surface-variant font-medium">
            Forecast {metric.forecast}{metric.unit ?? ""}
          </span>
        )}
      </div>

      {/* Warning stripe */}
      {metric.warning && (
        <p className="text-[10px] text-amber-400 font-bold flex items-center gap-1 pt-0.5">
          <span className="material-symbols-outlined text-[12px]">warning</span>
          {metric.warning}
        </p>
      )}
    </div>
  );
}

export const KpiCard = memo(KpiCardInner);
