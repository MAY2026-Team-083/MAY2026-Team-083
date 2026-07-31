// ─────────────────────────────────────────────────────────────────────────────
// AI Insights Panel — Filter-responsive insight cards
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import { useNavigate } from "react-router-dom";
import type { AiInsight } from "../types/analytics.types";
import { INSIGHT_COLORS } from "../utils/chart.utils";
import { ChartSkeleton } from "./ChartPrimitives";

interface AiInsightsPanelProps {
  insights?: AiInsight[];
  generatedAt?: string;
  isLoading?: boolean;
}

function AiInsightsPanelInner({ insights, generatedAt, isLoading }: AiInsightsPanelProps) {
  const navigate = useNavigate();

  if (isLoading) return <ChartSkeleton />;
  if (!insights || insights.length === 0) return null;

  const ts = generatedAt
    ? new Date(generatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="bg-surface rounded-3xl border border-blue-500/30 p-6 shadow-xl space-y-5 relative overflow-hidden">
      {/* Gradient accent */}
      <div className="absolute -top-10 -right-10 w-48 h-48 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-lg shadow-blue-600/30">
            <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
          </div>
          <div>
            <h2 className="text-lg font-black text-on-surface">AI Predictive Governance Insights</h2>
            <p className="text-[11px] text-on-surface-variant font-medium">
              Real-time ML telemetry · SLA risk forecasting · Anomaly detection
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-[10px] font-black text-blue-400 tracking-wider uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            Model Active
          </span>
          {ts && (
            <span className="text-[10px] text-on-surface-variant font-medium hidden sm:block">Updated {ts}</span>
          )}
        </div>
      </div>

      {/* Insight cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {insights.map((insight) => {
          const colors = INSIGHT_COLORS[insight.severity];
          return (
            <div
              key={insight.id}
              className={`p-4 rounded-2xl border space-y-2.5 transition-all hover:shadow-md ${colors.bg} ${colors.border}`}
            >
              {/* Insight header */}
              <div className="flex items-start gap-2.5">
                <span className={`material-symbols-outlined text-[22px] shrink-0 mt-0.5 ${colors.icon}`}>
                  {insight.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs font-extrabold text-on-surface leading-snug">{insight.title}</p>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black border capitalize shrink-0 ${colors.badge}`}>
                      {insight.severity}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-[11px] text-on-surface-variant font-medium leading-relaxed">
                {insight.description}
              </p>

              {/* Metric pill + confidence */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {insight.metric && (
                    <span className={`text-sm font-black ${colors.icon}`}>
                      {insight.metric}
                      {insight.metricUnit && <span className="text-[10px] font-bold ml-0.5">{insight.metricUnit}</span>}
                    </span>
                  )}
                  {insight.ward && (
                    <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/30 text-[9px] font-bold text-on-surface-variant">
                      {insight.ward}
                    </span>
                  )}
                  {insight.department && (
                    <span className="px-2 py-0.5 rounded-full bg-surface-container-low border border-outline-variant/30 text-[9px] font-bold text-on-surface-variant">
                      {insight.department}
                    </span>
                  )}
                </div>
                <span className="text-[9px] text-on-surface-variant font-medium">
                  {insight.confidence}% conf.
                </span>
              </div>

              {/* Confidence bar */}
              <div className="h-1 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${insight.confidence}%`,
                    backgroundColor:
                      insight.severity === "critical" ? "#ef4444" :
                      insight.severity === "warning"  ? "#f59e0b" :
                      insight.severity === "positive" ? "#22c55e" : "#3b82f6",
                  }}
                />
              </div>

              {/* Drill-down link */}
              {insight.drillDownRoute && (
                <button
                  type="button"
                  onClick={() => navigate(insight.drillDownRoute!)}
                  className={`text-[10px] font-extrabold flex items-center gap-1 hover:underline ${colors.icon}`}
                >
                  {insight.drillDownLabel ?? "View Details"}
                  <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const AiInsightsPanel = memo(AiInsightsPanelInner);
