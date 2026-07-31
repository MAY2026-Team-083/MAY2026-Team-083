// ─────────────────────────────────────────────────────────────────────────────
// Shared chart utilities — formatters, color palettes, tooltip helpers
// ─────────────────────────────────────────────────────────────────────────────
import type { TrendDirection } from "../types/analytics.types";

/** Category color palette — colorblind-safe, consistent */
export const CATEGORY_COLORS = [
  "#3b82f6", // blue-500
  "#f59e0b", // amber-500
  "#22c55e", // green-500
  "#8b5cf6", // violet-500
  "#06b6d4", // cyan-500
  "#64748b", // slate-500
  "#f97316", // orange-500
  "#ec4899", // pink-500
];

/** Department SLA status → color token */
export const SLA_STATUS_COLOR: Record<string, string> = {
  ON_TARGET:    "#22c55e",
  WARNING:      "#f59e0b",
  EXCEEDS_LIMIT:"#ef4444",
};

/** Trend direction → icon name (material-symbols) */
export const TREND_ICON: Record<TrendDirection, string> = {
  up:      "trending_up",
  down:    "trending_down",
  neutral: "trending_flat",
};

/** Trend direction for a metric where "down" is good (e.g. MTTR, complaints) */
export function trendClass(dir: TrendDirection, downIsGood = false): string {
  if (dir === "neutral") return "text-on-surface-variant";
  const isPositive = downIsGood ? dir === "down" : dir === "up";
  return isPositive ? "text-emerald-400" : "text-red-400";
}

/** Format a number for KPI display */
export function fmtNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000)     return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString("en-IN");
}

/** Format currency in Rupees */
export function fmtCurrency(value: number): string {
  if (value >= 10_000_000) return `₹${(value / 10_000_000).toFixed(2)} Cr`;
  if (value >= 100_000)    return `₹${(value / 100_000).toFixed(1)} L`;
  return `₹${value.toLocaleString("en-IN")}`;
}

/** Format decimal */
export function fmtPct(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/** Accent color → Tailwind classes */
export const ACCENT_BG: Record<string, string> = {
  blue:   "bg-blue-500/10 border-blue-500/20 text-blue-400",
  emerald:"bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
  amber:  "bg-amber-500/10 border-amber-500/20 text-amber-400",
  red:    "bg-red-500/10 border-red-500/20 text-red-400",
  purple: "bg-purple-500/10 border-purple-500/20 text-purple-400",
  indigo: "bg-indigo-500/10 border-indigo-500/20 text-indigo-400",
};

export const ACCENT_ICON_BG: Record<string, string> = {
  blue:   "bg-blue-950/60 border-blue-800/40 text-blue-400",
  emerald:"bg-emerald-950/60 border-emerald-800/40 text-emerald-400",
  amber:  "bg-amber-950/60 border-amber-800/40 text-amber-400",
  red:    "bg-red-950/60 border-red-800/40 text-red-400",
  purple: "bg-purple-950/60 border-purple-800/40 text-purple-400",
  indigo: "bg-indigo-950/60 border-indigo-800/40 text-indigo-400",
};

/** Insight severity → colors */
export const INSIGHT_COLORS: Record<string, { bg: string; border: string; icon: string; badge: string }> = {
  critical: { bg: "bg-red-950/40",   border: "border-red-500/30",   icon: "text-red-400",   badge: "bg-red-500/15 text-red-400 border-red-500/30" },
  warning:  { bg: "bg-amber-950/40", border: "border-amber-500/30", icon: "text-amber-400", badge: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  positive: { bg: "bg-emerald-950/40",border: "border-emerald-500/30",icon: "text-emerald-400",badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  info:     { bg: "bg-blue-950/40",  border: "border-blue-500/30",  icon: "text-blue-400",  badge: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
};

/** Ward intensity → color */
export function wardIntensityColor(intensity: number): string {
  if (intensity >= 9) return "#ef4444"; // red
  if (intensity >= 7) return "#f97316"; // orange
  if (intensity >= 5) return "#f59e0b"; // amber
  if (intensity >= 3) return "#22c55e"; // green
  return "#3b82f6";                      // blue (low)
}
