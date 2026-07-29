/**
 * Report Schedules Page
 * Modernized to match the supplied reference design.
 * Preserves all scheduling functionality via TODO markers.
 */

import { useState } from "react";
import { Switch } from "@/components/ui/Switch";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ScheduleItem {
  id: string;
  name: string;
  frequency: "Weekly" | "Monthly" | "Quarterly";
  nextRun: string;
  status: "Active" | "Paused";
  enabled: boolean;
  icon: string;
  iconBg: string;
}

// ── Static placeholder data (replace with API when endpoint is available) ─────

const INITIAL_SCHEDULES: ScheduleItem[] = [
  {
    id: "sched-1",
    name: "Weekly Department Performance",
    frequency: "Weekly",
    nextRun: "Jul 27, 2026 at 08:00 AM",
    status: "Active",
    enabled: true,
    icon: "bar_chart",
    iconBg: "bg-blue-600",
  },
  {
    id: "sched-2",
    name: "Monthly Complaint Volume",
    frequency: "Monthly",
    nextRun: "Aug 1, 2026 at 09:00 AM",
    status: "Active",
    enabled: true,
    icon: "article",
    iconBg: "bg-orange-500",
  },
  {
    id: "sched-3",
    name: "Quarterly SLA Compliance",
    frequency: "Quarterly",
    nextRun: "N/A",
    status: "Paused",
    enabled: false,
    icon: "policy",
    iconBg: "bg-gray-400",
  },
];

const FREQUENCY_COLORS: Record<ScheduleItem["frequency"], string> = {
  Weekly:    "bg-blue-100 text-blue-700",
  Monthly:   "bg-violet-100 text-violet-700",
  Quarterly: "bg-gray-100 text-gray-600",
};

// ── Component ─────────────────────────────────────────────────────────────────

export function ReportSchedulesPage() {
  const [schedules, setSchedules] = useState<ScheduleItem[]>(INITIAL_SCHEDULES);

  const toggleSchedule = (id: string, value: boolean) => {
    // TODO: Connect Report Schedule enable/disable API
    setSchedules((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, enabled: value, status: value ? "Active" : "Paused" }
          : s,
      ),
    );
  };

  const handleEdit = (_id: string) => {
    // TODO: Connect Report Schedule edit API / open form modal
    alert(`Edit schedule ${_id}`);
  };

  const handleDelete = (_id: string) => {
    // TODO: Connect Report Schedule delete API
    if (window.confirm("Delete this schedule?")) {
      setSchedules((prev) => prev.filter((s) => s.id !== _id));
    }
  };

  const handleNewSchedule = () => {
    // TODO: Connect Report Schedule create API / open form modal
    alert("Open new schedule form");
  };

  return (
    <div className="space-y-6 pb-16">

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Report Schedules
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Manage automated municipal data distribution
          </p>
        </div>
        <button
          type="button"
          onClick={handleNewSchedule}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          New Schedule
        </button>
      </div>

      {/* ── Schedule Cards ─────────────────────────────────────────────────── */}
      <div className="space-y-3">
        {schedules.map((sched) => (
          <div
            key={sched.id}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            {/* Icon */}
            <div className={`w-12 h-12 rounded-xl ${sched.iconBg} flex items-center justify-center flex-shrink-0`}>
              <span className="material-symbols-outlined text-white text-[22px]">{sched.icon}</span>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="text-base font-extrabold text-on-surface">{sched.name}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${FREQUENCY_COLORS[sched.frequency]}`}>
                  {sched.frequency}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                {sched.status === "Paused" ? (
                  <>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">pause_circle</span>
                      Status: Paused
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                      Next Run: N/A
                    </span>
                  </>
                ) : (
                  <span className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                    Next Run: {sched.nextRun}
                    <span className="ml-2 flex items-center gap-1 text-emerald-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      Active
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Toggle + Actions */}
            <div className="flex items-center gap-4 flex-shrink-0">
              <div className="flex flex-col items-center gap-0.5">
                <Switch
                  id={`toggle-${sched.id}`}
                  checked={sched.enabled}
                  onChange={(val) => toggleSchedule(sched.id, val)}
                />
                <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">
                  {sched.enabled ? "ENABLED" : "DISABLED"}
                </span>
              </div>

              <div className="w-px h-10 bg-gray-200" />

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleEdit(sched.id)}
                  aria-label={`Edit ${sched.name}`}
                  className="w-9 h-9 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(sched.id)}
                  aria-label={`Delete ${sched.name}`}
                  className="w-9 h-9 rounded-lg hover:bg-red-50 flex items-center justify-center text-gray-400 hover:text-red-600 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Bottom Info Section ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-4">
        {/* Analytics Preview Card */}
        <div className="lg:col-span-2 rounded-2xl overflow-hidden border border-gray-200 shadow-sm bg-white relative min-h-[180px]">
          {/* TODO: Connect GIS analytics preview */}
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(rgba(59,130,246,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.4) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/60 to-indigo-900/40" />
          {/* Hotspot dots */}
          {[
            { top: "30%", left: "45%", size: 24 },
            { top: "20%", left: "60%", size: 14 },
            { top: "55%", left: "35%", size: 18 },
            { top: "60%", left: "65%", size: 10 },
            { top: "40%", left: "25%", size: 12 },
          ].map((dot, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-blue-400 opacity-80"
              style={{
                top: dot.top, left: dot.left,
                width: dot.size, height: dot.size,
                transform: "translate(-50%,-50%)",
              }}
            />
          ))}
          <div className="absolute bottom-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-xl">
            <p className="text-white text-xs font-bold">System Analytics Integrated</p>
          </div>
        </div>

        {/* Info Panel */}
        <div className="bg-blue-50 rounded-2xl border border-blue-200 shadow-sm p-6 flex flex-col justify-center">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center mb-3">
            <span className="material-symbols-outlined text-blue-600 text-[20px]">info</span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">
            Scheduled reports are sent automatically to designated department
            heads every Monday morning.
          </p>
          <p className="mt-3 text-xs text-gray-400">
            Configure frequency, recipients, and format in each schedule card
            above.
          </p>
        </div>
      </div>
    </div>
  );
}
