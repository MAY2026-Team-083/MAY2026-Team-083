// ─────────────────────────────────────────────────────────────────────────────
// Ward Map View — Interactive Leaflet / Spatial Ward Visualization
// ─────────────────────────────────────────────────────────────────────────────
import { memo, useState } from "react";
import type { MapMarker, WardBoundary } from "../types/analytics.types";
import { ChartError, ChartSkeleton } from "./ChartPrimitives";
import { wardIntensityColor } from "../utils/chart.utils";

interface WardMapViewProps {
  markers?: MapMarker[];
  wardBoundaries?: WardBoundary[];
  center?: [number, number];
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onMarkerClick?: (marker: MapMarker) => void;
}

function WardMapViewInner({
  markers, wardBoundaries, center, period, isLoading, isError, onRetry, onMarkerClick,
}: WardMapViewProps) {
  const [filterType, setFilterType] = useState<"all" | "complaint" | "project" | "workorder" | "vendor">("all");
  const [selectedMarker, setSelectedMarker] = useState<MapMarker | null>(null);

  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;

  const filteredMarkers = (markers ?? []).filter(
    (m) => filterType === "all" || m.type === filterType
  );

  function getMarkerIcon(type: MapMarker["type"]) {
    switch (type) {
      case "complaint": return "report_problem";
      case "project":   return "construction";
      case "workorder": return "assignment";
      case "vendor":    return "store";
      default:          return "location_on";
    }
  }

  function getMarkerBg(severity?: MapMarker["severity"]) {
    switch (severity) {
      case "critical": return "bg-red-500 text-white shadow-red-500/50";
      case "high":     return "bg-amber-500 text-white shadow-amber-500/50";
      case "medium":   return "bg-blue-500 text-white shadow-blue-500/50";
      default:         return "bg-emerald-500 text-white shadow-emerald-500/50";
    }
  }

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Interactive Ward & Incident Map</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Geospatial intelligence across 52 wards — {period ?? "Jul 2026"}
          </p>
        </div>

        {/* Marker Type Filter */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-surface-container-low border border-outline-variant/40 flex-wrap">
          {[
            { value: "all",       label: "All Markers"   },
            { value: "complaint", label: "Complaints"    },
            { value: "project",   label: "Projects"      },
            { value: "workorder", label: "Work Orders"   },
            { value: "vendor",    label: "Vendors"       },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilterType(opt.value as typeof filterType)}
              className={`px-3 py-1 rounded-lg text-[10px] font-black transition-all ${
                filterType === opt.value ? "bg-blue-600 text-white" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map Graphic Container */}
      <div className="relative h-96 rounded-2xl border border-outline-variant/40 bg-surface-container-low overflow-hidden flex flex-col justify-between p-4 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-surface-container to-surface-container-high">
        {/* Map grid background pattern overlay */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(#3b82f6 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Selected Marker Detail Card overlay */}
        {selectedMarker && (
          <div className="absolute top-4 right-4 z-20 bg-surface border border-outline-variant/60 rounded-2xl p-4 shadow-xl max-w-xs space-y-2 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <span className="text-xs font-black text-on-surface">{selectedMarker.label}</span>
              <button
                type="button"
                onClick={() => setSelectedMarker(null)}
                className="text-on-surface-variant hover:text-on-surface font-bold text-sm ml-2"
              >
                ×
              </button>
            </div>
            <div className="text-[10px] font-medium space-y-1 text-on-surface-variant">
              <p>Type: <strong className="text-on-surface capitalize">{selectedMarker.type}</strong></p>
              {selectedMarker.count && <p>Count: <strong className="text-on-surface">{selectedMarker.count}</strong></p>}
              {selectedMarker.status && <p>Status: <strong className="text-blue-400">{selectedMarker.status}</strong></p>}
              <p>Coordinates: <span className="font-mono">{selectedMarker.lat}, {selectedMarker.lng}</span></p>
            </div>
          </div>
        )}

        {/* Ward Boundary Polygons Simulated Grid */}
        <div className="absolute inset-0 p-6 grid grid-cols-5 gap-3 opacity-40">
          {(wardBoundaries ?? []).map((w) => (
            <div
              key={w.wardId}
              className="rounded-xl border transition-colors flex items-center justify-center p-2 text-center"
              style={{
                backgroundColor: wardIntensityColor(w.intensity) + "22",
                borderColor: wardIntensityColor(w.intensity) + "66",
              }}
            >
              <span className="text-[9px] font-black text-on-surface">
                W-{w.wardId}<br />{w.complaints}
              </span>
            </div>
          ))}
        </div>

        {/* Plot Markers */}
        <div className="absolute inset-0 p-8">
          {filteredMarkers.map((m, idx) => {
            // Calculate pseudo position on grid for presentation
            const leftPct = ((m.lng - 77.5) / 0.3) * 80 + 10;
            const topPct = (1 - (m.lat - 12.8) / 0.3) * 80 + 10;
            const bgClass = getMarkerBg(m.severity);
            const iconName = getMarkerIcon(m.type);

            return (
              <button
                key={m.id || idx}
                type="button"
                onClick={() => {
                  setSelectedMarker(m);
                  onMarkerClick?.(m);
                }}
                className={`absolute w-8 h-8 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-125 focus:outline-none focus:ring-2 focus:ring-white z-10 ${bgClass}`}
                style={{
                  left: `${Math.max(5, Math.min(90, leftPct))}%`,
                  top: `${Math.max(5, Math.min(90, topPct))}%`,
                }}
                title={m.label}
              >
                <span className="material-symbols-outlined text-[16px]">{iconName}</span>
              </button>
            );
          })}
        </div>

        {/* Map overlay controls */}
        <div className="relative z-10 flex items-center justify-between text-[10px] font-black text-on-surface-variant bg-surface/80 backdrop-blur p-2.5 rounded-xl border border-outline-variant/40">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" /> Critical
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> High
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500" /> Medium
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Low
            </span>
          </div>
          <span>Center: Bengaluru Municipal Limits ({center?.[0] ?? 12.9716}° N, {center?.[1] ?? 77.5946}° E)</span>
        </div>
      </div>
    </div>
  );
}

export const WardMapView = memo(WardMapViewInner);
