import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { toast } from "sonner";
import { useProjectDetail } from "../hooks/useProjects";
import { UserRole } from "@/types/enums";
import { ProjectUiStatus } from "../types";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";

/* ─────────────────────────────────────────────────────────────────────────────
 * Rich Mock Project Detail Fallback Data
 * ───────────────────────────────────────────────────────────────────────────── */
const DETAILED_MOCK_PROJECTS: Record<number, any> = {
  601: {
    projectId: 601,
    projectName: "Zone West Smart LED Grid Modernization Project",
    departmentName: "Public Works & Roads",
    teamName: "Electra Corp Ltd. Field Unit A",
    contractorAvatar: "EC",
    contractorColor: "bg-blue-600",
    budgetAmount: 4500000,
    budgetSpent: 3060000,
    progressPercentage: 68,
    completedMilestones: 6,
    totalMilestones: 8,
    status: ProjectUiStatus.IN_PROGRESS,
    priority: "HIGH",
    currentPhase: "Execution & SCADA Integration",
    startDate: "2026-05-10",
    targetCompletionDate: "2026-11-30",
    daysRemaining: 62,
    ward: "Ward 174 — HSR Layout",
    projectManager: "Er. Priya Menon",
    managerEmail: "priya.menon@bbmp.gov.in",
    managerPhone: "+91 98765 43210",
    supervisingEng: "Eng. Rajesh Sharma",
    tenderId: "501",
    tenderTitle: "Zone West Smart Grid LED Retrofit Tender",
    scopeSummary: "Deployment of 4,200 IoT smart LED streetlights, automated transformer sensors, and central control room SCADA dashboard.",
    gpsCoords: "12.9172° N, 77.6228° E",
    inspectionScore: "98.4%",
    openIssues: 1,
  },
  602: {
    projectId: 602,
    projectName: "Central Ward Waste Fleet Overhaul & GPS Automation",
    departmentName: "Solid Waste Management",
    teamName: "Sanitation Squad Alpha",
    contractorAvatar: "SS",
    contractorColor: "bg-amber-500",
    budgetAmount: 3100000,
    budgetSpent: 465000,
    progressPercentage: 15,
    completedMilestones: 1,
    totalMilestones: 6,
    status: ProjectUiStatus.PLANNED,
    priority: "MEDIUM",
    currentPhase: "Fleet Onboarding & Vendor Procurement",
    startDate: "2026-07-01",
    targetCompletionDate: "2026-11-15",
    daysRemaining: 108,
    ward: "Ward 160 — Koramangala",
    projectManager: "Er. Amit Patil",
    managerEmail: "amit.patil@swm.gov.in",
    managerPhone: "+91 98765 43211",
    supervisingEng: "Eng. Sunita Rao",
    tenderId: "503",
    tenderTitle: "Solid Waste Collection Fleet Maintenance",
    scopeSummary: "Equipping 85 municipal compactor trucks with Telematics GPS transponders and automated route optimization sensors.",
    gpsCoords: "12.9352° N, 77.6245° E",
    inspectionScore: "95.0%",
    openIssues: 0,
  },
};

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const numericId = Number(id);
  const { data: apiProject, isLoading } = useProjectDetail(numericId);
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<"overview" | "financials" | "location" | "photos" | "audit">("overview");

  /* Interactive Milestone Checkbox State */
  const [milestones, setMilestones] = useState([
    { id: 1, title: "Phase 1: Site Survey & Transformer Diagnostics", done: true, date: "May 15" },
    { id: 2, title: "Phase 2: Material Delivery & Heavy Fixture Onboarding", done: true, date: "Jun 01" },
    { id: 3, title: "Phase 3: Pole Retrofitting & IoT Transponder Installation", done: true, date: "Jul 10" },
    { id: 4, title: "Phase 4: Control Room SCADA Integration & Real-time Feeds", done: false, date: "In Progress" },
    { id: 5, title: "Phase 5: High-Voltage Surge Load Testing & Verification", done: false, date: "Pending" },
    { id: 6, title: "Phase 6: Final Municipal Quality Signoff & Citizen Handover", done: false, date: "Pending" },
  ]);

  /* Merge API data with rich details */
  const project = useMemo(() => {
    if (!apiProject) {
      const fallback = DETAILED_MOCK_PROJECTS[numericId] || DETAILED_MOCK_PROJECTS[601];
      return fallback ? { ...fallback, projectId: numericId } : null;
    }
    const fallback = DETAILED_MOCK_PROJECTS[numericId] || DETAILED_MOCK_PROJECTS[601] || {};
    const ap = apiProject as any;
    return {
      ...fallback,
      projectId: ap.projectId || numericId,
      projectName: ap.projectName || fallback.projectName || `Project #${numericId}`,
      progressPercentage: ap.progressPercentage ?? fallback.progressPercentage ?? 0,
      status: (ap.status as ProjectUiStatus) || fallback.status || "IN_PROGRESS",
      departmentName: ap.departmentName || fallback.departmentName || "Municipal Works",
      teamName: ap.teamName || fallback.teamName || "Execution Team",
      budgetAmount: ap.budgetAmount || fallback.budgetAmount || 0,
      budgetSpent: ap.budgetSpent || fallback.budgetSpent || 0,
      startDate: ap.startDate || fallback.startDate || "Recent",
      targetCompletionDate: ap.targetCompletion || ap.targetCompletionDate || fallback.targetCompletionDate || "Scheduled",
      ward: ap.ward || fallback.ward || "Assigned Ward",
      projectManager: ap.projectManager || fallback.projectManager || "Assigned Engineer",
      associatedTenderId: ap.associatedTenderId || fallback.associatedTenderId || "N/A",
    };
  }, [apiProject, numericId]);

  const toggleMilestone = (id: number) => {
    setMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, done: !m.done } : m))
    );
    toast.success("Milestone Status Updated");
  };

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-7xl mx-auto p-6 animate-pulse">
        <div className="h-12 bg-surface-container-low rounded-2xl w-1/3" />
        <div className="h-40 bg-surface-container-low rounded-3xl" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-28 bg-surface-container-low rounded-2xl" />
          <div className="h-28 bg-surface-container-low rounded-2xl" />
          <div className="h-28 bg-surface-container-low rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-16 text-center max-w-2xl mx-auto my-12 space-y-4">
        <span className="material-symbols-outlined text-[56px] text-on-surface-variant/40">domain_disabled</span>
        <h2 className="text-xl font-black text-on-surface">Infrastructure Project Not Found</h2>
        <p className="text-xs text-on-surface-variant">
          The requested project record <strong className="font-mono">#PRJ-{numericId}</strong> does not exist.
        </p>
        <Link to="/projects">
          <Button variant="primary" size="md" className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl px-5">
            &larr; Back to Infrastructure Portfolio
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 font-sans text-on-surface max-w-7xl mx-auto w-full">
      {/* ── 1. Navigation Breadcrumb ───────────────────────────────────────── */}
      <nav className="flex items-center gap-2 text-xs font-bold text-on-surface-variant">
        <Link to="/projects" className="hover:text-primary transition-colors flex items-center gap-1">
          <span className="material-symbols-outlined text-[16px]">domain</span>
          Infrastructure Portfolio
        </Link>
        <span>&rsaquo;</span>
        <span className="font-mono text-blue-600 dark:text-blue-400">#PRJ-{project.projectId}</span>
      </nav>

      {/* ── 2. Hero Header Section ───────────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-outline-variant/30 pb-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-mono font-extrabold text-xs border border-blue-300 dark:border-blue-800">
                #PRJ-{project.projectId}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                project.status === ProjectUiStatus.IN_PROGRESS ? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300" :
                project.status === ProjectUiStatus.COMPLETED   ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300" :
                "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300"
              }`}>
                {project.status}
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 font-black text-[10px] uppercase">
                {project.priority || "HIGH"} PRIORITY
              </span>
              <span className="text-xs font-bold text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">domain</span>
                {project.departmentName}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight leading-tight">
              {project.projectName}
            </h1>

            <p className="text-xs font-medium text-on-surface-variant flex flex-wrap items-center gap-4">
              <span>Origin Tender: <strong className="font-mono text-blue-600">#{project.tenderId}</strong> ({project.tenderTitle})</span>
              <span>Ward: <strong className="text-on-surface">{project.ward}</strong></span>
              <span>Project Manager: <strong className="text-on-surface">{project.projectManager}</strong></span>
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toast.success("Generating Official Project Progress Report PDF...")}
              className="px-4 py-2 rounded-xl border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container-low flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
              Progress Report PDF
            </button>
            <button
              type="button"
              onClick={() => toast.info("Project dossier link copied to clipboard")}
              className="px-3.5 py-2 rounded-xl border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]">share</span>
            </button>
          </div>
        </div>

        {/* ── 3. Multi-Stage Execution Timeline ───────────────────────────── */}
        <div className="space-y-2 pt-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
            PROJECT EXECUTION STAGES
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs font-extrabold">
            {[
              { stage: "Tender Awarded", active: false, done: true },
              { stage: "Site Preparation", active: false, done: true },
              { stage: "Execution", active: project.status === ProjectUiStatus.IN_PROGRESS, done: true },
              { stage: "Field Inspection", active: false, done: false },
              { stage: "Testing & QA", active: false, done: false },
              { stage: "Final Handover", active: project.status === ProjectUiStatus.COMPLETED, done: false },
            ].map((step, idx) => (
              <div
                key={step.stage}
                className={`p-2.5 rounded-xl text-center border transition-all ${
                  step.active
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs scale-105"
                    : step.done
                    ? "bg-blue-50/80 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-300 dark:border-blue-800"
                    : "bg-surface-container-low text-on-surface-variant/60 border-outline-variant/40"
                }`}
              >
                <p className="text-[9px] opacity-75 font-mono">Stage 0{idx + 1}</p>
                <p className="text-[10px] font-black truncate">{step.stage}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 4. Key Performance Indicators (KPIs) Cards ───────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Progress Percentage */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1.5">
          <div className="flex justify-between items-center text-[10px] font-extrabold text-on-surface-variant uppercase">
            <span>EXECUTION PROGRESS</span>
            <span className="font-mono text-blue-600">{project.progressPercentage}%</span>
          </div>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400 font-mono">
            {project.progressPercentage}%
          </p>
          <div className="w-full h-1.5 rounded-full bg-outline-variant/40 overflow-hidden">
            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${project.progressPercentage}%` }} />
          </div>
        </div>

        {/* Budget Outlay */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">APPROVED BUDGET</span>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono truncate">
            ₹{(project.budgetAmount || 0).toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-bold text-on-surface-variant">
            ₹{(project.budgetSpent / 100000).toFixed(1)}L Spent ({Math.round((project.budgetSpent / project.budgetAmount) * 100)}%)
          </span>
        </div>

        {/* Milestones */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">MILESTONES</span>
          <p className="text-xl font-black text-on-surface">
            {project.completedMilestones}/{project.totalMilestones} Completed
          </p>
          <span className="text-[10px] font-bold text-blue-600 font-mono">
            {Math.round((project.completedMilestones / project.totalMilestones) * 100)}% Milestone Velocity
          </span>
        </div>

        {/* Target Deadline */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">TARGET COMPLETION</span>
          <p className="text-lg font-black text-on-surface">
            {project.targetCompletionDate ? new Date(project.targetCompletionDate).toLocaleDateString("en-IN") : "N/A"}
          </p>
          <span className="text-[10px] font-bold text-blue-600 font-mono">{project.daysRemaining} Days Remaining</span>
        </div>

        {/* Quality Inspection Score */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">INSPECTION SCORE</span>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">{project.inspectionScore}</p>
          <span className="text-[10px] font-bold text-emerald-600">QA Pass Rating</span>
        </div>
      </div>

      {/* ── 5. Main 2-Column Desktop Grid Layout (70% / 30%) ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ════════════════════ LEFT WORKSPACE (col-span-7) ════════════════════ */}
        <div className="lg:col-span-7 space-y-6">
          {/* Navigation Tabs Bar */}
          <div className="flex items-center gap-2 border-b border-outline-variant/40 pb-2 overflow-x-auto no-scrollbar text-xs font-extrabold">
            {[
              { key: "overview", label: "Overview & Milestones", icon: "check_circle" },
              { key: "financials", label: "Financial Outlay", icon: "payments" },
              { key: "location", label: "GIS Map & Location", icon: "location_on" },
              { key: "photos", label: "Evidence Gallery", icon: "photo_library" },
              { key: "audit", label: "Activity Audit Log", icon: "history" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-4 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  activeTab === tab.key
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-surface text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: OVERVIEW & MILESTONES */}
          {activeTab === "overview" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 animate-fade-in">
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                  <span className="material-symbols-outlined text-blue-600 text-[20px]">assignment</span>
                  Project Scope &amp; Directives Summary
                </h3>
                <p className="text-body-sm text-on-surface leading-relaxed font-medium">
                  {project.scopeSummary}
                </p>
              </div>

              {/* Interactive Milestones Checklist */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-outline-variant/30 pb-2">
                  <h4 className="text-xs font-extrabold text-on-surface uppercase tracking-wider">
                    ENGINEERING MILESTONES CHECKLIST
                  </h4>
                  <span className="text-[10px] font-mono font-bold text-blue-600">
                    Click to toggle milestone completion
                  </span>
                </div>

                <div className="space-y-2">
                  {milestones.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => toggleMilestone(m.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        m.done
                          ? "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                          : "bg-surface-container-low border-outline-variant/40 text-on-surface hover:border-blue-400"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`material-symbols-outlined text-[20px] ${m.done ? "text-emerald-600" : "text-on-surface-variant"}`}>
                          {m.done ? "check_box" : "check_box_outline_blank"}
                        </span>
                        <span className={`text-xs font-bold ${m.done ? "line-through opacity-80" : ""}`}>
                          {m.title}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-extrabold shrink-0">
                        {m.date}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FINANCIALS & BUDGET */}
          {activeTab === "financials" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 animate-fade-in">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">account_balance_wallet</span>
                Capital Outlay &amp; Budget Utilization
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase">APPROVED OUTLAY</span>
                  <p className="text-lg font-black text-on-surface font-mono">
                    ₹{(project.budgetAmount || 0).toLocaleString("en-IN")}
                  </p>
                  <span className="text-[10px] text-on-surface-variant font-medium">Municipal Budget</span>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-1">
                  <span className="text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300 uppercase">AMOUNT SPENT</span>
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    ₹{(project.budgetSpent || 0).toLocaleString("en-IN")}
                  </p>
                  <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">68% Released</span>
                </div>

                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase">REMAINING BALANCE</span>
                  <p className="text-lg font-black text-blue-600 dark:text-blue-400 font-mono">
                    ₹{((project.budgetAmount || 0) - (project.budgetSpent || 0)).toLocaleString("en-IN")}
                  </p>
                  <span className="text-[10px] text-on-surface-variant font-medium">Unspent Allocation</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: GIS MAP & LOCATION */}
          {activeTab === "location" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4 animate-fade-in">
              <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
                <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-red-500 text-[20px]">location_on</span>
                  GIS Location &amp; Site Intelligence
                </h3>
                <button
                  type="button"
                  onClick={() => window.open(`https://maps.google.com/?q=${project.gpsCoords}`, "_blank")}
                  className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                >
                  Open Google Maps
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </button>
              </div>

              <div className="relative h-64 rounded-2xl overflow-hidden bg-slate-900 border border-outline-variant/60 group">
                <img
                  src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=70"
                  alt="GIS Location Preview"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-bold text-on-surface shadow-md flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                  <span>GPS: {project.gpsCoords} ({project.ward})</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PHOTO GALLERY */}
          {activeTab === "photos" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4 animate-fade-in">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">photo_library</span>
                On-Site Evidence Gallery
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <div className="group relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-outline-variant/50">
                  <img
                    src="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=70"
                    alt="Pre-installation photo"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white text-xs font-bold">
                    <p>Pre-retrofitting survey photo</p>
                    <p className="text-[10px] text-slate-300 font-mono">Geotag: {project.gpsCoords}</p>
                  </div>
                </div>

                <div className="group relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-outline-variant/50">
                  <img
                    src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&auto=format&fit=crop&q=70"
                    alt="Execution photo"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white text-xs font-bold">
                    <p>SCADA Sensor Installation</p>
                    <p className="text-[10px] text-slate-300 font-mono">Geotag: {project.gpsCoords}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT LOG */}
          {activeTab === "audit" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 animate-fade-in">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">history</span>
                Project Command Activity Audit Log
              </h3>

              <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-outline-variant/40">
                {[
                  { title: "Tender Awarded & Project Initiated", by: "City Council", time: "May 10, 2026", icon: "verified", color: "bg-emerald-600" },
                  { title: "Site Survey & Transformer Diagnostics Completed", by: "Er. Priya Menon", time: "May 15, 2026", icon: "task_alt", color: "bg-blue-600" },
                  { title: "Material Delivery & Heavy Fixtures Onboarded", by: "Electra Corp Ltd", time: "Jun 01, 2026", icon: "local_shipping", color: "bg-purple-600" },
                  { title: "Control Room SCADA Integration In-Progress", by: "Field Unit A", time: "Jul 10, 2026", icon: "sync", color: "bg-amber-500" },
                ].map((item) => (
                  <div key={item.title} className="relative pl-6 space-y-0.5">
                    <span className={`absolute -left-3 top-0.5 w-6 h-6 rounded-full ${item.color} text-white flex items-center justify-center text-[12px]`}>
                      <span className="material-symbols-outlined text-[14px]">{item.icon}</span>
                    </span>
                    <p className="text-xs font-black text-on-surface">{item.title}</p>
                    <p className="text-[11px] font-semibold text-on-surface-variant">{item.time} &bull; Officer: {item.by}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ════════════════════ RIGHT OPERATIONS SIDEBAR (col-span-5) ════════════════════ */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
          {/* Operations Command Controls */}
          <div className="bg-surface rounded-3xl border-2 border-blue-500/40 p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-black text-on-surface pb-3 border-b border-outline-variant/30 flex items-center justify-between">
              <span>Project Operations Controls</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            </h3>

            <div className="space-y-2">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={() => toast.success("Execution Progress Updated")}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 shadow-md flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">update</span>
                Update Execution Progress
              </Button>

              {user?.role === UserRole.EXECUTION_PROVIDER ? (
                <button
                  type="button"
                  onClick={() => toast.info("Opening Blocker / Timeline Extension Form...")}
                  className="w-full py-2.5 rounded-xl border border-outline-variant/60 text-xs font-extrabold text-on-surface hover:bg-surface-container-low transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">warning</span>
                  Report Blocker / Delay
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => toast.info("Site Inspection Scheduled")}
                  className="w-full py-2.5 rounded-xl border border-outline-variant/60 text-xs font-extrabold text-on-surface hover:bg-surface-container-low transition-colors flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">event</span>
                  Schedule Field Inspection
                </button>
              )}
            </div>
          </div>

          {/* Project Team Roster */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/30 pb-3">
              PROJECT EXECUTION TEAM
            </h3>

            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-black text-xs flex items-center justify-center shadow-xs shrink-0">
                  PM
                </div>
                <div>
                  <p className="font-extrabold text-xs text-on-surface">{project.projectManager}</p>
                  <p className="text-[10px] text-on-surface-variant font-semibold">Nodal Project Manager</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white font-black text-xs flex items-center justify-center shadow-xs shrink-0">
                  SE
                </div>
                <div>
                  <p className="font-extrabold text-xs text-on-surface">{project.supervisingEng}</p>
                  <p className="text-[10px] text-on-surface-variant font-semibold">Supervising Engineer</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl ${project.contractorColor || "bg-emerald-600"} text-white font-black text-xs flex items-center justify-center shadow-xs shrink-0`}>
                  {project.contractorAvatar || "EC"}
                </div>
                <div>
                  <p className="font-extrabold text-xs text-on-surface">{project.teamName}</p>
                  <p className="text-[10px] text-on-surface-variant font-semibold">Contractor Execution Provider</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
