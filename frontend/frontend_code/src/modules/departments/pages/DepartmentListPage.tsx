import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";

interface DepartmentCardItem {
  id: string;
  name: string;
  icon: string;
  status: "Active" | "Inactive";
  description: string;
  officersAssigned: number;
  openComplaints: number;
  avgResolution: string;
}

const DEPARTMENTS_DATA: DepartmentCardItem[] = [
  {
    id: "water-supply",
    name: "BBMP Roads & Infrastructure",
    icon: "build",
    status: "Active",
    description: "Civic maintenance and heavy infrastructure development.",
    officersAssigned: 8,
    openComplaints: 23,
    avgResolution: "4.2 days",
  },
  {
    id: "water-supply",
    name: "BWSSB Water Supply",
    icon: "water_drop",
    status: "Active",
    description: "Potable water distribution and reservoir management.",
    officersAssigned: 12,
    openComplaints: 15,
    avgResolution: "2.8 days",
  },
  {
    id: "bescom-electricity",
    name: "BESCOM Electricity",
    icon: "bolt",
    status: "Active",
    description: "Power grid maintenance and billing services.",
    officersAssigned: 24,
    openComplaints: 42,
    avgResolution: "1.5 days",
  },
  {
    id: "solid-waste",
    name: "BBMP Sanitation",
    icon: "delete",
    status: "Active",
    description: "Waste collection and public cleanliness management.",
    officersAssigned: 18,
    openComplaints: 56,
    avgResolution: "3.1 days",
  },
  {
    id: "bwssb-sewerage",
    name: "BWSSB Sewerage",
    icon: "water",
    status: "Inactive",
    description: "Sewage treatment plants and underground drainage.",
    officersAssigned: 0,
    openComplaints: 0,
    avgResolution: "N/A",
  },
  {
    id: "bmtc-transport",
    name: "BMTC Transport",
    icon: "directions_bus",
    status: "Active",
    description: "Public bus network and station facilities.",
    officersAssigned: 6,
    openComplaints: 8,
    avgResolution: "5.0 days",
  },
];

export function DepartmentListPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"ACTIVE" | "INACTIVE">("ACTIVE");

  const filteredDepartments = DEPARTMENTS_DATA.filter((dept) => {
    const matchesSearch =
      dept.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dept.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = activeTab === "ACTIVE" ? dept.status === "Active" : dept.status === "Inactive";
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* ── Breadcrumbs ────────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant/70" aria-label="Breadcrumb">
        <span>ADMIN</span>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary font-bold">DEPARTMENTS</span>
      </nav>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Departments
          </h1>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold tracking-wider uppercase">
            {DEPARTMENTS_DATA.length} TOTAL
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Active / Inactive Pill Filter */}
          <div className="p-1 rounded-xl bg-slate-100 flex items-center gap-1 border border-outline-variant/40">
            <button
              type="button"
              onClick={() => setActiveTab("ACTIVE")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "ACTIVE"
                  ? "bg-white text-on-surface shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              ACTIVE
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("INACTIVE")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "INACTIVE"
                  ? "bg-white text-on-surface shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              INACTIVE
            </button>
          </div>

          {/* Add Department CTA */}
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => navigate("/departments/new")}
            className="h-10 px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Add Department
          </Button>
        </div>
      </div>

      {/* ── Search Bar ────────────────────────────────────────────────────── */}
      <div className="relative max-w-md">
        <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px]">
          search
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search departments or officers..."
          className="w-full pl-11 pr-4 h-11 text-body-sm bg-surface border border-outline-variant rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
        />
      </div>

      {/* ── 3-Column Responsive Grid ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDepartments.map((dept) => {
          const isActive = dept.status === "Active";
          return (
            <div
              key={dept.name}
              className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow space-y-5"
            >
              <div className="space-y-4">
                {/* Header Row: Icon + Status badge */}
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-200/60 shadow-sm">
                    <span className="material-symbols-outlined text-[24px]">{dept.icon}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-bold ${
                      isActive
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-600 border border-slate-200"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isActive ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {dept.status}
                  </span>
                </div>

                {/* Title & Short Description */}
                <div>
                  <h3 className="text-title-md font-extrabold text-on-surface leading-snug">
                    {dept.name}
                  </h3>
                  <p className="text-body-sm text-on-surface-variant mt-1 leading-relaxed">
                    {dept.description}
                  </p>
                </div>

                {/* Metrics Table / Rows */}
                <div className="space-y-2 pt-2 border-t border-outline-variant/30 text-body-sm">
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span>Officers Assigned</span>
                    <span className="font-bold text-on-surface">{dept.officersAssigned}</span>
                  </div>
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span>Open Complaints</span>
                    <span className="font-bold text-on-surface">{dept.openComplaints}</span>
                  </div>
                  <div className="flex items-center justify-between text-on-surface-variant">
                    <span>Avg. Resolution</span>
                    <span className="font-bold text-on-surface">{dept.avgResolution}</span>
                  </div>
                </div>
              </div>

              {/* Footer Link CTA */}
              <button
                type="button"
                onClick={() => navigate(`/departments/${dept.id}`)}
                className="text-primary font-bold text-xs hover:underline flex items-center gap-1 pt-2 self-start uppercase tracking-wider"
              >
                VIEW DETAILS
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* ── Load More Button ──────────────────────────────────────────────── */}
      <div className="flex justify-center pt-4">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => {
            /* TODO: Connect pagination or list departments API */
          }}
          className="h-11 px-8 rounded-xl border-outline-variant/60 font-bold text-on-surface hover:bg-surface-container-low"
        >
          Load More Departments
        </Button>
      </div>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="pt-8 border-t border-outline-variant/30 text-center text-xs text-on-surface-variant/70 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p>© 2024 CivicSaathi Government Governance Portal. All rights reserved.</p>
        <div className="flex items-center gap-4 font-semibold text-on-surface-variant">
          <a href="#status" className="hover:underline">System Status</a>
          <a href="#docs" className="hover:underline">Documentation</a>
          <a href="#support" className="hover:underline">Support</a>
        </div>
      </footer>
    </div>
  );
}

export default DepartmentListPage;
