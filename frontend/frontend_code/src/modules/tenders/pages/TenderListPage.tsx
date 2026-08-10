import React, { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useTenders, useCreateTender } from "../hooks/useTenders";
import { UserRole } from "@/types/enums";
import { TenderUiStatus } from "../types";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { SubmitBidModal } from "../components/SubmitBidModal";

/* ─────────────────────────────────────────────────────────────────────────────
 * Rich Mock Tender Dataset (8 comprehensive procurement notices)
 * ───────────────────────────────────────────────────────────────────────────── */
interface RichTender {
  tenderId: number;
  title: string;
  departmentName: string;
  departmentIcon: string;
  budgetAmount: number;
  budgetCategory: string;
  status: TenderUiStatus;
  closingDate: string;
  daysRemaining: number;
  biddersCount: number;
  lowestBid: number;
  highestBid: number;
  category: string;
  ward: string;
  officer: string;
  scopeDescription: string;
  contractType: string;
  rfpDocumentName: string;
}

const RICH_MOCK_TENDERS: RichTender[] = [
  {
    tenderId: 501,
    title: "Zone West Smart Grid LED Retrofit & Automated Circuit Control",
    departmentName: "Public Works & Electrical",
    departmentIcon: "lightbulb",
    budgetAmount: 4500000,
    budgetCategory: "High Value Project",
    status: TenderUiStatus.PUBLISHED,
    closingDate: "2026-08-15",
    daysRemaining: 16,
    biddersCount: 8,
    lowestBid: 4150000,
    highestBid: 4620000,
    category: "Electrical & Lighting",
    ward: "Ward 174 — HSR Layout",
    officer: "Er. Priya Menon",
    scopeDescription: "Replacement of 4,200 sodium streetlights with IoT-enabled 120W LED fixtures including central supervisory control and data acquisition (SCADA) integration.",
    contractType: "EPC Turnkey",
    rfpDocumentName: "RFP_SmartGrid_LED_ZoneWest.pdf",
  },
  {
    tenderId: 502,
    title: "Central Ward Automated Water Pipeline Desalination & Pumping Upgrade",
    departmentName: "Water Supply & Sewerage",
    departmentIcon: "water_drop",
    budgetAmount: 7200000,
    budgetCategory: "Major Infrastructure",
    status: TenderUiStatus.EVALUATING,
    closingDate: "2026-07-25",
    daysRemaining: 0,
    biddersCount: 5,
    lowestBid: 6890000,
    highestBid: 7350000,
    category: "Water Supply",
    ward: "Ward 150 — Bellandur",
    officer: "Er. Amit Patil",
    scopeDescription: "Installation of 500 KL/hr reverse osmosis filtration unit and replacement of 2.4 km trunk line ductile iron pipes.",
    contractType: "Item Rate Contract",
    rfpDocumentName: "RFP_Water_Pipeline_Upgrade_Central.pdf",
  },
  {
    tenderId: 503,
    title: "Municipal Solid Waste Collection Fleet Maintenance & GPS Tracking",
    departmentName: "Solid Waste Management",
    departmentIcon: "delete_sweep",
    budgetAmount: 3100000,
    budgetCategory: "Standard Contract",
    status: TenderUiStatus.AWARDED,
    closingDate: "2026-06-20",
    daysRemaining: 0,
    biddersCount: 12,
    lowestBid: 2950000,
    highestBid: 3280000,
    category: "Waste Management",
    ward: "Ward 160 — Koramangala",
    officer: "Eng. Rajesh Sharma",
    scopeDescription: "Annual maintenance contract (AMC) for 85 compactor trucks, including real-time Telematics GPS tracking software subscription.",
    contractType: "Annual Maintenance (AMC)",
    rfpDocumentName: "RFP_Fleet_Maintenance_SWM.pdf",
  },
  {
    tenderId: 504,
    title: "Sector 4 Storm Water Drain Concrete Desilting & Channel Box Culverts",
    departmentName: "Public Works & Stormwater",
    departmentIcon: "foundation",
    budgetAmount: 8900000,
    budgetCategory: "Major Infrastructure",
    status: TenderUiStatus.PUBLISHED,
    closingDate: "2026-08-05",
    daysRemaining: 6,
    biddersCount: 6,
    lowestBid: 8300000,
    highestBid: 9100000,
    category: "Civil & Drainage",
    ward: "Ward 148 — BTM Layout",
    officer: "Er. Priya Menon",
    scopeDescription: "Construction of 1.8 km reinforced cement concrete (RCC) box culvert drain to prevent monsoon flash flooding.",
    contractType: "EPC Turnkey",
    rfpDocumentName: "RFP_SWD_Culvert_Sector4.pdf",
  },
  {
    tenderId: 505,
    title: "Urban Eco-Park Botanical Landscaping & Automated Drip Irrigation",
    departmentName: "Horticulture & Parks",
    departmentIcon: "park",
    budgetAmount: 2200000,
    budgetCategory: "Standard Contract",
    status: TenderUiStatus.DRAFT,
    closingDate: "2026-08-30",
    daysRemaining: 31,
    biddersCount: 0,
    lowestBid: 0,
    highestBid: 0,
    category: "Horticulture",
    ward: "Ward 162 — Jayanagar",
    officer: "Eng. Sunita Rao",
    scopeDescription: "Landscaping 12 acres of municipal park ground, planting native shade trees, and setting solar-powered drip irrigation system.",
    contractType: "Works Contract",
    rfpDocumentName: "RFP_EcoPark_Landscaping.pdf",
  },
  {
    tenderId: 506,
    title: "Outer Ring Road Arterial Asphalt Resurfacing & Thermoplastic Marking",
    departmentName: "Public Works & Roads",
    departmentIcon: "engineering",
    budgetAmount: 12500000,
    budgetCategory: "Mega Infrastructure",
    status: TenderUiStatus.PUBLISHED,
    closingDate: "2026-08-10",
    daysRemaining: 11,
    biddersCount: 14,
    lowestBid: 11800000,
    highestBid: 12900000,
    category: "Roads & Highways",
    ward: "Ward 155 — Whitefield",
    officer: "Er. Kiran Bhat",
    scopeDescription: "Milling and 80mm dense bituminous macadam overlay across 6 km dual carriageway stretch with cat-eye reflectors and retro-reflective signage.",
    contractType: "EPC Turnkey",
    rfpDocumentName: "RFP_ORR_Asphalt_Resurfacing.pdf",
  },
];

export function TenderListPage() {
  const navigate = useNavigate();
  const { data: tendersData = [], isLoading } = useTenders();
  const createTender = useCreateTender();
  const { user } = useAuth();

  /* Local UI State */
  const [searchQuery, setSearchQuery]       = useState("");
  const [activeChip, setActiveChip]         = useState("ALL");
  const [statusFilter, setStatusFilter]     = useState<string>("ALL");
  const [deptFilter, setDeptFilter]         = useState<string>("ALL");
  const [viewMode, setViewMode]             = useState<"table" | "card">("table");
  const [selectedIds, setSelectedIds]       = useState<number[]>([]);
  const [expandedTenderId, setExpandedTenderId] = useState<number | null>(null);
  const [showInsightsPanel, setShowInsightsPanel] = useState(false);
  const [biddingTender, setBiddingTender] = useState<any | null>(null);
  const [submittedBidIds, setSubmittedBidIds] = useState<number[]>([501]);

  /* Expanded Modal Form State */
  const [isCreating, setIsCreating] = useState(false);
  const [modalTab, setModalTab]     = useState<"basic" | "financial" | "timeline" | "eligibility" | "uploads">("basic");

  /* Section 1: Basic Info */
  const [newTitle, setNewTitle]         = useState("");
  const [department, setDepartment]     = useState("Public Works & Roads");
  const [category, setCategory]         = useState("Electrical & Lighting");
  const [ward, setWard]                 = useState("Ward 174 — HSR Layout");
  const [contractType, setContractType] = useState("EPC Turnkey");
  const [scopeDescription, setScopeDescription] = useState("");

  /* Section 2: Financials */
  const [newBudget, setNewBudget]               = useState("5000000");
  const [emdAmount, setEmdAmount]               = useState("100000");
  const [tenderFee, setTenderFee]               = useState("5000");
  const [securityDeposit, setSecurityDeposit]   = useState("250000");
  const [fundingSource, setFundingSource]       = useState("Municipal Capital Fund");
  const [paymentTerms, setPaymentTerms]         = useState("Milestone Linked Payments");

  /* Section 3: Timeline */
  const [publishDate, setPublishDate]           = useState("2026-07-30");
  const [closingDate, setClosingDate]           = useState("2026-08-20");
  const [openingDate, setOpeningDate]           = useState("2026-08-21");
  const [startDate, setStartDate]               = useState("2026-09-01");
  const [completionDate, setCompletionDate]   = useState("2027-03-31");

  /* Section 4: Eligibility & Specs */
  const [minExperience, setMinExperience]       = useState("5 Years in Municipal Infrastructure");
  const [certifications, setCertifications]     = useState("ISO 9001:2015, Class I Contractor License");
  const [minTurnover, setMinTurnover]           = useState("15000000");
  const [materialSpecs, setMaterialSpecs]       = useState("BIS / IS 10322 compliant heavy-duty LED fixtures & M30 concrete.");
  const [safetyCompliance, setSafetyCompliance] = useState("Mandatory PPE, traffic cones, illuminated site barricades.");

  /* Section 5: Contacts & Evaluation */
  const [officerName, setOfficerName]           = useState("Er. Priya Menon");
  const [officerEmail, setOfficerEmail]         = useState("priya.menon@bbmp.gov.in");
  const [officerPhone, setOfficerPhone]         = useState("+91 98765 43210");
  const [techWeightage, setTechWeightage]       = useState("60");
  const [finWeightage, setFinWeightage]         = useState("40");
  const [tenderStatus, setTenderUiStatus]         = useState<TenderUiStatus>(TenderUiStatus.PUBLISHED);
  const [internalNotes, setInternalNotes]       = useState("Priority project approved in City Council Q3 budget meeting.");

  /* Calculate Form Completion Percentage */
  const completionPercentage = useMemo(() => {
    const fields = [newTitle, scopeDescription, newBudget, closingDate, officerName, certifications];
    const filled = fields.filter((f) => String(f).trim().length > 0).length;
    return Math.round((filled / fields.length) * 100);
  }, [newTitle, scopeDescription, newBudget, closingDate, officerName, certifications]);

  /* Merge API Data with Rich Mock Data */
  const allTenders = useMemo(() => {
    if (tendersData.length === 0) return RICH_MOCK_TENDERS;
    return tendersData.map((t, index) => {
      const fallback = RICH_MOCK_TENDERS[index % RICH_MOCK_TENDERS.length];
      return {
        ...fallback,
        tenderId: t.tenderId,
        title: t.title || fallback.title,
        budgetAmount: t.budgetAmount || fallback.budgetAmount,
        status: (t.status as TenderUiStatus) || fallback.status,
        departmentName: t.departmentName || fallback.departmentName,
        closingDate: t.closingDate || fallback.closingDate,
      };
    });
  }, [tendersData]);

  /* Quick Chip Selection handler */
  const handleChipClick = (chipKey: string) => {
    setActiveChip(chipKey);
    if (chipKey === "ALL") {
      setStatusFilter("ALL");
    } else if (chipKey === "PUBLISHED") {
      setStatusFilter(TenderUiStatus.PUBLISHED);
    } else if (chipKey === "EVALUATING") {
      setStatusFilter(TenderUiStatus.EVALUATING);
    } else if (chipKey === "AWARDED") {
      setStatusFilter(TenderUiStatus.AWARDED);
    } else if (chipKey === "DRAFT") {
      setStatusFilter(TenderUiStatus.DRAFT);
    } else if (chipKey === "CLOSING_SOON") {
      setStatusFilter(TenderUiStatus.PUBLISHED);
    }
  };

  /* Filter Math */
  const filteredTenders = useMemo(() => {
    return allTenders.filter((t) => {
      if (activeChip === "CLOSING_SOON" && t.daysRemaining > 7) return false;
      if (activeChip === "HIGH_BUDGET" && t.budgetAmount < 5000000) return false;
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (deptFilter !== "ALL" && !t.departmentName.toLowerCase().includes(deptFilter.toLowerCase())) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchId = `tnd-${t.tenderId}`.includes(q);
        const matchDept = t.departmentName.toLowerCase().includes(q);
        const matchCategory = t.category.toLowerCase().includes(q);
        if (!matchTitle && !matchId && !matchDept && !matchCategory) return false;
      }
      return true;
    });
  }, [allTenders, activeChip, statusFilter, deptFilter, searchQuery]);

  /* Reset Filters */
  const handleResetFilters = () => {
    setSearchQuery("");
    setActiveChip("ALL");
    setStatusFilter("ALL");
    setDeptFilter("ALL");
    toast.success("All procurement filters reset");
  };

  /* Create Tender Form Submit */
  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createTender.mutate(
      { title: newTitle, budgetAmount: Number(newBudget) },
      {
        onSuccess: () => {
          setIsCreating(false);
          setNewTitle("");
          toast.success("New e-Procurement Tender Published Successfully!");
        },
      }
    );
  };

  const handleSaveDraft = () => {
    toast.success("Tender draft saved to local session");
  };

  const handlePreviewTender = () => {
    toast.info(`Previewing Tender: ${newTitle || "Draft Municipal Notice"}`);
  };

  /* Bulk Selection */
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filteredTenders.map((t) => t.tenderId));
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
  const totalBudget = allTenders.reduce((sum, t) => sum + (t.budgetAmount || 0), 0);
  const openCount = allTenders.filter((t) => t.status === TenderUiStatus.PUBLISHED).length;
  const evalCount = allTenders.filter((t) => t.status === TenderUiStatus.EVALUATING).length;
  const awardedCount = allTenders.filter((t) => t.status === TenderUiStatus.AWARDED).length;

  return (
    <div className="space-y-6 pb-16 font-sans text-on-surface max-w-7xl mx-auto w-full">
      {/* ── 1. Executive Procurement Header ───────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
              Municipal Tenders &amp; e-Procurement Portal
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-extrabold text-xs border border-blue-300 dark:border-blue-800">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
              {allTenders.length} Active Notice{allTenders.length > 1 ? "s" : ""}
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant max-w-2xl">
            Official government procurement notices, contractor bidding pipeline, technical evaluations, and contract award lifecycle.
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
            {showInsightsPanel ? "Hide Insights" : "Procurement Insights"}
          </Button>

          {user?.role === UserRole.EXECUTION_PROVIDER ? (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => toast.info("Filter active to show open bidding notices.")}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">gavel</span>
              Browse Open Tenders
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
              + New Tender
            </Button>
          )}
        </div>
      </div>

      {/* ── 2. Interactive KPI Dashboard ───────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Active */}
        <div
          onClick={() => handleChipClick("ALL")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "ALL"
              ? "bg-blue-50/90 dark:bg-blue-950/60 border-blue-400 dark:border-blue-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-blue-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">ACTIVE NOTICES</span>
            <span className="material-symbols-outlined text-blue-600 text-[18px]">gavel</span>
          </div>
          <p className="text-2xl font-black text-on-surface">{allTenders.length}</p>
          <p className="text-[10px] font-bold text-blue-600">e-Marketplace Live</p>
        </div>

        {/* Open Bids */}
        <div
          onClick={() => handleChipClick("PUBLISHED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "PUBLISHED"
              ? "bg-emerald-50/90 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-emerald-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">OPEN BIDS</span>
            <span className="material-symbols-outlined text-emerald-600 text-[18px]">campaign</span>
          </div>
          <p className="text-2xl font-black text-emerald-600">{openCount}</p>
          <p className="text-[10px] font-bold text-emerald-600">Accepting proposals</p>
        </div>

        {/* Under Evaluation */}
        <div
          onClick={() => handleChipClick("EVALUATING")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "EVALUATING"
              ? "bg-amber-50/90 dark:bg-amber-950/60 border-amber-400 dark:border-amber-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-amber-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">EVALUATION</span>
            <span className="material-symbols-outlined text-amber-600 text-[18px]">rate_review</span>
          </div>
          <p className="text-2xl font-black text-amber-600">{evalCount}</p>
          <p className="text-[10px] font-bold text-amber-600">Committee review</p>
        </div>

        {/* Awarded */}
        <div
          onClick={() => handleChipClick("AWARDED")}
          className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
            activeChip === "AWARDED"
              ? "bg-indigo-50/90 dark:bg-indigo-950/60 border-indigo-400 dark:border-indigo-700 shadow-md scale-[1.02]"
              : "bg-surface border-outline-variant/60 hover:border-indigo-300 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">AWARDED</span>
            <span className="material-symbols-outlined text-indigo-600 text-[18px]">verified</span>
          </div>
          <p className="text-2xl font-black text-indigo-600">{awardedCount}</p>
          <p className="text-[10px] font-bold text-indigo-600">Contract issued</p>
        </div>

        {/* Avg Bidder Participation */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">PARTICIPATION</span>
            <span className="material-symbols-outlined text-purple-500 text-[18px]">groups</span>
          </div>
          <p className="text-2xl font-black text-on-surface">7.2 Bids</p>
          <p className="text-[10px] font-bold text-purple-600">Avg per tender</p>
        </div>

        {/* Total Procurement Pool */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">TOTAL VALUE</span>
            <span className="material-symbols-outlined text-emerald-500 text-[18px]">payments</span>
          </div>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 truncate">
            ₹{(totalBudget / 10000000).toFixed(2)} Cr
          </p>
          <p className="text-[10px] font-bold text-on-surface-variant">Allocated budget pool</p>
        </div>
      </div>

      {/* ── Collapsible Procurement Insights Panel ────────────────────── */}
      {showInsightsPanel && (
        <div className="bg-surface rounded-3xl border border-blue-500/30 p-6 shadow-lg space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
            <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600 text-[20px]">analytics</span>
              Government e-Procurement Intelligence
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
              <p className="text-[10px] text-on-surface-variant uppercase">Highest Budget Allocation</p>
              <p className="text-sm font-black text-blue-600 dark:text-blue-400">Public Works &amp; Roads (₹1.70 Cr)</p>
              <p className="text-[11px] text-on-surface-variant font-medium">3 Active arterial road tenders</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Contractor Bidding Velocity</p>
              <p className="text-sm font-black text-emerald-600 dark:text-emerald-400">14 Bids on Outer Ring Road</p>
              <p className="text-[11px] text-on-surface-variant font-medium">Highest competitive bidding ratio</p>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 space-y-1">
              <p className="text-[10px] text-on-surface-variant uppercase">Evaluation SLA Compliance</p>
              <p className="text-sm font-black text-amber-600 dark:text-amber-400">1 Tender Pending Committee Signoff</p>
              <p className="text-[11px] text-on-surface-variant font-medium">Central Ward Water Pipeline</p>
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
          { key: "ALL", label: "All Tenders" },
          { key: "PUBLISHED", label: "Open Bids" },
          { key: "CLOSING_SOON", label: "Closing Soon (<7d)" },
          { key: "EVALUATING", label: "Under Evaluation" },
          { key: "AWARDED", label: "Awarded Contracts" },
          { key: "HIGH_BUDGET", label: "High Budget (> ₹50L)" },
          { key: "DRAFT", label: "Drafts" },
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
              placeholder="Search tenders by ID, title, department, or keyword..."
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
            <option value={TenderUiStatus.PUBLISHED}>Published / Open</option>
            <option value={TenderUiStatus.EVALUATING}>Under Evaluation</option>
            <option value={TenderUiStatus.AWARDED}>Awarded</option>
            <option value={TenderUiStatus.DRAFT}>Draft</option>
            <option value={TenderUiStatus.CLOSED}>Closed</option>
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

      {/* ── 5. Full Enterprise e-Procurement Tender Modal ───────────────── */}
      {isCreating && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-outline-variant/60 animate-scale-in text-on-surface overflow-hidden">
            {/* Modal Header Bar */}
            <div className="p-6 border-b border-outline-variant/30 space-y-3 bg-surface-container-low/50">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-[24px]">gavel</span>
                    <h2 className="text-xl font-black tracking-tight text-on-surface">
                      Publish New Municipal e-Procurement Tender
                    </h2>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Official e-Procurement Portal &bull; Tender Reference ID: <strong className="font-mono text-blue-600 dark:text-blue-400">TND-2026-0854</strong>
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
                  <span className="text-[10px] uppercase text-on-surface-variant">Form Progress</span>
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
                  { key: "basic", label: "1. Basic Info & Scope", icon: "info" },
                  { key: "financial", label: "2. Financials & Security", icon: "payments" },
                  { key: "timeline", label: "3. Timeline & Dates", icon: "calendar_clock" },
                  { key: "eligibility", label: "4. Eligibility & Specs", icon: "verified" },
                  { key: "uploads", label: "5. Uploads & Contacts", icon: "cloud_upload" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setModalTab(tab.key as any)}
                    className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-all ${
                      modalTab === tab.key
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
              {/* TAB 1: BASIC INFO & SCOPE */}
              {modalTab === "basic" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Tender Notice Title <span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="e.g. Zone West Smart Grid LED Retrofit & Automated Circuit Control"
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Procurement Department
                      </label>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="Public Works & Roads">Public Works &amp; Roads</option>
                        <option value="Water Supply & Sewerage">Water Supply &amp; Sewerage</option>
                        <option value="Solid Waste Management">Solid Waste Management</option>
                        <option value="Electrical & Lighting">Electrical &amp; Lighting</option>
                        <option value="Horticulture & Parks">Horticulture &amp; Parks</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Tender Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="Electrical & Lighting">Electrical &amp; Lighting</option>
                        <option value="Civil & Drainage">Civil &amp; Drainage</option>
                        <option value="Water Infrastructure">Water Infrastructure</option>
                        <option value="Waste Fleet Maintenance">Waste Fleet Maintenance</option>
                        <option value="Horticulture & Landscaping">Horticulture &amp; Landscaping</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Ward / Zone Jurisdiction
                      </label>
                      <select
                        value={ward}
                        onChange={(e) => setWard(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="Ward 174 — HSR Layout">Ward 174 — HSR Layout</option>
                        <option value="Ward 150 — Bellandur">Ward 150 — Bellandur</option>
                        <option value="Ward 160 — Koramangala">Ward 160 — Koramangala</option>
                        <option value="Ward 148 — BTM Layout">Ward 148 — BTM Layout</option>
                        <option value="Ward 162 — Jayanagar">Ward 162 — Jayanagar</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Project Contract Type
                      </label>
                      <select
                        value={contractType}
                        onChange={(e) => setContractType(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="EPC Turnkey">EPC Turnkey Contract</option>
                        <option value="Item Rate Contract">Item Rate Contract</option>
                        <option value="Annual Maintenance (AMC)">Annual Maintenance (AMC)</option>
                        <option value="Works Contract">Works Contract</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex justify-between items-center text-xs font-extrabold text-on-surface-variant uppercase tracking-wider mb-1">
                        <label htmlFor="scope-desc">Scope of Work &amp; Technical Specifications</label>
                        <span>{scopeDescription.length} / 1000 chars</span>
                      </div>
                      <textarea
                        id="scope-desc"
                        rows={4}
                        maxLength={1000}
                        value={scopeDescription}
                        onChange={(e) => setScopeDescription(e.target.value)}
                        placeholder="Detail specific engineering scope, material grade, safety requirements, and equipment standards needed..."
                        className="w-full p-3.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: FINANCIALS & SECURITY */}
              {modalTab === "financial" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Estimated Budget Amount (₹) <span className="text-error">*</span>
                      </label>
                      <input
                        type="number"
                        required
                        value={newBudget}
                        onChange={(e) => setNewBudget(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-extrabold mt-1">
                        Formatted: ₹{(Number(newBudget) || 0).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Earnest Money Deposit (EMD 2%)
                      </label>
                      <input
                        type="number"
                        value={emdAmount}
                        onChange={(e) => setEmdAmount(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Tender Processing Fee (₹)
                      </label>
                      <input
                        type="number"
                        value={tenderFee}
                        onChange={(e) => setTenderFee(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Performance Security Deposit (5%)
                      </label>
                      <input
                        type="number"
                        value={securityDeposit}
                        onChange={(e) => setSecurityDeposit(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Funding Allocation Source
                      </label>
                      <select
                        value={fundingSource}
                        onChange={(e) => setFundingSource(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      >
                        <option value="Municipal Capital Fund">Municipal Capital Budget Fund</option>
                        <option value="State Infrastructure Grant">State Urban Infrastructure Grant</option>
                        <option value="Smart City Mission Pool">Smart City Mission Pool</option>
                        <option value="World Bank Urban Development">World Bank Urban Development Fund</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Payment &amp; Milestone Terms
                      </label>
                      <select
                        value={paymentTerms}
                        onChange={(e) => setPaymentTerms(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      >
                        <option value="Milestone Linked Payments">Milestone Linked Running Payments</option>
                        <option value="Monthly Running Bills">Monthly Running Account Bills</option>
                        <option value="Lump Sum on Completion">Lump Sum on Final Verification</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: TIMELINE & DATES */}
              {modalTab === "timeline" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Tender Publish Date
                      </label>
                      <input
                        type="date"
                        value={publishDate}
                        onChange={(e) => setPublishDate(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Bid Submission Deadline <span className="text-error">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={closingDate}
                        onChange={(e) => setClosingDate(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Technical Bid Opening Date
                      </label>
                      <input
                        type="date"
                        value={openingDate}
                        onChange={(e) => setOpeningDate(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Expected Project Start Date
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Target Contract Completion Date
                      </label>
                      <input
                        type="date"
                        value={completionDate}
                        onChange={(e) => setCompletionDate(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: ELIGIBILITY & SPECS */}
              {modalTab === "eligibility" && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Minimum Contractor Experience
                      </label>
                      <input
                        type="text"
                        value={minExperience}
                        onChange={(e) => setMinExperience(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Required Contractor Certifications
                      </label>
                      <input
                        type="text"
                        value={certifications}
                        onChange={(e) => setCertifications(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Minimum Annual Turnover (₹)
                      </label>
                      <input
                        type="number"
                        value={minTurnover}
                        onChange={(e) => setMinTurnover(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Material &amp; Quality Standards
                      </label>
                      <input
                        type="text"
                        value={materialSpecs}
                        onChange={(e) => setMaterialSpecs(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Safety &amp; Environmental Compliance Directives
                      </label>
                      <input
                        type="text"
                        value={safetyCompliance}
                        onChange={(e) => setSafetyCompliance(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: UPLOADS & CONTACTS */}
              {modalTab === "uploads" && (
                <div className="space-y-4 animate-fade-in">
                  {/* File Upload Dropzone */}
                  <div className="border-2 border-dashed border-outline-variant/80 rounded-2xl p-6 text-center hover:border-primary/60 transition-all bg-surface-container-low/50 cursor-pointer">
                    <span className="material-symbols-outlined text-[32px] text-primary mb-1">cloud_upload</span>
                    <p className="text-xs font-bold text-on-surface">Click to upload RFP PDF, BOQ Excel, or Site Drawings</p>
                    <p className="text-[11px] text-on-surface-variant mt-0.5">Supports PDF, XLSX, CAD (Max 15MB each)</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Nodal Officer Name
                      </label>
                      <input
                        type="text"
                        value={officerName}
                        onChange={(e) => setOfficerName(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Officer Official Email
                      </label>
                      <input
                        type="email"
                        value={officerEmail}
                        onChange={(e) => setOfficerEmail(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Officer Phone Contact
                      </label>
                      <input
                        type="text"
                        value={officerPhone}
                        onChange={(e) => setOfficerPhone(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Technical Bid Weightage (%)
                      </label>
                      <input
                        type="number"
                        value={techWeightage}
                        onChange={(e) => setTechWeightage(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Financial Bid Weightage (%)
                      </label>
                      <input
                        type="number"
                        value={finWeightage}
                        onChange={(e) => setFinWeightage(e.target.value)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Tender Publishing Status
                      </label>
                      <select
                        value={tenderStatus}
                        onChange={(e) => setTenderUiStatus(e.target.value as TenderUiStatus)}
                        className="w-full px-3.5 h-11 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-xs font-bold text-on-surface"
                      >
                        <option value={TenderUiStatus.PUBLISHED}>PUBLISHED (Open Bids)</option>
                        <option value={TenderUiStatus.DRAFT}>DRAFT (Internal Only)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1">
                        Internal Procurement Committee Notes
                      </label>
                      <textarea
                        rows={2}
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        placeholder="Internal committee notes or administrative remarks..."
                        className="w-full p-3.5 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Hidden Submit Button triggered by footer */}
              <button type="submit" id="tender-form-submit-btn" className="hidden" />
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
                  onClick={handlePreviewTender}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container"
                >
                  Preview Tender
                </button>

                <button
                  type="button"
                  disabled={createTender.isPending}
                  onClick={() => document.getElementById("tender-form-submit-btn")?.click()}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-md uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-50"
                >
                  {createTender.isPending ? "Publishing..." : "Publish Tender"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 6. Tenders Display (Table or Card View) ────────────────────── */}
      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 bg-surface-container-low rounded-2xl" />
          ))}
        </div>
      ) : filteredTenders.length === 0 ? (
        /* Empty State */
        <div className="bg-surface rounded-3xl border border-outline-variant/60 p-16 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
          <span className="material-symbols-outlined text-[56px] text-on-surface-variant/40">gavel</span>
          <h2 className="text-title-lg font-extrabold text-on-surface">No Matching Municipal Tenders</h2>
          <p className="text-body-sm text-on-surface-variant max-w-sm">
            No procurement notices match your search or filter criteria. Try adjusting your parameters.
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
                      checked={selectedIds.length === filteredTenders.length && filteredTenders.length > 0}
                      className="rounded border-outline-variant text-primary focus:ring-primary"
                    />
                  </th>
                  <th scope="col" className="py-4 px-4">TENDER ID</th>
                  <th scope="col" className="py-4 px-5">TENDER TITLE &amp; CATEGORY</th>
                  <th scope="col" className="py-4 px-4">DEPARTMENT</th>
                  <th scope="col" className="py-4 px-4">BUDGET &amp; VALUE TIER</th>
                  <th scope="col" className="py-4 px-4">BIDDERS &amp; RANGE</th>
                  <th scope="col" className="py-4 px-4">STATUS</th>
                  <th scope="col" className="py-4 px-4">CLOSING DATE</th>
                  <th scope="col" className="py-4 px-5 text-right">ACTION</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-outline-variant/30">
                {filteredTenders.map((t) => {
                  const isExpanded = expandedTenderId === t.tenderId;
                  const isSelected = selectedIds.includes(t.tenderId);

                  return (
                    <React.Fragment key={t.tenderId}>
                      <tr
                        onClick={() => setExpandedTenderId(isExpanded ? null : t.tenderId)}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-blue-50/80 dark:bg-blue-950/60"
                            : "hover:bg-surface-container-low/50"
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-4 px-4 text-center" onClick={(e) => handleToggleSelect(t.tenderId, e)}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded border-outline-variant text-primary focus:ring-primary"
                          />
                        </td>

                        {/* Tender ID */}
                        <td className="py-4 px-4">
                          <Link
                            to={`/tenders/${t.tenderId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-xs hover:underline block"
                          >
                            #TND-{t.tenderId}
                          </Link>
                        </td>

                        {/* Title & Category */}
                        <td className="py-4 px-5 max-w-[280px]">
                          <div className="space-y-0.5">
                            <p className="font-extrabold text-xs text-on-surface line-clamp-1">{t.title}</p>
                            <span className="text-[10px] font-semibold text-on-surface-variant">
                              {t.category} &bull; {t.ward}
                            </span>
                          </div>
                        </td>

                        {/* Department */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-blue-600 text-[18px]">
                              {t.departmentIcon}
                            </span>
                            <span className="text-xs font-semibold text-on-surface truncate max-w-[140px]">
                              {t.departmentName}
                            </span>
                          </div>
                        </td>

                        {/* Budget */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <p className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-xs">
                              ₹{(t.budgetAmount || 0).toLocaleString("en-IN")}
                            </p>
                            <span className="px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[9px] font-bold uppercase">
                              {t.budgetCategory}
                            </span>
                          </div>
                        </td>

                        {/* Bidders Count */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <p className="font-extrabold text-xs text-on-surface">
                              {t.biddersCount > 0 ? `${t.biddersCount} Bids` : "No Bids Yet"}
                            </p>
                            {t.lowestBid > 0 && (
                              <p className="text-[10px] font-mono text-on-surface-variant">
                                Low: ₹{(t.lowestBid / 100000).toFixed(1)}L
                              </p>
                            )}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide ${
                            t.status === TenderUiStatus.PUBLISHED  ? "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300" :
                            t.status === TenderUiStatus.EVALUATING ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300" :
                            t.status === TenderUiStatus.AWARDED    ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300" :
                            "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                          }`}>
                            {t.status}
                          </span>
                        </td>

                        {/* Closing Date */}
                        <td className="py-4 px-4">
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-on-surface">
                              {t.closingDate ? new Date(t.closingDate).toLocaleDateString("en-IN") : "N/A"}
                            </p>
                            {t.daysRemaining > 0 && (
                              <span className={`text-[10px] font-bold block ${t.daysRemaining < 7 ? "text-red-500" : "text-on-surface-variant"}`}>
                                {t.daysRemaining}d remaining
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Contextual Action Button */}
                        <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          {user?.role === UserRole.EXECUTION_PROVIDER ? (
                            t.status === TenderUiStatus.PUBLISHED && !submittedBidIds.includes(t.tenderId) ? (
                              <button
                                type="button"
                                onClick={() => setBiddingTender(t)}
                                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs transition-colors shadow-sm"
                              >
                                <span className="material-symbols-outlined text-[16px]">gavel</span>
                                Submit Bid
                              </button>
                            ) : submittedBidIds.includes(t.tenderId) || t.status === TenderUiStatus.EVALUATING ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 font-extrabold text-xs border border-amber-300 dark:border-amber-800">
                                Bid Submitted
                              </span>
                            ) : (
                              <Link
                                to={`/tenders/${t.tenderId}`}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border border-outline-variant/60 text-primary font-bold text-xs hover:bg-surface-container transition-colors"
                              >
                                {t.status === TenderUiStatus.AWARDED ? "Awarded" : "View Tender"} &rsaquo;
                              </Link>
                            )
                          ) : (
                            <Link
                              to={`/tenders/${t.tenderId}`}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border border-outline-variant/60 text-primary font-bold text-xs hover:bg-surface-container transition-colors"
                            >
                              {t.status === TenderUiStatus.PUBLISHED ? "Review Bids" :
                               t.status === TenderUiStatus.EVALUATING ? "Evaluate" :
                               t.status === TenderUiStatus.AWARDED ? "Award" : "View"}
                              &rsaquo;
                            </Link>
                          )}
                        </td>
                      </tr>

                      {/* ── EXPANDABLE INLINE ACCORDION ────────────────── */}
                      {isExpanded && (
                        <tr className="bg-surface-container-lowest/90 dark:bg-slate-900/90 border-b border-outline-variant/40">
                          <td colSpan={9} className="p-5">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              <div className="space-y-1 md:col-span-2">
                                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">TENDER SCOPE &amp; SPECIFICATIONS</span>
                                <p className="text-body-sm font-semibold text-on-surface leading-relaxed">
                                  "{t.scopeDescription}"
                                </p>
                                <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] text-on-surface-variant font-medium">
                                  <span>Contract Type: <strong className="text-on-surface">{t.contractType}</strong></span>
                                  <span>Procurement Officer: <strong className="text-on-surface">{t.officer}</strong></span>
                                  <span>RFP Document: <strong className="text-blue-600 dark:text-blue-400 font-mono">{t.rfpDocumentName}</strong></span>
                                </div>
                              </div>

                              <div className="bg-surface dark:bg-slate-800 p-4 rounded-2xl border border-outline-variant/60 space-y-3">
                                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">BIDDER PARTICIPATION RANGE</span>
                                <div className="space-y-1">
                                  <div className="flex justify-between text-xs font-bold">
                                    <span>Lowest Bid</span>
                                    <span className="text-emerald-600 font-mono">₹{t.lowestBid.toLocaleString("en-IN")}</span>
                                  </div>
                                  <div className="flex justify-between text-xs font-bold">
                                    <span>Highest Bid</span>
                                    <span className="text-amber-600 font-mono">₹{t.highestBid.toLocaleString("en-IN")}</span>
                                  </div>
                                </div>
                                <Link
                                  to={`/tenders/${t.tenderId}`}
                                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1 shadow-xs"
                                >
                                  Open Full Tender Dossier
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
          {filteredTenders.map((t) => (
            <div
              key={t.tenderId}
              onClick={() => navigate(`/tenders/${t.tenderId}`)}
              className="p-5 rounded-3xl border-2 border-outline-variant/60 bg-surface hover:border-blue-400 transition-all cursor-pointer space-y-4 shadow-sm hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className="font-mono font-extrabold text-blue-600 dark:text-blue-400 text-xs">
                  #TND-{t.tenderId}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  t.status === TenderUiStatus.PUBLISHED ? "bg-blue-100 text-blue-800" :
                  t.status === TenderUiStatus.AWARDED ? "bg-emerald-100 text-emerald-800" :
                  "bg-amber-100 text-amber-900"
                }`}>
                  {t.status}
                </span>
              </div>

              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-on-surface line-clamp-2">{t.title}</h4>
                <p className="text-[10px] text-on-surface-variant font-semibold">{t.departmentName}</p>
              </div>

              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between text-xs">
                <div>
                  <p className="text-[10px] text-on-surface-variant font-bold uppercase">Estimated Budget</p>
                  <p className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                    ₹{(t.budgetAmount || 0).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-on-surface-variant font-bold uppercase">Bidders</p>
                  <p className="font-extrabold text-on-surface">{t.biddersCount} Bids</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-outline-variant/30 text-xs">
                <span className="text-[11px] text-on-surface-variant font-bold">
                  Closing: {new Date(t.closingDate).toLocaleDateString("en-IN")}
                </span>
                <Link
                  to={`/tenders/${t.tenderId}`}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  View Details &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vendor e-Procurement Bid Submission Wizard Modal */}
      <SubmitBidModal
        isOpen={!!biddingTender}
        onClose={() => setBiddingTender(null)}
        tender={biddingTender}
        onBidSubmitted={() => {
          if (biddingTender) {
            setSubmittedBidIds((prev) => [...prev, Number(biddingTender.tenderId)]);
          }
        }}
      />
    </div>
  );
}
