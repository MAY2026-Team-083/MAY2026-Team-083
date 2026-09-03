import { useState, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useTenderDetail } from "../hooks/useTenders";
import { UserRole } from "@/types/enums";
import { TenderUiStatus } from "../types";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/AuthContext";
import { SubmitBidModal } from "../components/SubmitBidModal";

/* ─────────────────────────────────────────────────────────────────────────────
 * Rich Mock Tender Detail Fallback Data
 * ───────────────────────────────────────────────────────────────────────────── */
const DETAILED_MOCK_TENDERS: Record<number, any> = {
  501: {
    tenderId: 501,
    title: "Zone West Smart Grid LED Retrofit & Automated Circuit Control",
    departmentName: "Public Works & Electrical",
    departmentIcon: "lightbulb",
    budgetAmount: 4500000,
    emdAmount: 90000,
    tenderFee: 5000,
    status: TenderUiStatus.PUBLISHED,
    publishDate: "2026-07-01",
    closingDate: "2026-08-15",
    daysRemaining: 16,
    biddersCount: 8,
    lowestBid: 4150000,
    highestBid: 4620000,
    category: "Electrical & Lighting",
    ward: "Ward 174 — HSR Layout",
    officer: "Er. Priya Menon",
    officerEmail: "priya.menon@bbmp.gov.in",
    officerPhone: "+91 98765 43210",
    createdByName: "Harish Bhatia (Senior Administrative Officer)",
    scopeDescription: "Deployment of 4,200 IoT smart LED streetlights, automated transformer sensors, and central control room SCADA dashboard.",
    contractType: "EPC Turnkey Contract",
    fundingSource: "Municipal Capital Fund (FY 2026-27)",
    minTurnover: "₹1,50,00,000 (1.5 Cr)",
    requiredLicense: "BBMP Class I Electrical / Civil Contractor",
    certifications: "ISO 9001:2015, BIS / IS 10322 Compliant",
    durationDays: 180,
  },
  502: {
    tenderId: 502,
    title: "Central Ward Automated Water Pipeline Desalination & Pumping Upgrade",
    departmentName: "Water Supply & Sewerage",
    departmentIcon: "water_drop",
    budgetAmount: 7200000,
    emdAmount: 144000,
    tenderFee: 10000,
    status: TenderUiStatus.EVALUATING,
    publishDate: "2026-06-15",
    closingDate: "2026-07-25",
    daysRemaining: 0,
    biddersCount: 5,
    lowestBid: 6890000,
    highestBid: 7350000,
    category: "Water Infrastructure",
    ward: "Ward 150 — Bellandur",
    officer: "Er. Amit Patil",
    officerEmail: "amit.patil@bwssb.gov.in",
    officerPhone: "+91 98765 43211",
    createdByName: "Suresh Rao (Executive Engineer)",
    scopeDescription: "Installation of 500 KL/hr reverse osmosis filtration unit and replacement of 2.4 km trunk line ductile iron pipes.",
    contractType: "Item Rate Contract",
    fundingSource: "State Urban Development Grant",
    minTurnover: "₹2,50,00,000 (2.5 Cr)",
    requiredLicense: "Class I Hydraulic & Pipe Fitting License",
    certifications: "ISO 14001:2015 Environmental Management",
    durationDays: 240,
  },
};

export function TenderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const numericId = Number(id);
  const { data: apiTender, isLoading } = useTenderDetail(numericId);
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<"overview" | "specs" | "documents" | "bids" | "audit">("overview");
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [hasSubmittedBid, setHasSubmittedBid] = useState(false);

  /* Merge API data with rich details */
  const tender = useMemo(() => {
    if (!apiTender) {
      const fallback = DETAILED_MOCK_TENDERS[numericId] || DETAILED_MOCK_TENDERS[501];
      return fallback ? { ...fallback, tenderId: numericId } : null;
    }
    const fallback = DETAILED_MOCK_TENDERS[numericId] || DETAILED_MOCK_TENDERS[501] || {};
    const at = apiTender as any;
    return {
      ...fallback,
      tenderId: at.tenderId || numericId,
      title: at.title || fallback.title || `Tender Notice #${numericId}`,
      budgetAmount: at.budgetAmount || fallback.budgetAmount || 0,
      status: (at.status as TenderUiStatus) || fallback.status || "PUBLISHED",
      departmentName: at.departmentName || fallback.departmentName || "Municipal Works",
      publishDate: at.publishDate || fallback.publishDate || "Recent",
      closingDate: at.closingDate || fallback.closingDate || "Scheduled",
      createdByName: at.createdByName || fallback.createdByName || "Municipal Officer",
      category: at.category || fallback.category || "Infrastructure",
      ward: at.ward || fallback.ward || "Municipal Ward",
      biddersCount: at.biddersCount ?? fallback.biddersCount ?? 0,
      scopeDescription: at.description || fallback.scopeDescription || `Procurement notice for ${at.title || "Tender"}`,
    };
  }, [apiTender, numericId]);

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

  if (!tender) {
    return (
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-16 text-center max-w-2xl mx-auto my-12 space-y-4">
        <span className="material-symbols-outlined text-[56px] text-on-surface-variant/40">gavel</span>
        <h2 className="text-xl font-black text-on-surface">Tender Notice Not Found</h2>
        <p className="text-xs text-on-surface-variant">
          The requested tender dossier <strong className="font-mono">#TND-{numericId}</strong> does not exist or has been archived.
        </p>
        <Link to="/tenders">
          <Button variant="primary" size="md" className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl px-5">
            &larr; Back to Tenders Portal
          </Button>
        </Link>
      </div>
    );
  }

  const isClosed = tender.status === TenderUiStatus.CLOSED || tender.status === TenderUiStatus.AWARDED;

  return (
    <div className="space-y-6 pb-20 font-sans text-on-surface max-w-7xl mx-auto w-full">
      {/* ── 1. Navigation Breadcrumb ───────────────────────────────────────── */}
      <nav className="flex items-center gap-2 text-xs font-bold text-on-surface-variant">
        <Link to="/tenders" className="hover:text-primary transition-colors flex items-center gap-1">
          <span className="material-symbols-outlined text-[16px]">gavel</span>
          e-Procurement Tenders
        </Link>
        <span>&rsaquo;</span>
        <span className="font-mono text-blue-600 dark:text-blue-400">#TND-{tender.tenderId}</span>
      </nav>

      {/* ── 2. Hero Header Section ───────────────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-outline-variant/30 pb-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-mono font-extrabold text-xs border border-blue-300 dark:border-blue-800">
                #TND-{tender.tenderId}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                tender.status === TenderUiStatus.PUBLISHED  ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300" :
                tender.status === TenderUiStatus.EVALUATING ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300" :
                tender.status === TenderUiStatus.AWARDED    ? "bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300" :
                "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              }`}>
                {tender.status}
              </span>
              <span className="text-xs font-bold text-on-surface-variant flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">domain</span>
                {tender.departmentName}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight leading-tight">
              {tender.title}
            </h1>

            <p className="text-xs font-medium text-on-surface-variant flex flex-wrap items-center gap-4">
              <span>Jurisdiction: <strong className="text-on-surface">{tender.ward}</strong></span>
              <span>Published by: <strong className="text-on-surface">{tender.createdByName}</strong></span>
              <span>Contract: <strong className="text-on-surface">{tender.contractType}</strong></span>
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toast.success("Downloading Official RFP Document PDF...")}
              className="px-4 py-2 rounded-xl border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container-low flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
              Download RFP PDF
            </button>
            <button
              type="button"
              onClick={() => toast.info("Public Tender URL copied to clipboard")}
              className="px-3.5 py-2 rounded-xl border border-outline-variant/60 text-on-surface font-bold text-xs hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]">share</span>
            </button>
          </div>
        </div>

        {/* ── 3. Procurement Workflow Stages ─────────────────────────────── */}
        <div className="space-y-2 pt-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
            OFFICIAL E-PROCUREMENT STAGE WORKFLOW
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5 text-xs font-extrabold">
            {[
              { stage: "Draft", active: false, done: true },
              { stage: "Published", active: tender.status === TenderUiStatus.PUBLISHED, done: true },
              { stage: "Clarification", active: false, done: true },
              { stage: "Bid Submission", active: tender.status === TenderUiStatus.PUBLISHED, done: true },
              { stage: "Evaluation", active: tender.status === TenderUiStatus.EVALUATING, done: tender.status === TenderUiStatus.AWARDED },
              { stage: "Awarded", active: tender.status === TenderUiStatus.AWARDED, done: tender.status === TenderUiStatus.AWARDED },
              { stage: "Contract Signed", active: false, done: false },
              { stage: "Closed", active: tender.status === TenderUiStatus.CLOSED, done: false },
            ].map((step, idx) => (
              <div
                key={step.stage}
                className={`p-2 rounded-xl text-center border transition-all ${
                  step.active
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs scale-105"
                    : step.done
                    ? "bg-blue-50/80 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-300 dark:border-blue-800"
                    : "bg-surface-container-low text-on-surface-variant/60 border-outline-variant/40"
                }`}
              >
                <p className="text-[9px] opacity-75 font-mono">0{idx + 1}</p>
                <p className="text-[10px] font-black truncate">{step.stage}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 4. Key Procurement Metrics Cards ─────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Budget */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">ESTIMATED BUDGET</span>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono truncate">
            ₹{(tender.budgetAmount || 0).toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-bold text-on-surface-variant">Approved Outlay</span>
        </div>

        {/* EMD Deposit */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">EMD DEPOSIT (2%)</span>
          <p className="text-lg font-black text-on-surface font-mono">
            ₹{(tender.emdAmount || 90000).toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-bold text-on-surface-variant">Earnest Money</span>
        </div>

        {/* Processing Fee */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">TENDER FEE</span>
          <p className="text-lg font-black text-on-surface font-mono">
            ₹{(tender.tenderFee || 5000).toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] font-bold text-on-surface-variant">Non-refundable</span>
        </div>

        {/* Duration */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">DURATION</span>
          <p className="text-lg font-black text-on-surface">{tender.durationDays} Days</p>
          <span className="text-[10px] font-bold text-on-surface-variant">Contract Period</span>
        </div>

        {/* Bid Proposals */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">SUBMITTED BIDS</span>
          <p className="text-xl font-black text-blue-600 dark:text-blue-400">{tender.biddersCount} Proposals</p>
          <span className="text-[10px] font-bold text-blue-600">Active Bidders</span>
        </div>

        {/* Closing Countdown */}
        <div className="p-4 rounded-2xl bg-surface border border-outline-variant/60 space-y-1">
          <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">CLOSING DEADLINE</span>
          <p className={`text-lg font-black ${tender.daysRemaining < 7 && !isClosed ? "text-red-500 animate-pulse" : "text-on-surface"}`}>
            {isClosed ? "Bidding Closed" : `${tender.daysRemaining} Days Left`}
          </p>
          <span className="text-[10px] font-bold text-on-surface-variant">
            {tender.closingDate ? new Date(tender.closingDate).toLocaleDateString("en-IN") : "N/A"}
          </span>
        </div>
      </div>

      {/* ── 5. Main 2-Column Desktop Grid Layout (70% / 30%) ─────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ════════════════════ LEFT WORKSPACE (col-span-7) ════════════════════ */}
        <div className="lg:col-span-7 space-y-6">
          {/* Navigation Tabs Bar */}
          <div className="flex items-center gap-2 border-b border-outline-variant/40 pb-2 overflow-x-auto no-scrollbar text-xs font-extrabold">
            {[
              { key: "overview", label: "Project Scope & Objectives", icon: "description" },
              { key: "specs", label: "Technical Specs", icon: "engineering" },
              { key: "documents", label: "Tender Dossier & Downloads", icon: "folder_open" },
              { key: "bids", label: "Bidder Analytics", icon: "bar_chart" },
              { key: "audit", label: "Procurement Audit Log", icon: "history" },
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

          {/* TAB 1: PROJECT OVERVIEW & SCOPE */}
          {activeTab === "overview" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 animate-fade-in">
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                  <span className="material-symbols-outlined text-blue-600 text-[20px]">assignment</span>
                  Official Procurement Scope Statement
                </h3>
                <p className="text-body-sm text-on-surface leading-relaxed font-medium">
                  {tender.scopeDescription}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1.5">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">PROJECT OBJECTIVES</span>
                  <ul className="space-y-1 text-on-surface font-semibold list-disc list-inside">
                    <li>Reduce municipal grid power consumption by 35%</li>
                    <li>Automate night-time lighting schedule via SCADA</li>
                    <li>Ensure zero dark zones on arterial road corridors</li>
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1.5">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">CITIZEN &amp; CIVIC IMPACT</span>
                  <ul className="space-y-1 text-on-surface font-semibold list-disc list-inside">
                    <li>Improved pedestrian safety &amp; CCTV coverage</li>
                    <li>24/7 automated fault reporting via IoT sensors</li>
                    <li>Enhanced road visibility during monsoon rain</li>
                  </ul>
                </div>
              </div>

              {/* Financial & Authority Details */}
              <div className="p-5 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-3">
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                  FINANCIAL &amp; ADMINISTRATIVE SANCTION
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-bold">
                  <div>
                    <p className="text-[10px] text-on-surface-variant font-bold">Funding Source</p>
                    <p className="text-on-surface">{tender.fundingSource}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-on-surface-variant font-bold">Minimum Turnover</p>
                    <p className="text-on-surface font-mono">{tender.minTurnover}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-on-surface-variant font-bold">Approval Authority</p>
                    <p className="text-on-surface">City Works Committee</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TECHNICAL SPECIFICATIONS */}
          {activeTab === "specs" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 animate-fade-in">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">engineering</span>
                Engineering Standards &amp; Material Guidelines
              </h3>

              <div className="space-y-4 text-xs font-medium">
                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <p className="font-extrabold text-on-surface text-xs">1. Material &amp; Fixture Specifications</p>
                  <p className="text-on-surface-variant leading-relaxed">
                    All installed LED luminaire units must strictly comply with BIS / IS 10322 specifications. Drivers must feature 10kV surge protection and die-cast aluminum heat sinks.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <p className="font-extrabold text-on-surface text-xs">2. Safety &amp; Traffic Diversion Directives</p>
                  <p className="text-on-surface-variant leading-relaxed">
                    Execution teams must deploy reflective traffic cones, LED illuminated warning signboards, and high-visibility safety vests during night operations.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <p className="font-extrabold text-on-surface text-xs">3. Environmental &amp; Waste Disposal</p>
                  <p className="text-on-surface-variant leading-relaxed">
                    Dismantled sodium bulbs and mercury ballasts must be safely handed over to municipal e-waste recycling depots within 48 hours.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: DOCUMENTS & DOWNLOADS */}
          {activeTab === "documents" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4 animate-fade-in">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">folder_open</span>
                Official Procurement Documents &amp; RFP Attachments
              </h3>

              <div className="space-y-3">
                {[
                  { name: "RFP_SmartGrid_LED_ZoneWest.pdf", type: "Official RFP Dossier", size: "4.8 MB", date: "Jul 1, 2026" },
                  { name: "BOQ_Bill_of_Quantities_LED.xlsx", type: "Bill of Quantities (BOQ)", size: "1.2 MB", date: "Jul 1, 2026" },
                  { name: "Zone_West_Corridor_Map.pdf", type: "GIS Corridor Map", size: "8.5 MB", date: "Jul 2, 2026" },
                  { name: "Technical_Specifications_IS10322.pdf", type: "Technical Specifications", size: "2.1 MB", date: "Jul 1, 2026" },
                ].map((file) => (
                  <div key={file.name} className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between gap-3 hover:border-blue-300 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold shrink-0">
                        <span className="material-symbols-outlined text-[20px]">description</span>
                      </div>
                      <div>
                        <p className="font-extrabold text-xs text-on-surface font-mono">{file.name}</p>
                        <p className="text-[10px] text-on-surface-variant font-semibold">{file.type} &bull; {file.size} &bull; Uploaded {file.date}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toast.success(`Downloading ${file.name}...`)}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shrink-0 flex items-center gap-1 shadow-xs"
                    >
                      <span className="material-symbols-outlined text-[16px]">download</span>
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: BIDDER ANALYTICS */}
          {activeTab === "bids" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 animate-fade-in">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">bar_chart</span>
                Contractor Bidding &amp; Financial Analytics
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
                <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 space-y-1">
                  <span className="text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300 uppercase">LOWEST BID (L1)</span>
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
                    ₹{tender.lowestBid.toLocaleString("en-IN")}
                  </p>
                  <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">Electra Corp Ltd</span>
                </div>

                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase">HIGHEST BID (H1)</span>
                  <p className="text-lg font-black text-on-surface font-mono">
                    ₹{tender.highestBid.toLocaleString("en-IN")}
                  </p>
                  <span className="text-[10px] font-bold text-on-surface-variant">Apex Infra Tech</span>
                </div>

                <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase">BIDDER PARTICIPATION</span>
                  <p className="text-lg font-black text-blue-600 font-mono">{tender.biddersCount} Proposals</p>
                  <span className="text-[10px] font-bold text-blue-600">High Bidding Density</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: AUDIT LOG */}
          {activeTab === "audit" && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 animate-fade-in">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-3">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">history</span>
                Procurement Lifecycle Audit Activity
              </h3>

              <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-outline-variant/40">
                {[
                  { title: "Tender Published on e-Procurement Portal", by: "Harish Bhatia", time: "Jul 1, 2026, 10:00 AM", icon: "campaign", color: "bg-blue-600" },
                  { title: "Pre-Bid Clarification Meeting Conducted", by: "Er. Priya Menon", time: "Jul 10, 2026, 02:30 PM", icon: "forum", color: "bg-purple-600" },
                  { title: "Technical Bid Opening Phase Started", by: "Evaluation Committee", time: "Jul 26, 2026, 11:00 AM", icon: "rate_review", color: "bg-amber-500" },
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
          {/* Quick Action Operations Card */}
          <div className="bg-surface rounded-3xl border-2 border-blue-500/40 p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-black text-on-surface pb-3 border-b border-outline-variant/30 flex items-center justify-between">
              <span>Procurement Operations Control</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            </h3>
            <div className="space-y-2">
              {user?.role === UserRole.EXECUTION_PROVIDER ? (
                hasSubmittedBid || tender.status === TenderUiStatus.EVALUATING ? (
                  <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-center space-y-1">
                    <span className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 tracking-wider flex items-center justify-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">task_alt</span>
                      BID PROPOSAL SUBMITTED
                    </span>
                    <p className="text-xs font-bold text-on-surface">Under Evaluation Committee Audit</p>
                  </div>
                ) : tender.status === TenderUiStatus.PUBLISHED ? (
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => setIsBidModalOpen(true)}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 shadow-md flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">gavel</span>
                    Submit Bid / Proposal
                  </Button>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-center space-y-1">
                    <span className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300 tracking-wider">
                      CONTRACT AWARDED TO ELECTRA CORP
                    </span>
                    <p className="text-xs font-bold text-on-surface">Execution Work Order Pending</p>
                  </div>
                )
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => navigate("/projects")}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">add_task</span>
                  Initiate Project from Tender
                </Button>
              )}

              <button
                type="button"
                onClick={() => toast.info("Opening Tender Evaluation Desk...")}
                className="w-full py-2.5 rounded-xl border border-outline-variant/60 text-xs font-extrabold text-on-surface hover:bg-surface-container-low transition-colors flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">rate_review</span>
                Review Submitted Bids ({tender.biddersCount})
              </button>
            </div>
          </div>

          {/* Nodal Procurement Officer Card */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-extrabold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/30 pb-3">
              NODAL PROCUREMENT OFFICER
            </h3>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-black text-sm flex items-center justify-center shadow-md shrink-0">
                PM
              </div>
              <div>
                <p className="font-extrabold text-sm text-on-surface">{tender.officer}</p>
                <p className="text-[11px] text-on-surface-variant font-semibold">{tender.departmentName}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-1 text-xs font-bold">
              <p className="text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-blue-600">mail</span>
                {tender.officerEmail}
              </p>
              <p className="text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-blue-600">call</span>
                {tender.officerPhone}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* e-Procurement Bid Submission Modal */}
      <SubmitBidModal
        isOpen={isBidModalOpen}
        onClose={() => setIsBidModalOpen(false)}
        tender={tender}
        onBidSubmitted={() => setHasSubmittedBid(true)}
      />
    </div>
  );
}
