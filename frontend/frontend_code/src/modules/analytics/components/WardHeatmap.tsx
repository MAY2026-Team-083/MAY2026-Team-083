// ─────────────────────────────────────────────────────────────────────────────
// Ward Heatmap Grid — Color-coded 4×5 grid of top wards
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import type { WardDataPoint } from "../types/analytics.types";
import { ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { wardIntensityColor } from "../utils/chart.utils";

interface WardHeatmapProps {
  wards?: WardDataPoint[];
  total?: number;
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onWardClick?: (wardId: number, wardName: string) => void;
}

function WardHeatmapInner({ wards, total, period, isLoading, isError, onRetry, onWardClick }: WardHeatmapProps) {
  const [hoveredWard, setHoveredWard] = useState<WardDataPoint | null>(null);

  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!wards || wards.length === 0) return <ChartEmpty />;

  const sorted = [...wards].sort((a, b) => b.intensity - a.intensity);
  const maxComplaints = sorted[0]?.complaints ?? 1;

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-black text-on-surface">Ward Complaint Heatmap</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Spatial distribution by ward intensity — {period ?? ""}
            {total !== undefined && ` · ${total.toLocaleString("en-IN")} total`}
          </p>
        </div>
        {/* Intensity legend */}
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-bold text-on-surface-variant">Low</span>
          {[1, 3, 5, 7, 9, 10].map((lvl) => (
            <span
              key={lvl}
              className="w-4 h-4 rounded-sm"
              style={{ backgroundColor: wardIntensityColor(lvl) + "99" }}
            />
          ))}
          <span className="text-[9px] font-bold text-on-surface-variant">High</span>
        </div>
      </div>

      {/* Tooltip overlay */}
      {hoveredWard && (
        <div className="bg-surface-container-low border border-outline-variant/60 rounded-2xl p-3.5 text-xs font-medium space-y-1.5">
          <p className="font-black text-on-surface text-sm">{hoveredWard.wardName}</p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <p className="text-on-surface-variant font-medium">Complaints</p>
              <p className="font-extrabold text-on-surface">{hoveredWard.complaints}</p>
            </div>
            <div>
              <p className="text-on-surface-variant font-medium">Resolved</p>
              <p className="font-extrabold text-emerald-400">{hoveredWard.resolutionPct}%</p>
            </div>
            <div>
              <p className="text-on-surface-variant font-medium">MTTR</p>
              <p className="font-extrabold text-amber-400">{hoveredWard.mttrHours}h</p>
            </div>
            <div>
              <p className="text-on-surface-variant font-medium">SLA Breaches</p>
              <p className="font-extrabold text-red-400">{hoveredWard.slaBreaches}</p>
            </div>
            <div>
              <p className="text-on-surface-variant font-medium">Ward ID</p>
              <p className="font-extrabold text-on-surface">#{hoveredWard.wardId}</p>
            </div>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
        {sorted.map((ward) => {
          const bg = wardIntensityColor(ward.intensity);
          const barWidth = Math.round((ward.complaints / maxComplaints) * 100);
          return (
            <button
              key={ward.wardId}
              type="button"
              aria-label={`Ward ${ward.wardName}: ${ward.complaints} complaints`}
              onMouseEnter={() => setHoveredWard(ward)}
              onMouseLeave={() => setHoveredWard(null)}
              onClick={() => onWardClick?.(ward.wardId, ward.wardName)}
              className="relative p-2.5 rounded-2xl border transition-all hover:scale-105 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-left"
              style={{
                backgroundColor: bg + "18",
                borderColor: bg + "55",
              }}
            >
              {/* Intensity fill bar */}
              <div
                className="absolute bottom-0 left-0 right-0 rounded-b-2xl opacity-20 transition-all"
                style={{ height: `${barWidth}%`, backgroundColor: bg }}
              />
              {/* Content */}
              <div className="relative z-10">
                <p className="text-[9px] font-black text-on-surface-variant uppercase tracking-wider truncate">
                  {ward.wardName.split("/")[0].trim()}
                </p>
                <p className="text-sm font-black mt-0.5" style={{ color: bg }}>
                  {ward.complaints}
                </p>
                <p className="text-[9px] font-bold text-on-surface-variant">
                  {ward.resolutionPct}% res.
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer note */}
      <p className="text-[10px] text-on-surface-variant font-medium text-center">
        Showing top {sorted.length} wards by complaint intensity · Click a ward to drill down
      </p>
    </div>
  );
}

export const WardHeatmap = memo(WardHeatmapInner);
