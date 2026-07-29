import React, { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { mockDepartments } from "../data";
import { AddOfficerPanel } from "../components/AddOfficerPanel";
import { OfficerRosterTable } from "../components/OfficerRosterTable";

export function DepartmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "ROSTER" | "PERFORMANCE">("OVERVIEW");

  const deptData = mockDepartments.find((entry) => entry.id === id) ?? mockDepartments[0];
  const deptName = deptData?.name ?? "BBMP Roads & Infrastructure";

  return (
    <div className="space-y-6 pb-12">
      {/* ── Breadcrumbs ────────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant/70" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate("/departments")} className="hover:text-primary transition-colors">
          Departments
        </button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary font-bold">{deptName}</span>
      </nav>

      {/* ── Header Card ──────────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center border border-blue-200 shrink-0">
            <span className="material-symbols-outlined text-[32px]">build</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
                {deptName}
              </h1>
              <span className="px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase">
                ACTIVE
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-body-sm text-on-surface-variant font-medium">
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">mail</span>
                <span>roads.infra@bbmp.gov.in</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px]">call</span>
                <span>+91 80 2266 0000</span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/departments/new`)}
          className="h-11 px-5 rounded-xl border border-outline-variant/70 bg-surface-container-low hover:bg-surface-container font-bold text-body-sm text-on-surface shadow-sm flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">edit</span>
          Edit Department
        </button>
      </div>

      {/* ── Navigation Tabs ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-6 border-b border-outline-variant/40 text-body-sm font-bold">
        {(["OVERVIEW", "ROSTER", "PERFORMANCE"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`pb-3 transition-colors uppercase tracking-wider ${
              activeTab === tab
                ? "border-b-2 border-primary text-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {tab === "ROSTER" ? "OFFICER ROSTER" : tab}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW TAB CONTENT ─────────────────────────────────────────── */}
      {activeTab === "OVERVIEW" && (
        <div className="space-y-6">
          {/* Top 3 Metric Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Open Complaints */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
                OPEN COMPLAINTS
              </p>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-blue-600">23</span>
                <span className="text-xs font-bold text-emerald-600 flex items-center">
                  ↓ 12%
                </span>
              </div>
            </div>

            {/* Avg. Resolution */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
                AVG. RESOLUTION
              </p>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-on-surface">4.2</span>
                <span className="text-body-sm font-bold text-on-surface-variant">days</span>
                <span className="text-xs font-bold text-red-600 flex items-center ml-auto">
                  ↑ 0.5
                </span>
              </div>
            </div>

            {/* Overdue Count */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
                OVERDUE COUNT
              </p>
              <div className="flex items-center justify-between">
                <span className="text-3xl font-extrabold text-red-600">2</span>
                <span className="px-3 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-extrabold">
                  Critical
                </span>
              </div>
            </div>
          </div>

          {/* About Department + Jurisdiction Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
            {/* About Department Card */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-5">
              <h3 className="text-title-md font-extrabold text-on-surface">About Department</h3>
              <p className="text-body-md text-on-surface-variant leading-relaxed">
                The BBMP Roads & Infrastructure department is responsible for the systematic maintenance, expansion, and rehabilitation of the city's vast transportation network. This includes asphalt management, pothole remediation, streetlight installation, and large-scale corridor improvements. Our primary objective is to ensure commuter safety and urban connectivity through data-driven planning and rapid response to citizen grievances.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-outline-variant/30 text-body-sm">
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">HEAD OFFICE</p>
                  <p className="font-bold text-on-surface mt-0.5">
                    BBMP Annex Building 3, Hudson Circle, Bengaluru - 560001
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">WORKING HOURS</p>
                  <p className="font-bold text-on-surface mt-0.5">
                    Mon - Sat | 09:00 AM - 06:00 PM
                  </p>
                </div>
              </div>
            </div>

            {/* Jurisdiction Card */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden flex flex-col justify-between">
              <div className="relative h-44 bg-slate-100 overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=600&auto=format&fit=crop&q=70"
                  alt="Jurisdiction map"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 space-y-3">
                <h3 className="text-title-sm font-extrabold text-on-surface">Jurisdiction</h3>
                <p className="text-body-sm text-on-surface-variant leading-relaxed">
                  Central Business District (Zones A-F) and Arterial Ring Roads.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    /* TODO: Connect GIS Map */
                  }}
                  className="text-primary font-bold text-xs hover:underline flex items-center gap-1 self-start"
                >
                  View Full Map
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </button>
                {/* TODO: Connect GIS Map */}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── OFFICER ROSTER TAB CONTENT ───────────────────────────────────── */}
      {activeTab === "ROSTER" && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <h3 className="text-title-md font-extrabold text-on-surface">Department Officers</h3>
            <p className="text-body-sm text-on-surface-variant">
              Current roster and workload distribution for this department.
            </p>
            <OfficerRosterTable officers={deptData.officers} />
          </div>
          <AddOfficerPanel departmentName={deptName} />
        </div>
      )}

      {/* ── PERFORMANCE TAB CONTENT ──────────────────────────────────────── */}
      {activeTab === "PERFORMANCE" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* SLA Policies */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <h3 className="text-title-md font-extrabold text-on-surface">SLA Policies</h3>
            <div className="space-y-3">
              {deptData.slaPolicies.map((policy) => (
                <div key={policy.id} className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-on-surface text-body-md">{policy.category}</h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                      {policy.targetHours}h Target
                    </span>
                  </div>
                  <p className="text-body-sm text-on-surface-variant">{policy.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Escalation Monitor */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <h3 className="text-title-md font-extrabold text-on-surface">Escalation Monitor</h3>
            <div className="space-y-3">
              {deptData.escalations.map((item) => (
                <div key={item.id} className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-on-surface text-body-md">{item.title}</h4>
                    <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                      {item.severity}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant font-medium">Status: {item.status}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DepartmentDetailPage;
