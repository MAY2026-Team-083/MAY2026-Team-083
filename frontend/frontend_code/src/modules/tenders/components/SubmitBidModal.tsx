import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useProjects } from "@/modules/projects/hooks/useProjects";

interface SubmitBidModalProps {
  isOpen: boolean;
  onClose: () => void;
  tender: {
    tenderId: number | string;
    title: string;
    departmentName?: string;
    budgetAmount?: number;
    closingDate?: string;
  } | null;
  onBidSubmitted?: (bidReceipt: any) => void;
}

interface ProjectRecord {
  id: number;
  name: string;
  client: string;
  year: string;
  value: string;
}

interface TeamMember {
  id: number;
  role: string;
  name: string;
  experience: string;
  certification: string;
}

interface UploadedDoc {
  id: string;
  label: string;
  fileName: string;
  size: string;
  progress: number;
  required: boolean;
}

export const SubmitBidModal: React.FC<SubmitBidModalProps> = ({
  isOpen,
  onClose,
  tender,
  onBidSubmitted,
}) => {
  const { data: dbProjects } = useProjects();
  const rawPrjs = Array.isArray(dbProjects) ? dbProjects : (dbProjects as any)?.data ?? [];

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState<any | null>(null);

  // SECTION 1: Company Info (Prefilled)
  const [companyName]   = useState("Electra Corp Ltd");
  const [vendorId]      = useState("VND-2026-8842");
  const [gstNumber]     = useState("29AABCE1438N1Z5");
  const [panNumber]     = useState("AABCE1438N");
  const [contactName]   = useState("Rajesh Sharma");
  const [designation]   = useState("Chief Managing Director");
  const [email]         = useState("rajesh.sharma@electracorp.in");
  const [mobile]        = useState("+91 98765 43210");
  const [officeAddress] = useState("Electra Towers, Plot 42, HSR Sector 6, Bengaluru - 560102");

  // SECTION 2: Bid Information
  const [quotedAmount, setQuotedAmount]   = useState(tender?.budgetAmount ? String(Math.round(tender.budgetAmount * 0.95)) : "4250000");
  const [durationValue, setDurationValue] = useState("180");
  const [durationUnit, setDurationUnit]   = useState("Days");
  const [bidValidity, setBidValidity]     = useState("90");
  const [proposedStart, setProposedStart] = useState("2026-09-01");

  // SECTION 3: Technical Proposal
  const [methodology, setMethodology] = useState(
    "Deploying 3 dedicated electrical field squads equipped with SCADA IoT transponder diagnostics, heavy-duty bucket lifts, and ISO 9001 quality assurance processes."
  );

  // SECTION 4: Previous Projects
  const [projects, setProjects] = useState<ProjectRecord[]>([]);

  useEffect(() => {
    if (rawPrjs && rawPrjs.length > 0 && projects.length === 0) {
      const mapped = rawPrjs.slice(0, 3).map((p: any, idx: number) => ({
        id: p.projectId || p.id || (idx + 1),
        name: p.projectName || p.name || `Project #${p.projectId || (idx + 1)}`,
        client: p.departmentName || "Municipal Board",
        year: "2025",
        value: `₹${((p.budgetAmount || 4500000) / 100000).toFixed(1)} Lakhs`,
      }));
      setProjects(mapped);
    }
  }, [rawPrjs]);
  
  const [newPrjName, setNewPrjName]   = useState("");
  const [newPrjClient, setNewPrjClient] = useState("");
  const [newPrjValue, setNewPrjValue]   = useState("");

  // SECTION 5: Team Details
  const [teamMembers] = useState<TeamMember[]>([
    { id: 1, role: "Nodal Project Manager", name: "Er. Vikramaditya Rao", experience: "12 Years", certification: "PMP, Class I Engineer" },
    { id: 2, role: "Lead Site Engineer", name: "Sunil Hegde", experience: "8 Years", certification: "BE Electrical, Safety Certified" },
    { id: 3, role: "EHS Safety Officer", name: "Priya Nair", experience: "6 Years", certification: "NEBOSH IGC Certified" },
  ]);

  // SECTION 6: Document Uploads
  const [docs] = useState<UploadedDoc[]>([
    { id: "tech_proposal", label: "Technical Proposal PDF", fileName: "ElectraCorp_Technical_RFP.pdf", size: "4.2 MB", progress: 100, required: true },
    { id: "fin_proposal", label: "Financial Proposal & BOQ Sheet", fileName: "ElectraCorp_Financial_BOQ.xlsx", size: "1.8 MB", progress: 100, required: true },
    { id: "gst_cert", label: "GST & Registration Certificates", fileName: "GST_Class1_License_Dossier.pdf", size: "2.5 MB", progress: 100, required: true },
    { id: "emd_receipt", label: "EMD Payment Deposit Receipt", fileName: "Bank_EMD_Challan_994821.pdf", size: "850 KB", progress: 100, required: true },
  ]);

  // SECTION 7 & 8: Declarations & Digital Signature
  const [declGenuine, setDeclGenuine]       = useState(true);
  const [declRules, setDeclRules]           = useState(true);
  const [declTerms, setDeclTerms]           = useState(true);
  const [digitalSignature, setDigitalSignature] = useState("");

  // Auto-Save Draft Simulation
  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => {
      // Autosave notification silently
    }, 30000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen || !tender) return null;

  const isSigValid = digitalSignature.trim().toUpperCase() === "I AGREE" || digitalSignature.trim().toUpperCase() === companyName.toUpperCase();
  const canSubmit = declGenuine && declRules && declTerms && isSigValid && Number(quotedAmount) > 0;

  const handleAddProject = () => {
    if (!newPrjName.trim()) return;
    setProjects([
      ...projects,
      { id: Date.now(), name: newPrjName, client: newPrjClient || "Municipal Corp", year: "2025", value: newPrjValue || "₹30.0 Lakhs" },
    ]);
    setNewPrjName("");
    setNewPrjClient("");
    setNewPrjValue("");
    toast.success("Previous project added to bid profile");
  };

  const handleSaveDraft = () => {
    toast.success("Bid proposal draft saved to local session");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) {
      toast.error("Please complete all required fields and type 'I AGREE' to confirm digital signature.");
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      const receipt = {
        bidId: `BID-2026-00${Math.floor(100 + Math.random() * 900)}`,
        tenderId: tender.tenderId,
        tenderTitle: tender.title,
        companyName,
        quotedAmount: Number(quotedAmount),
        submissionTime: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
        status: "Submitted",
      };
      setSubmittedReceipt(receipt);
      if (onBidSubmitted) onBidSubmitted(receipt);
      toast.success(`Bid Proposal #${receipt.bidId} Submitted Successfully!`);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-surface rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-outline-variant/60 text-on-surface overflow-hidden animate-scale-in">
        {/* Modal Header */}
        <div className="p-6 border-b border-outline-variant/30 space-y-2 bg-surface-container-low/70">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold shadow-md">
                <span className="material-symbols-outlined text-[22px]">gavel</span>
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-on-surface">
                  e-Procurement Bid Submission Portal
                </h2>
                <p className="text-xs text-on-surface-variant font-medium">
                  Official Contractor Proposal &bull; Tender Reference: <strong className="font-mono text-blue-600 dark:text-blue-400">#TND-{tender.tenderId}</strong>
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-on-surface text-2xl p-1">
              &times;
            </button>
          </div>
        </div>

        {/* ── SUCCESS RECEIPT SCREEN ─────────────────────────────────────── */}
        {submittedReceipt ? (
          <div className="p-8 text-center space-y-6 overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-3xl shadow-lg animate-bounce">
              <span className="material-symbols-outlined text-[36px]">check_circle</span>
            </div>

            <div className="space-y-1">
              <h3 className="text-2xl font-black text-on-surface">Bid Proposal Submitted Successfully!</h3>
              <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                Your proposal has been cryptographically signed and submitted to the Municipal e-Procurement Evaluation Desk.
              </p>
            </div>

            <div className="max-w-md mx-auto p-5 rounded-3xl bg-surface-container-low border border-outline-variant/60 text-left space-y-3 text-xs font-semibold">
              <div className="flex justify-between border-b border-outline-variant/30 pb-2">
                <span className="text-on-surface-variant uppercase text-[10px] font-extrabold">BID RECEIPT ID</span>
                <span className="font-mono font-black text-blue-600 dark:text-blue-400">{submittedReceipt.bidId}</span>
              </div>

              <div className="flex justify-between border-b border-outline-variant/30 pb-2">
                <span className="text-on-surface-variant uppercase text-[10px] font-extrabold">TENDER REFERENCE</span>
                <span className="font-mono text-on-surface">#TND-{submittedReceipt.tenderId}</span>
              </div>

              <div className="flex justify-between border-b border-outline-variant/30 pb-2">
                <span className="text-on-surface-variant uppercase text-[10px] font-extrabold">QUOTED AMOUNT</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-extrabold">
                  ₹{submittedReceipt.quotedAmount.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="flex justify-between border-b border-outline-variant/30 pb-2">
                <span className="text-on-surface-variant uppercase text-[10px] font-extrabold">BIDDER COMPANY</span>
                <span className="text-on-surface font-extrabold">{submittedReceipt.companyName}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-on-surface-variant uppercase text-[10px] font-extrabold">TIMESTAMP</span>
                <span className="text-on-surface font-mono text-[11px]">{submittedReceipt.submissionTime}</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => toast.info("Downloading official e-Procurement Bid Receipt PDF...")}
                className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-11 px-5 flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                Download Receipt PDF
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={onClose}
                className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-11 px-6 shadow-md"
              >
                Go to My Bids
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Stepper Header Bar */}
            <div className="bg-surface-container-lowest border-b border-outline-variant/30 px-6 py-3 flex items-center justify-between text-xs font-extrabold overflow-x-auto no-scrollbar">
              {[
                { step: 1, label: "Company" },
                { step: 2, label: "Financials" },
                { step: 3, label: "Technical & Experience" },
                { step: 4, label: "Documents" },
                { step: 5, label: "Review & Submit" },
              ].map((s) => (
                <div
                  key={s.step}
                  onClick={() => setCurrentStep(s.step)}
                  className={`flex items-center gap-2 cursor-pointer transition-all ${
                    currentStep === s.step
                      ? "text-blue-600 dark:text-blue-400 font-black"
                      : currentStep > s.step
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-on-surface-variant/60"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black ${
                      currentStep === s.step
                        ? "bg-blue-600 text-white shadow-xs"
                        : currentStep > s.step
                        ? "bg-emerald-600 text-white"
                        : "bg-surface-container-low text-on-surface-variant"
                    }`}
                  >
                    {currentStep > s.step ? "✓" : s.step}
                  </span>
                  <span>{s.label}</span>
                  {s.step < 5 && <span className="text-outline-variant/60 ml-2">&rsaquo;</span>}
                </div>
              ))}
            </div>

            {/* Form Step Body */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* STEP 1: COMPANY INFORMATION */}
              {currentStep === 1 && (
                <div className="space-y-4 animate-fade-in text-xs font-bold">
                  <h3 className="text-sm font-black text-on-surface border-b border-outline-variant/30 pb-2">
                    Contractor Dossier &amp; Registration Details
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">COMPANY NAME</label>
                      <input type="text" readOnly value={companyName} className="w-full px-3.5 h-10 bg-surface-container-low/70 border border-outline-variant/40 rounded-xl text-on-surface cursor-not-allowed" />
                    </div>

                    <div>
                      <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">VENDOR REGISTRATION ID</label>
                      <input type="text" readOnly value={vendorId} className="w-full px-3.5 h-10 bg-surface-container-low/70 border border-outline-variant/40 rounded-xl text-on-surface font-mono cursor-not-allowed" />
                    </div>

                    <div>
                      <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">GST NUMBER</label>
                      <input type="text" readOnly value={gstNumber} className="w-full px-3.5 h-10 bg-surface-container-low/70 border border-outline-variant/40 rounded-xl text-on-surface font-mono cursor-not-allowed" />
                    </div>

                    <div>
                      <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">PAN NUMBER</label>
                      <input type="text" readOnly value={panNumber} className="w-full px-3.5 h-10 bg-surface-container-low/70 border border-outline-variant/40 rounded-xl text-on-surface font-mono cursor-not-allowed" />
                    </div>

                    <div>
                      <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">CONTACT PERSON</label>
                      <input type="text" readOnly value={`${contactName} (${designation})`} className="w-full px-3.5 h-10 bg-surface-container-low/70 border border-outline-variant/40 rounded-xl text-on-surface cursor-not-allowed" />
                    </div>

                    <div>
                      <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">REGISTERED EMAIL &amp; MOBILE</label>
                      <input type="text" readOnly value={`${email} | ${mobile}`} className="w-full px-3.5 h-10 bg-surface-container-low/70 border border-outline-variant/40 rounded-xl text-on-surface cursor-not-allowed" />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">OFFICE ADDRESS</label>
                      <input type="text" readOnly value={officeAddress} className="w-full px-3.5 h-10 bg-surface-container-low/70 border border-outline-variant/40 rounded-xl text-on-surface cursor-not-allowed" />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: FINANCIAL PROPOSAL & BID INFO */}
              {currentStep === 2 && (
                <div className="space-y-4 animate-fade-in text-xs font-bold">
                  <h3 className="text-sm font-black text-on-surface border-b border-outline-variant/30 pb-2">
                    Financial Bid Quote &amp; Execution Timeline
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2 p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-1">
                      <span className="text-[10px] font-extrabold uppercase text-blue-600 dark:text-blue-400 tracking-wider">OFFICIAL TENDER ESTIMATE</span>
                      <p className="text-lg font-black text-on-surface font-mono">₹{(tender.budgetAmount || 0).toLocaleString("en-IN")}</p>
                    </div>

                    <div>
                      <label htmlFor="quoted-amt" className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">
                        QUOTED BID AMOUNT (₹) <span className="text-error">*</span>
                      </label>
                      <input
                        id="quoted-amt"
                        type="number"
                        required
                        value={quotedAmount}
                        onChange={(e) => setQuotedAmount(e.target.value)}
                        className="w-full px-4 h-11 text-base font-black font-mono bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                        Formatted: ₹{(Number(quotedAmount) || 0).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div>
                      <label htmlFor="duration-val" className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">
                        COMPLETION DURATION <span className="text-error">*</span>
                      </label>
                      <div className="flex gap-2">
                        <input
                          id="duration-val"
                          type="number"
                          value={durationValue}
                          onChange={(e) => setDurationValue(e.target.value)}
                          className="w-full px-3.5 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                        />
                        <select
                          value={durationUnit}
                          onChange={(e) => setDurationUnit(e.target.value)}
                          className="px-3 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-xs font-bold text-on-surface"
                        >
                          <option value="Days">Days</option>
                          <option value="Weeks">Weeks</option>
                          <option value="Months">Months</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="bid-validity" className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">
                        BID VALIDITY PERIOD
                      </label>
                      <select
                        id="bid-validity"
                        value={bidValidity}
                        onChange={(e) => setBidValidity(e.target.value)}
                        className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-xs font-bold text-on-surface"
                      >
                        <option value="30">30 Days</option>
                        <option value="60">60 Days</option>
                        <option value="90">90 Days (Standard)</option>
                        <option value="120">120 Days</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="start-date" className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">
                        PROPOSED START DATE
                      </label>
                      <input
                        id="start-date"
                        type="date"
                        value={proposedStart}
                        onChange={(e) => setProposedStart(e.target.value)}
                        className="w-full px-3.5 h-11 bg-surface-container-low border border-outline-variant/60 rounded-2xl text-xs font-bold text-on-surface"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: TECHNICAL & EXPERIENCE */}
              {currentStep === 3 && (
                <div className="space-y-5 animate-fade-in text-xs font-bold">
                  <h3 className="text-sm font-black text-on-surface border-b border-outline-variant/30 pb-2">
                    Technical Methodology, Equipment &amp; Team Roster
                  </h3>

                  <div>
                    <label htmlFor="method-desc" className="text-[10px] text-on-surface-variant uppercase tracking-wider block mb-1">
                      EXECUTION METHODOLOGY &amp; SAFETY PLAN <span className="text-error">*</span>
                    </label>
                    <textarea
                      id="method-desc"
                      rows={3}
                      value={methodology}
                      onChange={(e) => setMethodology(e.target.value)}
                      className="w-full p-3.5 text-xs font-medium bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface"
                    />
                  </div>

                  {/* Previous Projects Adder */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-on-surface-variant uppercase tracking-wider">PREVIOUS SIMILAR MUNICIPAL PROJECTS</span>
                    </div>

                    <div className="space-y-2">
                      {projects.map((p) => (
                        <div key={p.id} className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-extrabold text-on-surface">{p.name}</p>
                            <p className="text-[10px] text-on-surface-variant font-medium">{p.client} &bull; {p.year}</p>
                          </div>
                          <span className="font-mono text-emerald-600 dark:text-emerald-400 font-extrabold">{p.value}</span>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      <input type="text" placeholder="Project Name" value={newPrjName} onChange={(e) => setNewPrjName(e.target.value)} className="px-3 h-10 bg-surface-container-low border border-outline-variant/50 rounded-xl text-xs" />
                      <input type="text" placeholder="Client Name" value={newPrjClient} onChange={(e) => setNewPrjClient(e.target.value)} className="px-3 h-10 bg-surface-container-low border border-outline-variant/50 rounded-xl text-xs" />
                      <div className="flex gap-2">
                        <input type="text" placeholder="Value (e.g. ₹30L)" value={newPrjValue} onChange={(e) => setNewPrjValue(e.target.value)} className="px-3 h-10 bg-surface-container-low border border-outline-variant/50 rounded-xl text-xs w-full" />
                        <button type="button" onClick={handleAddProject} className="px-3 rounded-xl bg-blue-600 text-white text-xs font-bold shrink-0">+</button>
                      </div>
                    </div>
                  </div>

                  {/* Team Details Table */}
                  <div className="space-y-2">
                    <span className="text-[10px] text-on-surface-variant uppercase tracking-wider">DEPLOYED KEY TECHNICAL TEAM</span>
                    <div className="overflow-x-auto rounded-2xl border border-outline-variant/40">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-surface-container-low text-[10px] uppercase tracking-wider font-extrabold text-on-surface-variant">
                          <tr>
                            <th className="p-2.5">Role</th>
                            <th className="p-2.5">Key Personnel</th>
                            <th className="p-2.5">Exp</th>
                            <th className="p-2.5">Certification</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant/30 font-semibold">
                          {teamMembers.map((m) => (
                            <tr key={m.id}>
                              <td className="p-2.5 font-bold text-on-surface">{m.role}</td>
                              <td className="p-2.5">{m.name}</td>
                              <td className="p-2.5 font-mono">{m.experience}</td>
                              <td className="p-2.5 text-blue-600 dark:text-blue-400 font-mono text-[11px]">{m.certification}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: DOCUMENT UPLOADS */}
              {currentStep === 4 && (
                <div className="space-y-4 animate-fade-in text-xs font-bold">
                  <h3 className="text-sm font-black text-on-surface border-b border-outline-variant/30 pb-2">
                    Required e-Procurement Dossier Uploads
                  </h3>

                  <div className="space-y-3">
                    {docs.map((d) => (
                      <div key={d.id} className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-between gap-4">
                        <div className="space-y-1">
                          <p className="font-extrabold text-on-surface flex items-center gap-2">
                            <span className="material-symbols-outlined text-blue-600 text-[18px]">file_present</span>
                            {d.label}
                          </p>
                          <p className="text-[11px] text-on-surface-variant font-mono">{d.fileName} &bull; {d.size}</p>
                        </div>
                        <span className="px-3 py-1 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-black border border-emerald-300 dark:border-emerald-800 shrink-0">
                          Uploaded 100%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 5: REVIEW & DIGITAL CONFIRMATION */}
              {currentStep === 5 && (
                <div className="space-y-5 animate-fade-in text-xs font-bold">
                  <h3 className="text-sm font-black text-on-surface border-b border-outline-variant/30 pb-2">
                    Declarations &amp; Cryptographic Digital Confirmation
                  </h3>

                  <div className="space-y-2.5 p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50">
                    {[
                      { id: "gen", label: "I confirm all submitted documents, BOQ quotes, and licenses are genuine and legally valid.", state: declGenuine, set: setDeclGenuine },
                      { id: "rul", label: "I agree to comply with municipal procurement laws and execution SLAs.", state: declRules, set: setDeclRules },
                      { id: "trm", label: "I understand that false information will result in forfeiture of EMD and blacklisting.", state: declTerms, set: setDeclTerms },
                    ].map((item) => (
                      <label key={item.id} className="flex items-start gap-2.5 cursor-pointer text-[11px] font-medium text-on-surface">
                        <input
                          type="checkbox"
                          checked={item.state}
                          onChange={(e) => item.set(e.target.checked)}
                          className="mt-0.5 rounded border-outline-variant text-primary focus:ring-primary"
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>

                  <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-2">
                    <label htmlFor="digital-sig" className="text-[10px] font-extrabold uppercase text-blue-600 dark:text-blue-400 tracking-wider block">
                      DIGITAL SIGNATURE CONFIRMATION
                    </label>
                    <p className="text-[11px] text-on-surface-variant font-medium">
                      Type <strong className="text-on-surface">"I AGREE"</strong> or company name <strong className="text-on-surface">"{companyName}"</strong> below to enable bid submission:
                    </p>
                    <input
                      id="digital-sig"
                      type="text"
                      value={digitalSignature}
                      onChange={(e) => setDigitalSignature(e.target.value)}
                      placeholder="Type 'I AGREE' here..."
                      className="w-full px-4 h-11 text-xs font-bold font-mono bg-surface border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              )}

              {/* Navigation Actions Footer */}
              <div className="pt-4 border-t border-outline-variant/30 flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={handleSaveDraft}
                  className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-4"
                >
                  Save Draft
                </Button>

                <div className="flex items-center gap-2">
                  {currentStep > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      onClick={() => setCurrentStep(currentStep - 1)}
                      className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-4"
                    >
                      &larr; Back
                    </Button>
                  )}

                  {currentStep < 5 ? (
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      onClick={() => setCurrentStep(currentStep + 1)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-10 px-5 shadow-md"
                    >
                      Next &rarr;
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      isLoading={isSubmitting}
                      disabled={!canSubmit}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl h-10 px-6 shadow-md flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[18px]">send</span>
                      Submit Proposal
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
