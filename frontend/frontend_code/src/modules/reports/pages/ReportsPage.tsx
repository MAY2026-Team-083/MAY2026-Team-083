/**
 * Reports & Escalations Dashboard
 * Modernized to match the supplied reference design.
 * Preserves: useReports, useGenerateReport, useAnalyticsKpiSummary hooks.
 */

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useReports, useGenerateReport } from "../hooks/useReports";
import { useAnalyticsKpiSummary } from "../hooks/useKpiDashboard";
import { useEscalationKpiSummary } from "@/modules/escalations/hooks/useEscalations";
import { ROUTES } from "@/config/routes";

// ── Static placeholder data (replace with API responses when available) ──────

interface DelayQueueRow {
  id: string;
  category: string;
  zone: string;
  elapsedDays: number;
  assignedTo: string;
}

const DELAY_QUEUE: DelayQueueRow[] = [
  { id: "#WTR-9921", category: "Broken Water Main",  zone: "West Zone B-4",  elapsedDays: 12, assignedTo: "Eng. Samuel K." },
  { id: "#ST-5520",  category: "Street Light Failure", zone: "Central District", elapsedDays: 9,  assignedTo: "Electra Corp Ltd." },
  { id: "#SAN-1102", category: "Sewage Overflow",    zone: "East Slopes",    elapsedDays: 8,  assignedTo: "Sanitation Team A" },
];

interface ScheduledReport {
  id: string;
  name: string;
  meta: string;
  icon: string;
  iconBg: string;
}

const SCHEDULED_REPORTS: ScheduledReport[] = [
  { id: "sr-1", name: "Daily Dispatch Summary",    meta: "Last Run: 2h ago",          icon: "bar_chart",    iconBg: "bg-blue-100 text-blue-600" },
  { id: "sr-2", name: "Weekly Efficiency Audit",   meta: "Frequency: Every Monday",   icon: "trending_up",  iconBg: "bg-violet-100 text-violet-600" },
  { id: "sr-3", name: "Zone Escalation Report",    meta: "Frequency: Bi-weekly",      icon: "warning",      iconBg: "bg-orange-100 text-orange-600" },
];

// ── Component ─────────────────────────────────────────────────────────────────

export function ReportsPage() {
  const { data: reportsData }  = useReports(1);
  const generateReport         = useGenerateReport();
  const kpiQuery               = useAnalyticsKpiSummary();
  const escalationKpi          = useEscalationKpiSummary();

  const kpi = kpiQuery.data;
  const escKpi = escalationKpi.data;

  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateReport = (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    generateReport.mutate(
      { reportType: "DEPARTMENT_PERFORMANCE", timePeriod: "Last 30 Days" },
      {
        onSettled: () => setIsGenerating(false),
      },
    );
  };

  const handleDownload = (id: string) => {
    const link = document.createElement("a");
    link.href = `/api/v1/reports/${id}/download`;
    link.setAttribute("download", `report_${id}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Reports &amp; Escalations
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            System oversight for municipal activity and urgent citizen requests.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerateReport}
          disabled={isGenerating}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md transition-all shrink-0 disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Generate custom report
        </button>
      </div>

      {/* ── ROW 1: Critical Delay Queue + Scheduled Reports ──────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Critical Delay Queue ─────────────────────────────────────────── */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-red-500 text-[22px]">schedule</span>
              <h2 className="text-base font-extrabold text-on-surface">Critical Delay Queue</h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold uppercase tracking-wider">
                OVERDUE &gt; 7 DAYS
              </span>
            </div>
            <Link
              to={ROUTES.ESCALATIONS}
              className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
            >
              View Archive
              <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Complaint ID</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Zone</th>
                  <th className="px-5 py-3">Elapsed Time</th>
                  <th className="px-5 py-3">Assigned To</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {DELAY_QUEUE.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4">
                      <Link
                        to={ROUTES.COMPLAINT_LIST}
                        className="text-blue-600 font-extrabold hover:underline"
                      >
                        {row.id}
                      </Link>
                    </td>
                    <td className="px-5 py-4 font-medium text-on-surface">{row.category}</td>
                    <td className="px-5 py-4 text-gray-500 text-xs">{row.zone}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0" />
                        <span className="text-red-600 font-extrabold text-sm">
                          {row.elapsedDays} Days
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-600">{row.assignedTo}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownload("DEL-9921")}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                        aria-label="Escalate complaint"
                        title="Escalate"
                      >
                        <span className="material-symbols-outlined text-[18px]">priority_high</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Scheduled Reports ───────────────────────────────────────────── */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <span className="material-symbols-outlined text-blue-600 text-[20px]">schedule</span>
            <h2 className="text-base font-extrabold text-on-surface">Scheduled Reports</h2>
          </div>

          <div className="flex-1 divide-y divide-gray-100">
            {SCHEDULED_REPORTS.map((sr) => (
              <div key={sr.id} className="px-5 py-4 flex items-center justify-between gap-3 hover:bg-gray-50 transition-colors">
                <div>
                  <p className="text-sm font-bold text-on-surface">{sr.name}</p>
                  <p className="text-[11px] text-gray-400 uppercase tracking-wide mt-0.5">{sr.meta}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button type="button" onClick={() => handleDownload(sr.id)} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-colors" aria-label="Copy schedule">
                    <span className="material-symbols-outlined text-[16px]">content_copy</span>
                  </button>
                  <Link to={ROUTES.REPORT_SCHEDULES} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-colors" aria-label="Edit schedule">
                    <span className="material-symbols-outlined text-[16px]">edit_note</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="p-5 border-t border-gray-100">
            <Link
              to={ROUTES.REPORT_SCHEDULES}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-blue-600 text-blue-600 text-sm font-bold hover:bg-blue-50 transition-colors"
            >
              Manage All Schedules
            </Link>
          </div>
        </div>
      </div>

      {/* ── ROW 2: Recurring Hotspots + AI Suggestion ──────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Recurring Hotspots GIS Card ────────────────────────────────── */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600 text-[20px]">location_on</span>
              <h2 className="text-base font-extrabold text-on-surface">Recurring Hotspots</h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-600 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              High Frequency
            </span>
          </div>
          <div className="relative h-64 bg-gradient-to-b from-slate-100 to-slate-200 overflow-hidden">
            {/* Static map-like grid overlay */}
            <div className="absolute inset-0 opacity-30"
              style={{
                backgroundImage: "linear-gradient(rgba(99,102,241,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.3) 1px, transparent 1px)",
                backgroundSize: "40px 40px",
              }}
            />
            {/* Heatmap radial overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-48 rounded-full bg-red-400/20 blur-3xl" />
              <div className="absolute w-28 h-28 rounded-full bg-red-500/25 blur-2xl" />
              <div className="absolute w-14 h-14 rounded-full bg-red-600/30 blur-xl" />
            </div>
            {/* City labels */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-gray-600 text-2xl font-bold opacity-60">Delhi</p>
                <p className="text-gray-500 text-lg opacity-40">दिल्ली</p>
              </div>
            </div>
            {/* Marker pin */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full">
              <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center shadow-lg border-2 border-white">
                <span className="material-symbols-outlined text-white text-[16px]">location_on</span>
              </div>
              <div className="w-0 h-0 border-l-4 border-r-4 border-t-8 border-l-transparent border-r-transparent border-t-red-600 mx-auto" />
            </div>
            {/* Corner labels */}
            <p className="absolute top-2 left-3 text-[10px] text-gray-400 font-medium">PITAMPURA</p>
            <p className="absolute top-2 right-3 text-[10px] text-gray-400 font-medium">SHAHDARA</p>
            <p className="absolute bottom-2 left-3 text-[10px] text-gray-400 font-medium">NARAINA</p>
            <p className="absolute bottom-2 right-3 text-[10px] text-gray-400 font-medium">V3S MALL</p>
          </div>
        </div>

        {/* AI Suggestion Card ──────────────────────────────────────────── */}
        <div className="bg-gradient-to-br from-orange-50 via-orange-50 to-amber-100 rounded-2xl border border-orange-200 shadow-sm overflow-hidden relative flex flex-col">
          {/* Decorative watermark */}
          <div className="absolute bottom-0 right-0 opacity-10 pointer-events-none">
            <span className="material-symbols-outlined text-[140px] text-orange-500">bolt</span>
          </div>

          <div className="p-6 flex-1 relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-full bg-orange-500 flex items-center justify-center shadow-md">
                <span className="material-symbols-outlined text-white text-[18px]">lightbulb</span>
              </div>
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-orange-600">
                AI Suggestion
              </span>
            </div>

            <h3 className="text-xl font-extrabold text-on-surface leading-snug mb-3">
              Proposed Infrastructure:<br />
              Smart Grid Upgrade<br />
              (Zone West)
            </h3>

            <p className="text-sm text-gray-700 leading-relaxed mb-5">
              Data trends indicate 78% of Street Light complaints originate from
              aging sub-stations in Zone West. A synchronized LED Smart Grid
              upgrade is projected to reduce maintenance calls by 62% annually.
            </p>

            {/* Avatar stack */}
            <div className="flex items-center gap-2 mb-5">
              <div className="flex -space-x-2">
                {["bg-blue-400", "bg-emerald-400", "bg-violet-400"].map((bg, i) => (
                  <div key={i} className={`w-7 h-7 rounded-full ${bg} border-2 border-white flex items-center justify-center`}>
                    <span className="material-symbols-outlined text-white text-[12px]">person</span>
                  </div>
                ))}
              </div>
              <span className="text-xs font-bold text-gray-500">+4 analysts</span>
            </div>

            {/* CTA */}
            <button
              type="button"
              onClick={() => handleDownload("AI_BRIEF_ZONE_WEST")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-extrabold shadow-md transition-all"
            >
              <span className="material-symbols-outlined text-[16px]">article</span>
              Generate Full Brief
            </button>
          </div>
        </div>
      </div>

      {/* ── Bottom KPI Row ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

        {/* Reports Generated Today */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-1">
            Reports Generated Today
          </p>
          <p className="text-4xl font-extrabold text-on-surface">124</p>
          <div className="flex items-center gap-1 mt-1.5">
            <span className="material-symbols-outlined text-emerald-500 text-[16px]">trending_up</span>
            <span className="text-xs font-bold text-emerald-600">12% from yesterday</span>
          </div>
        </div>

        {/* Active Escalations */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-1">
            Active Escalations
          </p>
          <p className="text-4xl font-extrabold text-red-600">
            {escKpi?.escalatedComplaints ?? 18}
          </p>
          <div className="flex items-center gap-1 mt-1.5">
            <span className="material-symbols-outlined text-amber-500 text-[14px]">warning</span>
            <span className="text-xs font-bold text-amber-600">4 critical response needed</span>
          </div>
        </div>

        {/* Data Fidelity */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-1">
            Data Fidelity
          </p>
          <p className="text-4xl font-extrabold text-on-surface">99.2%</p>
          <div className="flex items-center gap-1 mt-1.5">
            <span className="material-symbols-outlined text-blue-500 text-[14px]">verified</span>
            <span className="text-xs font-bold text-blue-600">Blockchain verified logs</span>
          </div>
        </div>

        {/* System Uptime */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-1">
            System Uptime
          </p>
          <p className="text-4xl font-extrabold text-on-surface">24d 0h</p>
          <div className="flex items-center gap-1 mt-1.5">
            <span className="material-symbols-outlined text-emerald-500 text-[14px]">check_circle</span>
            <span className="text-xs font-bold text-emerald-600">All services operational</span>
          </div>
        </div>
      </div>
    </div>
  );me="text-xs font-bold text-blue-600">Blockchain verified logs</span>
          </div>
        </div>

        {/* System Uptime */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-1">
            System Uptime
          </p>
          <p className="text-4xl font-extrabold text-on-surface">24d 0h</p>
          <div className="flex items-center gap-1 mt-1.5">
            <span className="material-symbols-outlined text-emerald-500 text-[14px]">check_circle</span>
            {/* TODO: Connect system health endpoint */}
            <span className="text-xs font-bold text-emerald-600">All services operational</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReportsPage;
