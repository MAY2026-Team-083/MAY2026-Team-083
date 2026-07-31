// ─────────────────────────────────────────────────────────────────────────────
// Project Timeline Chart — Gantt-style municipal project timeline with milestones
// ─────────────────────────────────────────────────────────────────────────────
import { memo } from "react";
import type { ProjectTimelineItem, ProjectStatus } from "../types/analytics.types";
import { ChartEmpty, ChartError, ChartSkeleton } from "./ChartPrimitives";
import { fmtCurrency } from "../utils/chart.utils";

interface ProjectTimelineChartProps {
  projects?: ProjectTimelineItem[];
  totalBudget?: number;
  totalSpent?: number;
  period?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onProjectClick?: (projectId: number) => void;
}

const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string; bg: string }> = {
  active:    { label: "Active",    color: "text-blue-400 font-extrabold",   bg: "bg-blue-500/10 border-blue-500/30"    },
  completed: { label: "Completed", color: "text-emerald-400 font-extrabold",bg: "bg-emerald-500/10 border-emerald-500/30"},
  on_hold:   { label: "On Hold",   color: "text-amber-400 font-extrabold",  bg: "bg-amber-500/10 border-amber-500/30 text-amber-400" },
  overdue:   { label: "Overdue",   color: "text-red-400 font-extrabold",    bg: "bg-red-500/10 border-red-500/30 text-red-400"     },
  planning:  { label: "Planning",  color: "text-purple-400 font-extrabold", bg: "bg-purple-500/10 border-purple-500/30"  },
};

function ProjectTimelineChartInner({
  projects, totalBudget, totalSpent, period, isLoading, isError, onRetry, onProjectClick,
}: ProjectTimelineChartProps) {
  if (isLoading) return <ChartSkeleton />;
  if (isError)   return <ChartError onRetry={onRetry} />;
  if (!projects || projects.length === 0) return <ChartEmpty />;

  return (
    <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-on-surface">Municipal Project Timeline</h3>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Infrastructure project milestones & execution stage — {period ?? "FY 2026"}
          </p>
          <div className="flex items-center gap-4 mt-2 text-xs font-bold">
            <span className="text-on-surface">
              Budget: {totalBudget ? fmtCurrency(totalBudget) : "₹0"}
            </span>
            <span className="text-on-surface-variant">
              Spent: {totalSpent ? fmtCurrency(totalSpent) : "₹0"}
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-2 flex-wrap">
          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
            <span key={k} className={`px-2 py-0.5 rounded-full text-[9px] border ${v.bg} ${v.color}`}>
              {v.label}
            </span>
          ))}
        </div>
      </div>

      {/* Projects List with Gantt progress */}
      <div className="space-y-4">
        {projects.map((proj) => {
          const cfg = STATUS_CONFIG[proj.status];
          return (
            <div
              key={proj.id}
              onClick={() => onProjectClick?.(proj.id)}
              className={`p-4 rounded-2xl border border-outline-variant/40 bg-surface-container-low/50 hover:bg-surface-container-low transition-colors ${
                onProjectClick ? "cursor-pointer" : ""
              }`}
            >
              {/* Top row */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-on-surface">{proj.name}</span>
                  <span className="text-[10px] font-bold text-on-surface-variant px-2 py-0.5 rounded-md bg-surface-container border border-outline-variant/40">
                    {proj.department}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono text-on-surface-variant">
                    {proj.startDate} → {proj.endDate}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] border ${cfg.bg} ${cfg.color}`}>
                    {cfg.label}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-on-surface-variant">Execution: {proj.completionPct}%</span>
                  <span className="text-on-surface-variant">
                    Spent: {fmtCurrency(proj.spent)} / {fmtCurrency(proj.budget)}
                  </span>
                </div>
                <div className="h-2.5 bg-surface-container rounded-full overflow-hidden relative">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${proj.completionPct}%`,
                      backgroundColor:
                        proj.status === "completed" ? "#22c55e" :
                        proj.status === "overdue" ? "#ef4444" :
                        proj.status === "on_hold" ? "#f59e0b" : "#3b82f6",
                    }}
                  />
                </div>
              </div>

              {/* Milestones */}
              {proj.milestones && proj.milestones.length > 0 && (
                <div className="flex items-center gap-4 mt-3 pt-2 border-t border-outline-variant/20 flex-wrap">
                  <span className="text-[9px] font-black text-on-surface-variant uppercase tracking-widest">
                    Milestones:
                  </span>
                  {proj.milestones.map((m, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-[10px]">
                      <span
                        className={`material-symbols-outlined text-[13px] ${
                          m.done ? "text-emerald-400" : "text-on-surface-variant opacity-60"
                        }`}
                      >
                        {m.done ? "check_circle" : "radio_button_unchecked"}
                      </span>
                      <span className={m.done ? "font-bold text-on-surface" : "text-on-surface-variant font-medium"}>
                        {m.label} ({m.date})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ProjectTimelineChart = memo(ProjectTimelineChartInner);
