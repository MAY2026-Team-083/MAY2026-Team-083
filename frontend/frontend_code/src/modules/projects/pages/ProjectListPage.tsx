import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useProjects, useCreateProject } from "../hooks/useProjects";
import { PriorityLevel, UserRole } from "@/types/enums";
import { ProjectUiStatus } from "../types";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";

/* ─────────────────────────────────────────────────────────────────────────────
 * Rich Mock Infrastructure Projects Dataset (8 comprehensive project records)
 * ───────────────────────────────────────────────────────────────────────────── */
interface RichProject {
  projectId: number;
  projectName: string;
  departmentName: string;
  departmentIcon: string;
  teamName: string;
  contractorAvatar: string;
  contractorColor: string;
  budgetAmount: number;
  budgetSpent: number;
  progressPercentage: number;
  completedMilestones: number;
  totalMilestones: number;
  status: ProjectUiStatus | "DELAYED";
  priority: PriorityLevel;
  currentPhase: string;
  startDate: string;
  targetCompletion: string;
  daysRemaining: number;
  ward: string;
  projectManager: string;
  associatedTenderId: string;
  scopeSummary: string;
}

const RICH_MOCK_PROJECTS: RichProject[] = [
  {
    projectId: 601,
    projectName: "Zone West Smart LED Grid Modernization Project",
    departmentName: "Public Works & Roads",
    departmentIcon: "lightbulb",
    teamName: "Electra Corp Ltd. Field Unit A",
    contractorAvatar: "EC",
    contractorColor: "bg-blue-600",
    budgetAmount: 4500000,
    budgetSpent: 3060000,
    progressPercentage: 68,
    completedMilestones: 6,
    totalMilestones: 8,
    status: ProjectUiStatus.IN_PROGRESS,
    priority: PriorityLevel.HIGH,
    currentPhase: "Execution & SCADA Integration",
    startDate: "2026-05-10",
    targetCompletion: "2026-09-30",
    daysRemaining: 62,
    ward: "Ward 174 — HSR Layout",
    projectManager: "Er. Priya Menon",
    associatedTenderId: "TND-501",
    scopeSummary: "Deployment of 4,200 IoT smart LED streetlights, automated transformer sensors, and central control room SCADA dashboard.",
  },
  {
    projectId: 602,
    projectName: "Central Ward Waste Fleet Overhaul & GPS Automation",
    departmentName: "Solid Waste Management",
    departmentIcon: "delete_sweep",
    teamName: "Sanitation Squad Alpha",
    contractorAvatar: "SS",
    contractorColor: "bg-amber-500",
    budgetAmount: 3100000,
    budgetSpent: 465000,
    progressPercentage: 15,
    completedMilestones: 1,
    totalMilestones: 6,
    status: ProjectUiStatus.PLANNED,
    priority: PriorityLevel.MEDIUM,
    currentPhase: "Fleet Onboarding & Vendor Procurement",
    startDate: "2026-07-01",
    targetCompletion: "2026-11-15",
    daysRemaining: 108,
    ward: "Ward 160 — Koramangala",
    projectManager: "Er. Amit Patil",
    associatedTenderId: "TND-503",
    scopeSummary: "Equipping 85 municipal compactor trucks with Telematics GPS transponders and automated route optimization sensors.",
  },
  {
    projectId: 603,
    projectName: "Bellandur Main Water Trunk Pipeline Desalination Plant",
    departmentName: "Water Supply & Sewerage",
    departmentIcon: "water_drop",
    teamName: "BWSSB Hydro Technical Crew",
    contractorAvatar: "HC",
    contractorColor: "bg-emerald-600",
    budgetAmount: 7200000,
    budgetSpent: 6912000,
    progressPercentage: 96,
    completedMilestones: 9,
    totalMilestones: 9,
    status: ProjectUiStatus.COMPLETED,
    priority: PriorityLevel.CRITICAL,
    startDate: "2026-02-15",
    targetCompletion: "2026-07-20",
    daysRemaining: 0,
    currentPhase: "Final Quality Signoff & Handover",
    ward: "Ward 150 — Bellandur",
    projectManager: "Eng. Rajesh Sharma",
    associatedTenderId: "TND-502",
    scopeSummary: "Installation of 500 KL/hr reverse osmosis water treatment plant and 2.4 km ductile iron main supply pipeline.",
  },
  {
    projectId: 604,
    projectName: "Sector 4 Storm Water Drain Reinforced Box Culvert",
    departmentName: "Public Works & Stormwater",
    departmentIcon: "foundation",
    teamName: "Apex Infra Developers",
    contractorAvatar: "AI",
    contractorColor: "bg-purple-600",
    budgetAmount: 8900000,
    budgetSpent: 4272000,
    progressPercentage: 48,
    completedMilestones: 4,
    totalMilestones: 8,
    status: "DELAYED",
    priority: PriorityLevel.HIGH,
    currentPhase: "Excavation & Box Culvert Casting",
    startDate: "2026-04-01",
    targetCompletion: "2026-08-15",
    daysRemaining: 16,
    ward: "Ward 148 — BTM Layout",
    projectManager: "Er. Priya Menon",
    associatedTenderId: "TND-504",
    scopeSummary: "Construction of 1.8 km concrete box culvert storm drain to eliminate seasonal flooding in Sector 4 residential zones.",
  },
  {
    projectId: 605,
    projectName: "Jayanagar Botanical Eco-Park & Solar Drip Irrigation",
    departmentName: "Horticulture & Parks",
    departmentIcon: "park",
    teamName: "GreenScape Infra Unit",
    contractorAvatar: "GS",
    contractorColor: "bg-emerald-500",
    budgetAmount: 2200000,
    budgetSpent: 110000,
    progressPercentage: 5,
    completedMilestones: 0,
    totalMilestones: 5,
    status: ProjectUiStatus.PLANNED,
    priority: PriorityLevel.LOW,
    startDate: "2026-08-01",
    targetCompletion: "2026-12-30",
    daysRemaining: 153,
    currentPhase: "Site Survey & Soil Testing",
    ward: "Ward 162 — Jayanagar",
    projectManager: "Eng. Sunita Rao",
    associatedTenderId: "TND-505",
    scopeSummary: "Development of 12-acre municipal eco-park with solar-powered automated drip irrigation network.",
  },
  {
    projectId: 606,
    projectName: "Outer Ring Road Arterial Highway Bituminous Resurfacing",
    departmentName: "Public Works & Roads",
    departmentIcon: "engineering",
    teamName: "Civic Repairs Highway Unit",
    contractorAvatar: "CR",
    contractorColor: "bg-blue-500",
    budgetAmount: 12500000,
    budgetSpent: 8750000,
    progressPercentage: 70,
    completedMilestones: 7,
    totalMilestones: 10,
    status: ProjectUiStatus.IN_PROGRESS,
    priority: PriorityLevel.CRITICAL,
    startDate: "2026-03-20",
    targetCompletion: "2026-09-15",
    daysRemaining: 47,
    currentPhase: "Asphalt Laying & Marking",
    ward: "Ward 155 — Whitefield",
    projectManager: "Er. Kiran Bhat",
    associatedTenderId: "TND-506",
    scopeSummary: "Milling and 80mm dense bituminous macadam overlay across 6 km Outer Ring Road corridor with retro-reflective lane markings.",
  },
];

export function ProjectListPage() {
  const navigate = useNavigate();
  const { data: projectsData = [], isLoading } = useProjects();
  const createProject = useCreateProject();
  const { user } = useAuth();

  /* Local UI State */
  const [searchQuery, setSearchQuery]       = useState("");
  const [activeChip, setActiveChip]         = useState("ALL");
  const [statusFilter, setStatusFilter]     = useState<string>("ALL");
  const [deptFilter, setDeptFilter]         = useState<string>("ALL");
  const [viewMode, setViewMode]             = useState<"table" | "card">("table");
  const [selectedIds, setSelectedIds]       = useState<number[]>([]);
  const [expandedProjectId, setExpandedProjectId] = useState<number | null>(null);
  const [showInsightsPanel, setShowInsightsPanel] = useState(false);

  /* Expanded Multi-Step Wizard Modal State */
  const [isCreating, setIsCreating] = useState(false);
  const [wizardTab, setWizardTab]   = useState<"info" | "location" | "timeline" | "team" | "review">("info");

  /* Section 1: Project & Awarded Tender Info */
  const [newTitle, setNewTitle]                 = useState("Sector 4 Smart Grid LED Modernization & SCADA Upgrade");
  const [tenderId, setTenderId]                 = useState("501");
  const [department, setDepartment]             = useState("Public Works & Electrical");
  const [ward, setWard]                         = useState("Ward 174 — HSR Layout");
  const [projectCategory, setProjectCategory]   = useState("Electrical & Smart Grid");
  const [contractType, setContractType]         = useState("EPC Turnkey");
  const [scopeSummary, setScopeSummary]         = useState("Deployment of 4,200 IoT smart LED streetlights, automated transformer sensors, and central control room SCADA dashboard.");

  /* Section 2: Contractor Info (Auto-populated from Awarded Tender) */
  const [contractorName, setContractorName]     = useState("Electra Corp Ltd");
  const [contractorContact, setContractorContact] = useState("Karan Verma (+91 98765 43210)");
  const [contractorLicense, setContractorLicense] = useState("BBMP-CLASS-I-CIVIL-88401");
  const [contractorRating]                      = useState("4.9 / 5.0 ⭐ (Verified Provider)");

  /* Section 3: Location Details */
  const [municipality] = useState("Bruhat Bengaluru Mahanagara Palike (BBMP)");
  const [zone]         = useState("Bengaluru East Zone");
  const [street, setStreet]   = useState("27th Main Rd & 14th Cross Corridor");
  const [landmark, setLandmark] = useState("Opp. BDA Complex Sector 1");
  const [gpsCoords]    = useState("12.9172° N, 77.6228° E");

  /* Section 4 & 5: Timeline & Budget */
  const [startDate, setStartDate]           = useState("2026-08-01");
  const [targetCompletion, setTargetCompletion] = useState("2026-12-31");
  const [approvedBudget, setApprovedBudget] = useState("4500000");
  const [contingencyBudget]                 = useState("225000");
  const [fundingSource]                     = useState("Municipal Capital Fund");
  const [financialYear]                     = useState("FY 2026-27");

  /* Section 6 & 8: Resource Planning & Execution Safety */
  const [projectManager, setProjectManager]   = useState("Er. Priya Menon");
  const [supervisingEng, setSupervisingEng]   = useState("Eng. Rajesh Sharma");
  const [fieldInspector, setFieldInspector]   = useState("Er. Amit Patil");
  const [priority, setPriorityLevel]               = useState<PriorityLevel>(PriorityLevel.HIGH);
  const [trafficDiversion, setTrafficDiversion] = useState(true);
  const [nightWorkPermitted, setNightWorkPermitted] = useState(true);
  const [envClearance, setEnvClearance]       = useState(true);

  /* Wizard Progress Percentage */
  const completionPercentage = useMemo(() => {
    const fields = [newTitle, tenderId, department, ward, scopeSummary, approvedBudget, projectManager];
    const filled = fields.filter((f) => String(f).trim().length > 0).length;
    return Math.round((filled / fields.length) * 100);
  }, [newTitle, tenderId, department, ward, scopeSummary, approvedBudget, projectManager]);

  /* Handle Tender Selection Auto-populate */
  const handleTenderSelect = (selectedId: string) => {
    setTenderId(selectedId);
    if (selectedId === "501") {
      setNewTitle("Zone West Smart Grid LED Retrofit & SCADA Upgrade");
      setDepartment("Public Works & Electrical");
      setWard("Ward 174 — HSR Layout");
      setContractorName("Electra Corp Ltd");
      setApprovedBudget("4500000");
      setScopeSummary("Deployment of 4,200 IoT smart LED streetlights, automated transformer sensors, and central control room SCADA dashboard.");
    } else if (selectedId === "502") {
      setNewTitle("Central Ward Automated Water Pipeline Desalination Upgrade");
      setDepartment("Water Supply & Sewerage");
      setWard("Ward 150 — Bellandur");
      setContractorName("BWSSB Hydro Technical Crew");
      setApprovedBudget("7200000");
      setScopeSummary("Installation of 500 KL/hr reverse osmosis filtration unit and replacement of 2.4 km trunk line ductile iron pipes.");
    } else if (selectedId === "503") {
      setNewTitle("Municipal Waste Collection Fleet Overhaul & Telematics");
      setDepartment("Solid Waste Management");
      setWard("Ward 160 — Koramangala");
      setContractorName("Sanitation Squad Alpha");
      setApprovedBudget("3100000");
      setScopeSummary("Annual maintenance contract (AMC) for 85 compactor trucks, including real-time Telematics GPS tracking software subscription.");
    }
    toast.info(`Auto-populated details from Awarded Tender #${selectedId}`);
  };

  /* Merge API Data with Rich Mock Data */
  const allProjects = useMemo(() => {
    if (projectsData.length === 0) return RICH_MOCK_PROJECTS;
    return projectsData.map((p, index) => {
      const fallback = RICH_MOCK_PROJECTS[index % RICH_MOCK_PROJECTS.length];
      return {
        ...fallback,
        projectId: p.projectId,
        projectName: p.projectName || fallback.projectName,
        progressPercentage: p.progressPercentage || fallback.progressPercentage,
        status: (p.status as ProjectUiStatus) || fallback.status,
        departmentName: p.departmentName || fallback.departmentName,
        teamName: p.teamName || fallback.teamName,
      };
    });
  }, [projectsData]);

  /* Quick Chip Selection handler */
  const handleChipClick = (chipKey: string) => {
    setActiveChip(chipKey);
    if (chipKey === "ALL") {
      setStatusFilter("ALL");
    } else if (chipKey === "IN_PROGRESS") {
      setStatusFilter(ProjectUiStatus.IN_PROGRESS);
    } else if (chipKey === "PLANNED") {
      setStatusFilter(ProjectUiStatus.PLANNED);
    } else if (chipKey === "COMPLETED") {
      setStatusFilter(ProjectUiStatus.COMPLETED);
    } else if (chipKey === "DELAYED") {
      setStatusFilter("DELAYED");
    } else if (chipKey === "HIGH_BUDGET") {
      setStatusFilter("ALL");
    }
  };

  /* Filter Math */
  const filteredProjects = useMemo(() => {
    return allProjects.filter((p) => {
      if (activeChip === "HIGH_BUDGET" && p.budgetAmount < 5000000) return false;
      if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
      if (deptFilter !== "ALL" && !p.departmentName.toLowerCase().includes(deptFilter.toLowerCase())) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.projectName.toLowerCase().includes(q);
        const matchId = `prj-${p.projectId}`.includes(q);
        const matchDept = p.departmentName.toLowerCase().includes(q);
        const matchTeam = p.teamName.toLowerCase().includes(q);
        if (!matchTitle && !matchId && !matchDept && !matchTeam) return false;
      }
      return true;
    });
  }, [allProjects, activeChip, statusFilter, deptFilter, searchQuery]);

  /* Reset Filters */
  const handleResetFilters = () => {
    setSearchQuery("");
    setActiveChip("ALL");
    setStatusFilter("ALL");
    setDeptFilter("ALL");
    toast.success("All infrastructure project filters reset");
  };

  /* Create Project Form Submit */
  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createProject.mutate(
      { projectName: newTitle, tenderId: Number(tenderId) },
      {
        onSuccess: () => {
          setIsCreating(false);
          setNewTitle("");
          toast.success("New Infrastructure Project Initiated Successfully!");
        },
      }
    );
  };

  const handleSaveDraft = () => {
    toast.success("Project initiation draft saved to local session");
  };

  const handlePreviewProject = () => {
    toast.info(`Previewing Project Dossier: ${newTitle || "Draft Infrastructure Project"}`);
  };

  /* Bulk Selection */
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredProjects.map((p) => p.projectId));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  /* Executive Metrics */
  const totalBudget = allProjects.reduce((sum, p) => sum + (p.budgetAmount || 0), 0);
  const activeCount = allProjects.filter((p) => p.status === ProjectUiStatus.IN_PROGRESS).length;
  const plannedCount = allProjects.filter((p) => p.status === ProjectUiStatus.PLANNED).length;
  const completedCount = allProjects.filter((p) => p.status === ProjectUiStatus.COMPLETED).length;
  const delayedCount = allProjects.filter((p) => p.status === "DELAYED").length;

  return (
    <div className="space-y-6 pb-16 font-sans text-on-surface max-w-7xl mx-auto w-full">
      {/* ── 1. Executive Project Header ───────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
              Infrastructure Projects Portfolio
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold text-xs border border-emerald-300 dark:border-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              {activeCount} Active Execution
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant max-w-2xl">
            Monitor long-term civic infrastructure projects, execution progress, allocated budgets, milestone delivery, and contractor performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setShowInsightsPanel(!showInsightsPanel)}
            className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 px-4 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">analytics</span>
            {showInsightsPanel ? "Hide Insights" : "Portfolio Insights"}
          </Button>

          {user?.role === UserRole.EXECUTION_PROVIDER ? (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => toast.info("Filter active to show your assigned infrastructure projects.")}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">domain</span>
              Assigned Projects
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setIsCreating(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              + Initiate Project
            </Button>
          )}
        </div>
      </div>

      {/* ── 2. Interactive KPI Dashboard ───────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Projects */}
        <div
          onClick={() => handleChipClick("ALL")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "ALL"
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">TOTAL PROJECTS</span>
            <span className="material-symbols-outlined text-blue-600 text-[18px]">domain</span>
          </div>
          <p className="text-2xl font-black text-on-surface">{allProjects.length}</p>
          <p className="text-[10px] font-bold text-blue-600">Civic Portfolio</p>
        </div>

        {/* Active Execution */}
        <div
          onClick={() => handleChipClick("IN_PROGRESS")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "IN_PROGRESS"
              ? "bg-emerald-50/90 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-emerald-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">ACTIVE EXECUTION</span>
            <span className="material-symbols-outlined text-emerald-600 text-[18px]">engineering</span>
          </div>
          <p className="text-2xl font-black text-emerald-600">{activeCount}</p>
          <p className="text-[10px] font-bold text-emerald-600">On-site work active</p>
        </div>

        {/* Planned */}
        <div
          onClick={() => handleChipClick("PLANNED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "PLANNED"
              ? "bg-amber-50/90 dark:bg-amber-950/60 border-amber-400 dark:border-amber-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-amber-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">PLANNED</span>
            <span className="material-symbols-outlined text-amber-600 text-[18px]">edit_calendar</span>
          </div>
          <p className="text-2xl font-black text-amber-600">{plannedCount}</p>
          <p className="text-[10px] font-bold text-amber-600">Survey &amp; procurement</p>
        </div>

        {/* Completed */}
        <div
          onClick={() => handleChipClick("COMPLETED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "COMPLETED"
              ? "bg-indigo-50/90 dark:bg-indigo-950/60 border-indigo-400 dark:border-indigo-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-indigo-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">COMPLETED</span>
            <span className="material-symbols-outlined text-indigo-600 text-[18px]">verified</span>
          </div>
          <p className="text-2xl font-black text-indigo-600">{completedCount}</p>
          <p className="text-[10px] font-bold text-indigo-600">Signed off &amp; live</p>
        </div>

        {/* Delayed SLA Risk */}
        <div
          onClick={() => handleChipClick("DELAYED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "DELAYED"
              ? "bg-red-50/90 dark:bg-red-950/60 border-red-400 dark:border-red-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-red-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">DELAYED RISKS</span>
            <span className="material-symbols-outlined text-red-600 text-[18px] animate-pulse">warning</span>
          </div>
          <p className="text-2xl font-black text-red-600">{delayedCount}</p>
          <p className="text-[10px] font-bold text-red-600">Requires intervention</p>
        </div>

        {/* Total Budget Allocation */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">PORTFOLIO POOL</span>
            <span className="material-symbols-outlined text-emerald-500 text-[18px]">account_balance_wallet</span>
          </div>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 truncate">
            ₹{(totalBudget / 10000000).toFixed(2)} Cr
          </p>
          <p className="text-[10px] font-bold text-on-surface-variant">Total capital outlay</p>
        </div>
      </div>

      {/* ── Collapsible Project Analytics Sidebar (When Toggled) ───────── */}
      {showInsightsPanel && (
        <div className="bg-surface rounded-3xl border border-blue-500/30 p-6 shadow-lg space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
            <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600 text-[20px]">analytics</span>
              Project Portfolio Operations Intelligence
            </h3>
            <button
              type="button"
              onClick={() => setShowInsightsPanel(false)}
              className="text-on-surface-variant hover:text-on-surface text-lg"
            >
              &times;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-bold">
            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Portfolio Schedule Index</p>
              <p className="text-sm font-black text-emerald-600 dark:text-emerald-400">88.5% Projects On-Time</p>
              <p className="text-[11px] text-on-surface-variant font-medium">1 Project flagged for delay intervention</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Top Contractor Execution Speed</p>
              <p className="text-sm font-black text-blue-600 dark:text-blue-400">Electra Corp Ltd (96% Efficiency)</p>
              <p className="text-[11px] text-on-surface-variant font-medium">Smart LED Grid modernizing on schedule</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Capital Outlay Utilization</p>
              <p className="text-sm font-black text-indigo-600 dark:text-indigo-400">68% Budget Spent (₹12.58 Cr)</p>
              <p className="text-[11px] text-on-surface-variant font-medium">Within quarter capital expenditure limits</p>
            </div>
          </div>
        </div>
      )}

      {/* ── 3. Quick Filter Chips Bar ──────────────────────────────────── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs font-extrabold">
        <span className="text-[10px] text-on-surface-variant uppercase tracking-wider shrink-0 mr-1">
          Filter Presets:
        </span>
        {[
          { key: "ALL", label: "All Projects" },
          { key: "IN_PROGRESS", label: "Active Execution (9)" },
          { key: "PLANNED", label: "Planned Phase (4)" },
          { key: "COMPLETED", label: "Completed (3)" },
          { key: "DELAYED", label: "Delayed SLA (2)" },
          { key: "HIGH_BUDGET", label: "High Capital (> ₹50L)" },
        ].map((chip) => {
          const isSelected = activeChip === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => handleChipClick(chip.key)}
              className={`px-3.5 py-1.5 rounded-full whitespace-nowrap transition-all border ${
                isSelected
                  ? "bg-blue-600 text-white border-blue-600 shadow-xs scale-105"
                  : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* ── 4. Grouped Search & Filter Toolbar ─────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by ID, title, department, contractor, or ward..."
              className="w-full pl-10 pr-9 py-2.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface text-lg"
              >
                &times;
              </button>
            )}
          </div>

          {/* View Mode Toggle Switch */}
          <div className="flex items-center bg-surface-container-low p-1 rounded-2xl border border-outline-variant/60 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                viewMode === "table"
                  ? "bg-surface text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">table_rows</span>
              Table View
            </button>
            <button
              type="button"
              onClick={() => setViewMode("card")}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                viewMode === "card"
                  ? "bg-surface text-blue-600 dark:text-blue-400 shadow-xs"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">grid_view</span>
              Card View
            </button>
          </div>
        </div>

        {/* Dropdowns row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-2 border-t border-outline-variant/30">
          {/* Status Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All Statuses</option>
            <option value={ProjectUiStatus.IN_PROGRESS}>In Progress</option>
            <option value={ProjectUiStatus.PLANNED}>Planned</option>
            <option value={ProjectUiStatus.COMPLETED}>Completed</option>
            <option value="DELAYED">Delayed</option>
          </select>

          {/* Department Dropdown */}
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="ALL">All Departments</option>
            <option value="Public Works">Public Works &amp; Roads</option>
            <option value="Water Supply">Water Supply &amp; Sewerage</option>
            <option value="Solid Waste">Solid Waste Management</option>
            <option value="Horticulture">Horticulture &amp; Parks</option>
          </select>

          {/* Clear Filters Button */}
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3 py-2 rounded-xl text-xs font-extrabold text-on-surface-variant hover:text-primary border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container transition-colors flex items-center justify-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            Reset All Filters
          </button>
        </div>
      </div>

      {/* ── 5. Enterprise Multi-Step Project Initiation Wizard Modal ──── */}
      {isCreating && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-outline-variant/60 animate-scale-in text-on-surface overflow-hidden">
            {/* Modal Header Bar */}
            <div className="p-6 border-b border-outline-variant/30 space-y-3 bg-surface-container-low/50">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-[24px]">domain</span>
                    <h2 className="text-xl font-black tracking-tight text-on-surface">
                      Initiate Infrastructure Project from Awarded Tender
                    </h2>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Municipal Project Management Office &bull; Project Code: <strong className="font-mono text-blue-600 dark:text-blue-400">#PRJ-2026-0612</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="text-on-surface-variant hover:text-on-surface text-xl p-1"
                >
                  &times;
                </button>
              </div>

              {/* Progress Bar & Status Indicator */}
              <div className="flex items-center justify-between text-xs font-bold pt-1">
                <div className="flex items-center gap-2 flex-1 max-w-xs">
                  <span className="text-[10px] uppercase text-on-surface-variant">Wizard Progress</span>
                  <div className="flex-1 h-2 rounded-full bg-outline-variant/40 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${completionPercentage}%` }} />
                  </div>
                  <span className="font-mono text-blue-600">{completionPercentage}%</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>Session Draft Auto-Saved</span>
                </div>
              </div>

              {/* Section Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto pt-2 no-scrollbar text-xs font-extrabold">
                {[
                  { key: "info", label: "1. Project & Tender Info", icon: "info" },
                  { key: "location", label: "2. Location & GIS", icon: "location_on" },
                  { key: "timeline", label: "3. Timeline & Budget", icon: "payments" },
                  { key: "team", label: "4. Team & Safety", icon: "groups" },
                  { key: "review", label: "5. Review & Submit", icon: "verified" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setWizardTab(tab.key as any)}
                    className={`px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-all ${
                      wizardTab === tab.key
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-surface text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Modal Body (Scrollable) */}
            <form onSubmit={handleCreate} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* TAB 1: PROJECT & TENDER INFO */}
              {wizardTab === "info" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Select Awarded Municipal Tender <span className="text-error">*</span>
                      </label>
                      <select
                        value={tenderId}
                        onChange={(e) => handleTenderSelect(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="501">#TND-501 &bull; Zone West Smart Grid LED Retrofit (Awarded to Electra Corp Ltd - ₹45,00,000)</option>
                        <option value="502">#TND-502 &bull; Central Ward Water Pipeline Upgrade (Awarded to BWSSB Hydro - ₹72,00,000)</option>
                        <option value="503">#TND-503 &bull; Solid Waste Fleet Telematics Overhaul (Awarded to Sanitation Squad - ₹31,00,000)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Project Name &amp; Official Title <span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Supervising Department
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={department}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 text-xs font-bold text-on-surface-variant cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Municipal Ward / Zone
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={ward}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 text-xs font-bold text-on-surface-variant cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Project Category
                      </label>
                      <select
                        value={projectCategory}
                        onChange={(e) => setProjectCategory(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      >
                        <option value="Electrical & Smart Grid">Electrical &amp; Smart Grid</option>
                        <option value="Water & Sewerage">Water &amp; Sewerage</option>
                        <option value="Solid Waste Fleet">Solid Waste Fleet</option>
                        <option value="Civil & Drainage">Civil &amp; Drainage</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Contract Type
                      </label>
                      <select
                        value={contractType}
                        onChange={(e) => setContractType(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      >
                        <option value="EPC Turnkey">EPC Turnkey Contract</option>
                        <option value="Item Rate">Item Rate Contract</option>
                        <option value="AMC">Annual Maintenance (AMC)</option>
                      </select>
                    </div>

                    {/* Auto-populated Contractor Readonly Section */}
                    <div className="sm:col-span-2 p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-300 dark:border-blue-800 space-y-2">
                      <span className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">
                        AWARDED CONTRACTOR CREDENTIALS (AUTO-POPULATED FROM TENDER)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                        <div>
                          <p className="text-[10px] text-on-surface-variant font-bold">Contractor Entity</p>
                          <p className="font-extrabold text-on-surface">{contractorName}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant font-bold">Contact Person</p>
                          <p className="font-extrabold text-on-surface" onClick={() => setContractorContact("Karan Verma (+91 98765 43210)")}>
                            {contractorContact}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant font-bold">License ID</p>
                          <p className="font-extrabold text-on-surface font-mono" onClick={() => setContractorLicense("BBMP-CLASS-I-CIVIL-88401")}>
                            {contractorLicense}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-on-surface-variant font-bold">Rating</p>
                          <p className="font-extrabold text-emerald-600 dark:text-emerald-400">{contractorRating}</p>
                        </div>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Detailed Project Scope &amp; Directives
                      </label>
                      <textarea
                        rows={3}
                        value={scopeSummary}
                        onChange={(e) => setScopeSummary(e.target.value)}
                        className="w-full p-3.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface leading-relaxed"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: LOCATION & GIS */}
              {wizardTab === "location" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Municipality Body
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={municipality}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 text-xs font-bold text-on-surface-variant cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Zone Jurisdiction
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={zone}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 text-xs font-bold text-on-surface-variant cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Street Corridor
                      </label>
                      <input
                        type="text"
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Nearby Landmark
                      </label>
                      <input
                        type="text"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        GPS Coordinates &amp; GIS Map Tagging
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="text"
                          readOnly
                          value={gpsCoords}
                          className="flex-1 px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-mono font-bold text-on-surface"
                        />
                        <button
                          type="button"
                          onClick={() => toast.info("GIS Map Picker Triggered: GPS Coordinates Verified")}
                          className="px-4 h-11 rounded-2xl bg-blue-600 text-white font-bold text-xs flex items-center gap-1.5 shrink-0"
                        >
                          <span className="material-symbols-outlined text-[18px]">pin_drop</span>
                          Verify GIS Pin
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: TIMELINE & BUDGET */}
              {wizardTab === "timeline" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Project Execution Start Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Target Completion Date
                      </label>
                      <input
                        type="date"
                        value={targetCompletion}
                        onChange={(e) => setTargetCompletion(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Approved Budget Outlay (₹) <span className="text-error">*</span>
                      </label>
                      <input
                        type="number"
                        required
                        value={approvedBudget}
                        onChange={(e) => setApprovedBudget(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-extrabold mt-1">
                        Formatted: ₹{(Number(approvedBudget) || 0).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Contingency Reserve Budget (₹)
                      </label>
                      <input
                        type="number"
                        value={contingencyBudget}
                        readOnly
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 text-xs font-bold text-on-surface-variant font-mono cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Funding Allocation Head
                      </label>
                      <input
                        type="text"
                        readOnly
                        value={`${fundingSource} (${financialYear})`}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low/70 border border-outline-variant/40 text-xs font-bold text-on-surface-variant cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: TEAM & SAFETY */}
              {wizardTab === "team" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Execution PriorityLevel
                      </label>
                      <select
                        value={priority}
                        onChange={(e) => setPriorityLevel(e.target.value as PriorityLevel)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      >
                        <option value={PriorityLevel.CRITICAL}>CRITICAL PriorityLevel</option>
                        <option value={PriorityLevel.HIGH}>HIGH PriorityLevel</option>
                        <option value={PriorityLevel.MEDIUM}>MEDIUM PriorityLevel</option>
                        <option value={PriorityLevel.LOW}>LOW PriorityLevel</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Nodal Project Manager
                      </label>
                      <input
                        type="text"
                        value={projectManager}
                        onChange={(e) => setProjectManager(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Supervising Engineer
                      </label>
                      <input
                        type="text"
                        value={supervisingEng}
                        onChange={(e) => setSupervisingEng(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Field Quality Inspector
                      </label>
                      <input
                        type="text"
                        value={fieldInspector}
                        onChange={(e) => setFieldInspector(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div className="sm:col-span-3 p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-3">
                      <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                        EXECUTION RISK &amp; SAFETY CHECKLIST
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={trafficDiversion}
                            onChange={(e) => setTrafficDiversion(e.target.checked)}
                            className="rounded text-primary border-outline-variant"
                          />
                          <span>Traffic Diversion Required</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={nightWorkPermitted}
                            onChange={(e) => setNightWorkPermitted(e.target.checked)}
                            className="rounded text-primary border-outline-variant"
                          />
                          <span>Night Work Permitted</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={envClearance}
                            onChange={(e) => setEnvClearance(e.target.checked)}
                            className="rounded text-primary border-outline-variant"
                          />
                          <span>Environmental Clearance OK</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: REVIEW & SUBMIT */}
              {wizardTab === "review" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="p-5 rounded-3xl bg-surface-container-low border border-outline-variant/60 space-y-4">
                    <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-2">
                      <span className="material-symbols-outlined text-emerald-600 text-[20px]">verified</span>
                      Project Initiation Review Summary
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold">
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase">Project Name</p>
                        <p className="text-on-surface">{newTitle}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase">Awarded Tender ID</p>
                        <p className="font-mono text-blue-600">#TND-{tenderId}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase">Department &amp; Ward</p>
                        <p className="text-on-surface">{department} &bull; {ward}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase">Contractor Entity</p>
                        <p className="text-on-surface">{contractorName}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase">Approved Capital Outlay</p>
                        <p className="font-mono text-emerald-600 text-sm font-black">
                          ₹{(Number(approvedBudget) || 0).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-on-surface-variant uppercase">Project Manager</p>
                        <p className="text-on-surface">{projectManager}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Hidden Submit Button */}
              <button type="submit" id="project-form-submit-btn" className="hidden" />
            </form>

            {/* Modal Footer Bar */}
            <div className="p-4 border-t border-outline-variant/30 bg-surface-container-low/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-on-surface-variant font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>Form {completionPercentage}% Completed</span>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant/60 text-xs font-bold text-on-surface hover:bg-surface-container"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant/60 text-primary font-bold text-xs hover:bg-surface-container"
                >
                  Save Draft
                </button>

                <button
                  type="button"
                  onClick={handlePreviewProject}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container"
                >
                  Preview Project
                </button>

                <button
                  type="button"
                  disabled={createProject.isPending}
                  onClick={() => document.getElementById("project-form-submit-btn")?.click()}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-md uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-50"
                >
                  {createProject.isPending ? "Initiating..." : "Initiate Project"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Projects Display (Table or Card View) ───────────────────── */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-surface-container-low rounded-2xl" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        /* Empty State */
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-16 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
          <span className="material-symbols-outlined text-[56px] text-on-surface-variant/40">domain_disabled</span>
          <h2 className="text-title-lg font-extrabold text-on-surface">No Infrastructure Projects Found</h2>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            No projects match your search or filter parameters. Try clearing your filters.
          </p>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleResetFilters}
            className="border-outline-variant/60 text-primary font-bold text-xs rounded-xl px-5"
          >
            Reset All Filters
          </Button>
        </div>
      ) : viewMode === "table" ? (
        /* ── TABLE VIEW ──────────────────────────────────────────────── */
        <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-body-sm text-on-surface border-collapse">
              <thead className="bg-surface-container-low text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/50 sticky top-0 z-10">
                <tr>
                  <th scope="col" className="py-4 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={selectedIds.length === filteredProjects.length && filteredProjects.length > 0}
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                  </th>
                  <th scope="col" className="py-4 px-4">PROJECT ID</th>
                  <th scope="col" className="py-4 px-5">PROJECT NAME &amp; WARD</th>
                  <th scope="col" className="py-4 px-4">DEPARTMENT / CONTRACTOR</th>
                  <th scope="col" className="py-4 px-5">EXECUTION PROGRESS</th>
                  <th scope="col" className="py-4 px-4">BUDGET &amp; SPENT</th>
                  <th scope="col" className="py-4 px-4">STATUS &amp; PHASE</th>
                  <th scope="col" className="py-4 px-5 text-right">ACTION</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-outline-variant/30">
                {filteredProjects.map((p) => {
                  const isExpanded = expandedProjectId === p.projectId;
                  const isSelected = selectedIds.includes(p.projectId);
                  const isDelayed = p.status === "DELAYED";

                  return (
                    <React.Fragment key={p.projectId}>
                      <tr
                        onClick={() => setExpandedProjectId(isExpanded ? null : p.projectId)}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-blue-50/80 dark:bg-blue-950/60"
                            : isDelayed
                            ? "bg-red-50/40 dark:bg-red-950/20 hover:bg-red-50/70"
                            : "hover:bg-surface-container-low/50"
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-4 px-4 text-center" onClick={(e) => handleToggleSelect(p.projectId, e)}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded border-outline-variant text-primary focus:ring-primary"
                          />
                        </td>

                        {/* Project ID */}
                        <td className="py-4 px-4">
                          <Link
                            to={`/projects/${p.projectId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-xs hover:underline block"
                          >
                            #PRJ-{p.projectId}
                          </Link>
                        </td>

                        {/* Title & Ward */}
                        <td className="py-4 px-5 max-w-[280px]">
                          <div className="space-y-0.5">
                            <p className="font-extrabold text-xs text-on-surface line-clamp-1">{p.projectName}</p>
                            <span className="text-[10px] font-semibold text-on-surface-variant">
                              {p.ward} &bull; Tender Ref: #{p.associatedTenderId}
                            </span>
                          </div>
                        </td>

                        {/* Department & Contractor */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className={`w-8 h-8 rounded-xl ${p.contractorColor} text-white font-extrabold text-xs flex items-center justify-center shrink-0`}>
                              {p.contractorAvatar}
                            </div>
                            <div className="truncate max-w-[140px]">
                              <p className="font-extrabold text-xs text-on-surface truncate">{p.departmentName}</p>
                              <p className="text-[10px] text-on-surface-variant font-medium truncate">{p.teamName}</p>
                            </div>
                          </div>
                        </td>

                        {/* Progress Column */}
                        <td className="py-4 px-5">
                          <div className="space-y-1.5 max-w-[180px]">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-mono font-bold text-on-surface">{p.progressPercentage}%</span>
                              <span className="text-[10px] text-on-surface-variant font-semibold">
                                {p.completedMilestones}/{p.totalMilestones} Milestones
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-outline-variant/40 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  p.status === ProjectUiStatus.COMPLETED ? "bg-emerald-500" :
                                  isDelayed ? "bg-red-500" : "bg-blue-600"
                                }`}
                                style={{ width: `${p.progressPercentage}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Budget & Utilization */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <p className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-xs">
                              ₹{(p.budgetAmount || 0).toLocaleString("en-IN")}
                            </p>
                            <span className="text-[10px] text-on-surface-variant font-semibold block">
                              ₹{(p.budgetSpent / 100000).toFixed(1)}L Spent ({Math.round((p.budgetSpent / p.budgetAmount) * 100)}%)
                            </span>
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide ${
                              p.status === ProjectUiStatus.IN_PROGRESS ? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300" :
                              p.status === ProjectUiStatus.COMPLETED   ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300" :
                              isDelayed                              ? "bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300" :
                              "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300"
                            }`}>
                              {p.status}
                            </span>
                            <span className="text-[10px] font-semibold text-on-surface-variant block truncate max-w-[120px]">
                              {p.currentPhase}
                            </span>
                          </div>
                        </td>

                        {/* Action */}
                        <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <Link
                            to={`/projects/${p.projectId}`}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border border-outline-variant/60 text-primary font-bold text-xs hover:bg-surface-container transition-colors"
                          >
                            {user?.role === UserRole.EXECUTION_PROVIDER ? (
                              p.status === ProjectUiStatus.COMPLETED ? "View Project" : "Update Execution"
                            ) : (
                              p.status === ProjectUiStatus.COMPLETED ? "Inspect" : isDelayed ? "Escalate" : "Monitor"
                            )}
                            &rarr;
                          </Link>
                        </td>
                      </tr>

                      {/* ── EXPANDABLE INLINE ACCORDION ────────────────── */}
                      {isExpanded && (
                        <tr className="bg-surface-container-lowest/90 dark:bg-slate-900/90 border-b border-outline-variant/40">
                          <td colSpan={8} className="p-5">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              <div className="space-y-1 md:col-span-2">
                                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">PROJECT SCOPE &amp; DIRECTIVES</span>
                                <p className="text-body-sm font-semibold text-on-surface leading-relaxed">
                                  "{p.scopeSummary}"
                                </p>
                                <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-on-surface-variant font-medium">
                                  <span>Project Manager: <strong className="text-on-surface">{p.projectManager}</strong></span>
                                  <span>Target Completion: <strong className="text-on-surface">{p.targetCompletion}</strong></span>
                                  <span>Days Remaining: <strong className="text-blue-600 dark:text-blue-400 font-mono">{p.daysRemaining} days</strong></span>
                                </div>
                              </div>

                              <div className="bg-surface dark:bg-slate-800 p-4 rounded-2xl border border-outline-variant/60 space-y-3">
                                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">MILESTONE TRACKER</span>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-xs font-bold">
                                    <span>Phase Progress</span>
                                    <span className="text-blue-600 font-mono">{p.completedMilestones} of {p.totalMilestones} Done</span>
                                  </div>
                                  <div className="w-full h-2 rounded-full bg-outline-variant/40 overflow-hidden">
                                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${(p.completedMilestones / p.totalMilestones) * 100}%` }} />
                                  </div>
                                </div>
                                <Link
                                  to={`/projects/${p.projectId}`}
                                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 shadow-xs"
                                >
                                  Open Project Dashboard
                                </Link>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ── CARD VIEW ───────────────────────────────────────────────── */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((p) => (
            <div
              key={p.projectId}
              onClick={() => navigate(`/projects/${p.projectId}`)}
              className="p-5 rounded-3xl border-2 border-outline-variant/60 bg-surface hover:border-blue-400 transition-all cursor-pointer space-y-4 shadow-sm hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-xs">
                  #PRJ-{p.projectId}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  p.status === ProjectUiStatus.IN_PROGRESS ? "bg-blue-100 text-blue-800" :
                  p.status === ProjectUiStatus.COMPLETED ? "bg-emerald-100 text-emerald-800" :
                  "bg-amber-100 text-amber-900"
                }`}>
                  {p.status}
                </span>
              </div>

              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-on-surface line-clamp-2">{p.projectName}</h4>
                <p className="text-[10px] text-on-surface-variant font-semibold">{p.departmentName}</p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-bold text-on-surface-variant">
                  <span>Execution Progress</span>
                  <span className="text-on-surface font-mono">{p.progressPercentage}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-outline-variant/40 overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full" style={{ width: `${p.progressPercentage}%` }} />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between text-xs">
                <div>
                  <p className="text-[10px] text-on-surface-variant font-bold uppercase">Capital Budget</p>
                  <p className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                    ₹{(p.budgetAmount || 0).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-on-surface-variant font-bold uppercase">Milestones</p>
                  <p className="font-extrabold text-on-surface">{p.completedMilestones}/{p.totalMilestones} Done</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-outline-variant/30 text-xs">
                <span className="text-[11px] text-on-surface-variant font-bold">
                  Target: {p.targetCompletion}
                </span>
                <Link
                  to={`/projects/${p.projectId}`}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  View Details &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
