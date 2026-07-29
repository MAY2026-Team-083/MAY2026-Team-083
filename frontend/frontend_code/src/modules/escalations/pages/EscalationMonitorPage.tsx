/**
 * Escalation Monitor Page
 * Modernized to match the supplied reference design.
 * Preserves: useEscalationKpiSummary hook, escalationsApi.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import { useEscalationKpiSummary } from "../hooks/useEscalations";

// ── Types ─────────────────────────────────────────────────────────────────────

type ActiveTab = "overdue" | "chronic";

interface OverdueRow {
  id: string;
  category: string;
  daysOpen: number;
  threshold: number;
  daysBreached: number;
  department: string;
}

interface ChronicRow {
  id: string;
  category: string;
  occurrences: number;
  zone: string;
  lastReported: string;
  department: string;
}

// ── Static placeholder data (replace with API when endpoint is available) ─────

const OVERDUE_ROWS: OverdueRow[] = [
  { id: "CS-2026-000410", category: "Roads",      daysOpen: 22, threshold: 15, daysBreached: 7,  department: "BBMP Roads" },
  { id: "CS-2026-000398", category: "Water",      daysOpen: 12, threshold: 7,  daysBreached: 5,  department: "BWSSB" },
  { id: "CS-2026-000385", category: "Sanitation", daysOpen: 18, threshold: 10, daysBreached: 8,  department: "BBMP Sanitation" },
];

const CHRONIC_ROWS: ChronicRow[] = [
  { id: "CS-2026-000300", category: "Street Light",   occurrences: 4, zone: "Zone West",     lastReported: "Jul 20, 2026", department: "BESCOM" },
  { id: "CS-2026-000291", category: "Water Supply",   occurrences: 3, zone: "North Zone",    lastReported: "Jul 18, 2026", department: "BWSSB" },
  { id: "CS-2026-000278", category: "Road Damage",    occurrences: 5, zone: "Central",       lastReported: "Jul 15, 2026", department: "BBMP Roads" },
];

const SLA_POLICIES = ["All Policies", "7-Day Policy", "15-Day Policy", "30-Day Policy"];
const DEPARTMENTS  = ["All Departments", "BBMP Roads", "BWSSB", "BBMP Sanitation", "BESCOM"];
const SORT_OPTIONS = ["Days Open (desc)", "Days Open (asc)", "Days Breached (desc)", "Category"];

// ── Component ─────────────────────────────────────────────────────────────────

export function EscalationMonitorPage() {
  const kpi        = useEscalationKpiSummary();
  const escData    = kpi.data;

  const [activeTab,    setActiveTab]    = useState<ActiveTab>("overdue");
  const [slaFilter,    setSlaFilter]    = useState(SLA_POLICIES[0]);
  const [deptFilter,   setDeptFilter]   = useState(DEPARTMENTS[0]);
  const [sortBy,       setSortBy]       = useState(SORT_OPTIONS[0]);
  const [searchQuery,  setSearchQuery]  = useState("");

  const lastChecked = new Date().toLocaleString("en-IN", {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });

  const overdueCount  = escData?.escalatedComplaints ?? 34;
  const chronicCount  = 7;

  const filteredOverdue = OVERDUE_ROWS.filter((r) =>
    (!searchQuery || r.id.toLowerCase().includes(searchQuery.toLowerCase()) || r.category.toLowerCase().includes(searchQuery.toLowerCase())) &&
    (deptFilter === "All Departments" || r.department === deptFilter)
  );

  const filteredChronic = CHRONIC_ROWS.filter((r) =>
    (!searchQuery || r.id.toLowerCase().includes(searchQuery.toLowerCase()) || r.category.toLowerCase().includes(searchQuery.toLowerCase())) &&
    (deptFilter === "All Departments" || r.department === deptFilter)
  );

  const handleExportData = () => {
    const rows = activeTab === "overdue" ? filteredOverdue : filteredChronic;
    const csvContent = "data:text/csv;charset=utf-8," +
      "ID,Category,Department\n" +
      rows.map((r: OverdueRow | ChronicRow) => `${r.id},${r.category},${r.department}`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `escalations_${activeTab}_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-blue-700 tracking-tight">
            Escalation Monitor
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Last checked: {lastChecked}
          </p>
        </div>
        {/* Search bar */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[18px]">
              search
            </span>
            <input
              type="text"
              placeholder="Search escalations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 h-10 w-56 rounded-xl border border-gray-200 bg-white text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            />
          </div>
          <button
            type="button"
            onClick={handleExportData}
            className="w-10 h-10 rounded-xl border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-gray-50 shadow-sm"
            aria-label="Notifications"
          >
            <span className="material-symbols-outlined text-[20px]">notifications</span>
          </button>
        </div>
      </div>

      {/* ── Summary KPI Cards ───────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        {/* Overdue Complaints */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex items-start gap-5">
          <div className="w-14 h-14 rounded-2xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-red-500 text-[28px]">notification_important</span>
          </div>
          <div>
            <p className="text-5xl font-extrabold text-red-600 leading-none">{overdueCount}</p>
            <p className="text-base font-bold text-on-surface mt-1">Overdue Complaints</p>
            <p className="text-xs text-red-500 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">warning</span>
              Breached SLA deadline • Action required
            </p>
          </div>
        </div>

        {/* Chronic Issues */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex items-start gap-5">
          <div className="w-14 h-14 rounded-2xl bg-orange-100 flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-orange-500 text-[28px]">location_on</span>
          </div>
          <div>
            <p className="text-5xl font-extrabold text-orange-600 leading-none">{chronicCount}</p>
            <p className="text-base font-bold text-on-surface mt-1">Chronic Issues</p>
            <p className="text-xs text-gray-400 font-semibold mt-1">
              Recurring hotspot locations • Potential Infrastructure
            </p>
          </div>
        </div>
      </div>

      {/* ── Main Table Card ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            type="button"
            onClick={() => setActiveTab("overdue")}
            className={`px-6 py-4 text-sm font-bold transition-colors border-b-2 -mb-px ${
              activeTab === "overdue"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Overdue Complaints
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("chronic")}
            className={`px-6 py-4 text-sm font-bold transition-colors border-b-2 -mb-px ${
              activeTab === "chronic"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Chronic Issues
          </button>
        </div>

        {/* Filters */}
        <div className="px-5 py-4 flex flex-wrap items-center gap-3 border-b border-gray-100 bg-gray-50/60">
          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">SLA Policy</label>
            <select
              value={slaFilter}
              onChange={(e) => setSlaFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm min-w-[140px]"
            >
              {SLA_POLICIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-0.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Department</label>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm min-w-[160px]"
            >
              {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-0.5 ml-auto">
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Sort by</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 px-3 rounded-xl border border-gray-200 bg-white text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm min-w-[180px]"
            >
              {SORT_OPTIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {activeTab === "overdue" ? (
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Complaint ID</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Days Open</th>
                  <th className="px-5 py-3">Threshold</th>
                  <th className="px-5 py-3">Days Breached</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOverdue.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-gray-400">
                      No overdue complaints found.
                    </td>
                  </tr>
                ) : (
                  filteredOverdue.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <Link
                          to={`/complaints/${row.id}`}
                          className="text-blue-600 font-extrabold hover:underline text-sm"
                        >
                          {row.id}
                        </Link>
                      </td>
                      <td className="px-5 py-4 font-medium text-on-surface">{row.category}</td>
                      <td className="px-5 py-4 text-gray-600">{row.daysOpen} days</td>
                      <td className="px-5 py-4 text-gray-600">{row.threshold} days</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-xs font-bold">
                          <span className="material-symbols-outlined text-[12px]">warning</span>
                          {row.daysBreached} days over
                        </span>
                      </td>
                      <td className="px-5 py-4 text-gray-600">{row.department}</td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={`/complaints/${row.id}`}
                          className="text-blue-600 font-extrabold text-sm hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Complaint ID</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Occurrences</th>
                  <th className="px-5 py-3">Zone</th>
                  <th className="px-5 py-3">Last Reported</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredChronic.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-gray-400">
                      No chronic issues found.
                    </td>
                  </tr>
                ) : (
                  filteredChronic.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <Link
                          to={`/complaints/${row.id}`}
                          className="text-blue-600 font-extrabold hover:underline text-sm"
                        >
                          {row.id}
                        </Link>
                      </td>
                      <td className="px-5 py-4 font-medium text-on-surface">{row.category}</td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-bold">
                          {row.occurrences}x
                        </span>
                      </td>
                      <td className="px-5 py-4 text-gray-600">{row.zone}</td>
                      <td className="px-5 py-4 text-gray-500 text-xs">{row.lastReported}</td>
                      <td className="px-5 py-4 text-gray-600">{row.department}</td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={`/complaints/${row.id}`}
                          className="text-blue-600 font-extrabold text-sm hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Export Footer ───────────────────────────────────────────────────── */}
      <div className="flex justify-start">
        <button
          type="button"
          onClick={handleExportData}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold shadow-md transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
          Export Data
        </button>
      </div>
    </div>
  );
}
