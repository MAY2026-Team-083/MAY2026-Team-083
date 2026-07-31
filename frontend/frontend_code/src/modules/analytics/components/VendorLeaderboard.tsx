// ─────────────────────────────────────────────────────────────────────────────
// Vendor Leaderboard — Ranked bars + metrics table
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import type { VendorPerformancePoint } from "../types/analytics.types";
import { ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";

interface VendorLeaderboardProps {
  vendors?: VendorPerformancePoint[];
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

function VendorLeaderboardInner({ vendors, period, isLoading, isError, onRetry }: VendorLeaderboardProps) {
  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!vendors || vendors.length === 0) return <ChartEmpty />;

  const topVendor = vendors[0];

  function rankColor(i: number): string {
    if (i === 0) return "#f59e0b"; // gold
    if (i === 1) return "#9ca3af"; // silver
    if (i === 2) return "#b45309"; // bronze
    return "var(--color-on-surface-variant)";
  }

  function rankIcon(i: number): string {
    if (i === 0) return "emoji_events";
    if (i === 1) return "workspace_premium";
    if (i === 2) return "military_tech";
    return "person";
  }

  function completionColor(rate: number): string {
    if (rate >= 95) return "#22c55e";
    if (rate >= 85) return "#3b82f6";
    if (rate >= 75) return "#f59e0b";
    return "#ef4444";
  }

  function ratingStars(rating: number): string {
    return "★".repeat(Math.round(rating)) + "☆".repeat(5 - Math.round(rating));
  }

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-black text-on-surface">Vendor Performance Leaderboard</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Ranked by completion rate — {period ?? ""}
          </p>
        </div>
        {/* Top vendor badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <span className="material-symbols-outlined text-amber-400 text-[16px]">emoji_events</span>
          <span className="text-[10px] font-black text-amber-400">{topVendor.name.split(" ")[0]}</span>
        </div>
      </div>

      {/* Bar leaderboard */}
      <div className="space-y-3">
        {vendors.map((v, i) => (
          <div key={v.vendorId} className="flex items-center gap-3">
            {/* Rank */}
            <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0">
              <span
                className="material-symbols-outlined text-[18px]"
                style={{ color: rankColor(i) }}
              >
                {rankIcon(i)}
              </span>
            </div>

            {/* Name + bar */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-on-surface truncate max-w-[160px]">{v.name}</span>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <span className="text-[10px] text-amber-400 font-bold tracking-tighter">{ratingStars(v.avgRating)}</span>
                  <span
                    className="text-xs font-extrabold font-mono"
                    style={{ color: completionColor(v.completionRate) }}
                  >
                    {v.completionRate}%
                  </span>
                </div>
              </div>
              <div className="h-2 bg-surface-container-low rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${v.completionRate}%`,
                    backgroundColor: completionColor(v.completionRate),
                  }}
                />
              </div>
              <div className="flex items-center justify-between mt-0.5">
                <span className="text-[9px] text-on-surface-variant font-medium">
                  {v.activeOrders} active · {v.totalOrders} total
                </span>
                {v.slaBreaches > 0 && (
                  <span className="text-[9px] text-red-400 font-bold">
                    {v.slaBreaches} SLA breaches
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary row */}
      <div className="pt-3 border-t border-outline-variant/30 grid grid-cols-3 gap-3 text-center">
        {[
          { label: "Avg Completion", value: `${Math.round(vendors.reduce((s, v) => s + v.completionRate, 0) / vendors.length)}%` },
          { label: "Avg On-Time",    value: `${Math.round(vendors.reduce((s, v) => s + v.onTimeRate, 0) / vendors.length)}%`    },
          { label: "Total Breaches", value: vendors.reduce((s, v) => s + v.slaBreaches, 0).toString()                            },
        ].map((s) => (
          <div key={s.label}>
            <p className="text-xs font-black text-on-surface">{s.value}</p>
            <p className="text-[10px] text-on-surface-variant font-medium">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export const VendorLeaderboard = memo(VendorLeaderboardInner);
