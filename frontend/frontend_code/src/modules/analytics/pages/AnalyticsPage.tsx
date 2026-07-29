import React, { useState } from "react";
import { useAnalytics } from "../hooks/useAnalytics";
import { Button } from "@/components/ui/Button";

type TimeRange = "Daily" | "Weekly" | "Monthly";

export function AnalyticsPage() {
  const { data: analyticsData } = useAnalytics();
  const [timeRange, setTimeRange] = useState<TimeRange>("Daily");
  const [selectedWard, setSelectedWard] = useState<string>("ALL");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");

  const handleExportPDF = () => {
    // TODO: Connect Export PDF endpoint
    alert("Exporting Governance Analytics report to PDF...");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Header & Top Control Bar ──────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Governance Analytics
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-1">
            Real-time performance metrics and grievance hotspots across City Wards.
          </p>
        </div>

        {/* Top Control Filters */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Time range pill */}
          <div className="p-1 rounded-xl bg-slate-100 flex items-center gap-1 border border-outline-variant/40">
            {(["Daily", "Weekly", "Monthly"] as TimeRange[]).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setTimeRange(range)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  timeRange === range
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {range}
              </button>
            ))}
          </div>

          {/* Ward filter */}
          <select
            value={selectedWard}
            onChange={(e) => setSelectedWard(e.target.value)}
            className="px-3.5 h-9 text-xs font-bold bg-surface border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
          >
            <option value="ALL">All Wards</option>
            <option value="WARD_12">Ward 12 - Indiranagar</option>
            <option value="WARD_14">Ward 14 - Koramangala</option>
            <option value="WARD_42">Ward 42 - Central CBD</option>
          </select>

          {/* Department filter */}
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="px-3.5 h-9 text-xs font-bold bg-surface border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
          >
            <option value="ALL">All Departments</option>
            <option value="ROADS">Roads & Maintenance</option>
            <option value="WATER">Water Supply</option>
            <option value="WASTE">Waste Management</option>
            <option value="LIGHTING">Street Lighting</option>
          </select>

          {/* Export PDF Button */}
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleExportPDF}
            className="h-9 px-4 rounded-xl border-outline-variant/70 font-bold text-xs text-on-surface hover:bg-surface-container-low flex items-center gap-1.5 shadow-sm"
          >
            <span className="material-symbols-outlined text-[16px]">file_download</span>
            Export PDF
          </Button>
          {/* TODO: Connect Export PDF endpoint */}
        </div>
      </div>

      {/* ── KPI Cards Row (4 Cards) ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Resolution Rate */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">analytics</span>
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-0.5">
              ↑ 12%
            </span>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">RESOLUTION RATE</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-on-surface">94.2%</span>
            <span className="text-xs font-semibold text-on-surface-variant">/ month</span>
          </div>
        </div>

        {/* Avg. MTTR */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">timer</span>
            </div>
            <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full flex items-center gap-0.5">
              ↑ 4h
            </span>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">AVG. MTTR</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-on-surface">18.5h</span>
            <span className="text-xs font-semibold text-on-surface-variant">target: 12h</span>
          </div>
        </div>

        {/* Open Tickets */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">assignment_late</span>
            </div>
            <span className="text-xs font-semibold text-on-surface-variant">
              -8% vs LW
            </span>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">OPEN TICKETS</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-on-surface">1,204</span>
          </div>
        </div>

        {/* Active Wardens */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">group</span>
            </div>
          </div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">ACTIVE WARDENS</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-on-surface">82</span>
            <span className="text-xs font-semibold text-on-surface-variant">Across 52 Wards</span>
          </div>
        </div>
      </div>

      {/* ── Main Widgets Grid (2x2) ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Widget 1: Complaint Volume Trends */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-title-md font-extrabold text-on-surface">Complaint Volume Trends</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">Cumulative reports across all categories over 6 months.</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold text-on-surface-variant">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                Current Year
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-200" />
                Last Year
              </span>
            </div>
          </div>

          {/* Bar Chart Graphic */}
          <div className="h-64 pt-6 flex items-end justify-between gap-4 border-b border-outline-variant/30 px-2">
            {[
              { month: "JAN", current: 65, last: 50 },
              { month: "FEB", current: 45, last: 40 },
              { month: "MAR", current: 95, last: 60, highlight: true },
              { month: "APR", current: 50, last: 45 },
              { month: "MAY", current: 75, last: 65 },
              { month: "JUN", current: 85, last: 70 },
            ].map(({ month, current, last, highlight }) => (
              <div key={month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                <div className="w-full flex items-end justify-center gap-1.5 h-full">
                  <div
                    style={{ height: `${last}%` }}
                    className="w-1/2 bg-blue-200/80 rounded-t-lg transition-all"
                  />
                  <div
                    style={{ height: `${current}%` }}
                    className={`w-1/2 rounded-t-lg transition-all ${
                      highlight ? "bg-blue-600 shadow-md" : "bg-blue-300"
                    }`}
                  />
                </div>
                <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">{month}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Widget 2: Complaint Categories */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-5">
          <div>
            <h3 className="text-title-md font-extrabold text-on-surface">Complaint Categories</h3>
            <p className="text-xs text-on-surface-variant mt-0.5">Distribution of grievance types.</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-8 py-2">
            {/* Donut Simulation */}
            <div className="relative w-44 h-44 rounded-full border-[18px] border-blue-600 border-t-amber-700 border-r-blue-400 flex items-center justify-center shrink-0">
              <div className="text-center">
                <span className="text-2xl font-extrabold text-on-surface block">42%</span>
                <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">WASTE</span>
              </div>
            </div>

            {/* Category Breakdown List */}
            <div className="space-y-3 flex-1 w-full text-body-sm">
              {[
                { name: "Waste Management", pct: "42%", color: "bg-blue-600" },
                { name: "Roads & Potholes", pct: "28%", color: "bg-amber-700" },
                { name: "Water Supply", pct: "15%", color: "bg-blue-400" },
                { name: "Street Lighting", pct: "15%", color: "bg-slate-300" },
              ].map((cat) => (
                <div key={cat.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${cat.color}`} />
                    <span className="font-semibold text-on-surface">{cat.name}</span>
                  </div>
                  <span className="font-extrabold text-on-surface">{cat.pct}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Widget 3: Ward-wise KPI Heatmap */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-title-md font-extrabold text-on-surface">Ward-wise KPI Heatmap</h3>
              <p className="text-xs text-on-surface-variant mt-0.5">Spatial distribution of critical issues.</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold text-on-surface-variant">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                Critical
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                Medium
              </span>
            </div>
          </div>

          {/* GIS Heatmap Simulation Box */}
          <div className="relative h-64 rounded-2xl bg-[#e6ecf2] overflow-hidden border border-outline-variant/40">
            <img
              src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=700&auto=format&fit=crop&q=70"
              alt="Ward Heatmap"
              className="w-full h-full object-cover opacity-85"
            />
            {/* Hotspot callout card overlay */}
            <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm p-3.5 rounded-2xl shadow-lg border border-outline-variant/30 space-y-1">
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">HOTSPOT WARD 42</p>
              <div className="flex items-center gap-4 text-xs">
                <div>
                  <span className="text-lg font-extrabold text-red-600 block leading-tight">422</span>
                  <span className="text-[10px] text-on-surface-variant font-bold uppercase">ISSUES</span>
                </div>
                <div className="w-px h-6 bg-outline-variant/40" />
                <div>
                  <span className="text-lg font-extrabold text-blue-600 block leading-tight">64h</span>
                  <span className="text-[10px] text-on-surface-variant font-bold uppercase">MTTR</span>
                </div>
              </div>
            </div>
            {/* TODO: Connect GIS Map */}
          </div>
        </div>

        {/* Widget 4: Department Performance */}
        <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-5">
          <div>
            <h3 className="text-title-md font-extrabold text-on-surface">Department Performance</h3>
            <p className="text-xs text-on-surface-variant mt-0.5">Efficiency metrics by governance body.</p>
          </div>

          <div className="space-y-4 text-body-sm">
            {/* Water Supply */}
            <div>
              <div className="flex items-center justify-between font-bold mb-1">
                <span className="text-on-surface">WATER SUPPLY</span>
                <span className="text-emerald-600">98% Resolved</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full w-[98%]" />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant mt-1">
                <span>MTTR: 8.2h</span>
                <span className="text-emerald-700 font-extrabold">ON TARGET</span>
              </div>
            </div>

            {/* Waste Management */}
            <div>
              <div className="flex items-center justify-between font-bold mb-1">
                <span className="text-on-surface">WASTE MANAGEMENT</span>
                <span className="text-blue-600">72% Resolved</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full w-[72%]" />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant mt-1">
                <span>MTTR: 22.5h</span>
                <span className="text-red-600 font-extrabold">EXCEEDS LIMIT</span>
              </div>
            </div>

            {/* Road Maintenance */}
            <div>
              <div className="flex items-center justify-between font-bold mb-1">
                <span className="text-on-surface">ROAD MAINTENANCE</span>
                <span className="text-blue-600">85% Resolved</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full w-[85%]" />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant mt-1">
                <span>MTTR: 14.1h</span>
                <span className="text-amber-600 font-extrabold">WARNING</span>
              </div>
            </div>

            {/* Street Lighting */}
            <div>
              <div className="flex items-center justify-between font-bold mb-1">
                <span className="text-on-surface">STREET LIGHTING</span>
                <span className="text-emerald-600">94% Resolved</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full w-[94%]" />
              </div>
              <div className="flex items-center justify-between text-[11px] font-semibold text-on-surface-variant mt-1">
                <span>MTTR: 10.4h</span>
                <span className="text-emerald-700 font-extrabold">ON TARGET</span>
              </div>
            </div>
          </div>

          {/* Bottom Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-outline-variant/30 text-xs">
            <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 space-y-0.5">
              <p className="text-[10px] font-bold text-blue-900 uppercase">TOP PERFORMING DEPT</p>
              <p className="font-extrabold text-blue-900 text-sm">Fire &amp; Rescue</p>
              <p className="text-blue-700">99.8% resolution within 1hr.</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 space-y-0.5">
              <p className="text-[10px] font-bold text-amber-900 uppercase">BOTTLENECK DEPT</p>
              <p className="font-extrabold text-amber-900 text-sm">Urban Planning</p>
              <p className="text-amber-700">Delay in clearance permits.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnalyticsPage;
