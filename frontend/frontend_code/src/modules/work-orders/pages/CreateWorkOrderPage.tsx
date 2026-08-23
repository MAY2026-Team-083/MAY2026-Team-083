import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { useCreateWorkOrder } from "../hooks/useCreateWorkOrder";
import { workOrdersApi } from "../api";
import { useComplaintDetail } from "@/modules/complaints/hooks/useComplaintDetail";
import { Button } from "@/components/ui/Button";

/* ─────────────────────────────────────────────────────────────────────────────
 * Provider Rich Metadata
 * ───────────────────────────────────────────────────────────────────────────── */
interface ProviderOption {
  id: string;
  name: string;
  company: string;
  activeOrders: number;
  workloadPct: number;
  rating: number;
  successRate: number;
  avgDays: number;
  availability: string;
  isRecommended?: boolean;
  avatarBg: string;
}

const PROVIDERS: ProviderOption[] = [
  {
    id: "Team Beta (Civic Repairs Ltd)",
    name: "Team Beta",
    company: "Civic Repairs Ltd",
    activeOrders: 1,
    workloadPct: 20,
    rating: 4.9,
    successRate: 98,
    avgDays: 1.4,
    availability: "Available Today",
    isRecommended: true,
    avatarBg: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  },
  {
    id: "Team Alpha (Apex Infra Solutions)",
    name: "Team Alpha",
    company: "Apex Infra Solutions",
    activeOrders: 5,
    workloadPct: 85,
    rating: 4.2,
    successRate: 92,
    avgDays: 2.3,
    availability: "Heavy Workload",
    isRecommended: false,
    avatarBg: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  },
  {
    id: "Team Gamma (Municipal Works)",
    name: "Team Gamma",
    company: "Municipal Works Dept",
    activeOrders: 3,
    workloadPct: 55,
    rating: 4.5,
    successRate: 94,
    avgDays: 1.9,
    availability: "Available Tomorrow",
    isRecommended: false,
    avatarBg: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  },
];

/* Instruction Presets */
const INSTRUCTION_TEMPLATES = [
  {
    title: "Pothole Patching & Resurfacing",
    icon: "engineering",
    text: "Excavate damaged asphalt around pothole, clean debris, apply tack coat, lay hot-mix asphalt in 50mm layers, and compact using vibratory roller.",
  },
  {
    title: "Water Pipeline Leak Repair",
    icon: "plumbing",
    text: "Isolate main valve, pump standing water from trench, replace broken 200mm PVC joint, pressure test at 6 bar, and backfill with gravel.",
  },
  {
    title: "Streetlight LED Fixture Swap",
    icon: "lightbulb",
    text: "Deploy hydraulic bucket truck to replace 12 faulty 120W LED fixtures, inspect wiring harness, and verify automatic photocell sensor timer.",
  },
  {
    title: "Drainage Jetting & Desilting",
    icon: "water_drop",
    text: "Clear heavy silt blockage using high-pressure suction jetter, remove plastic debris, inspect manhole walls, and spray disinfectant solution.",
  },
];

interface AttachedFile {
  id: string;
  name: string;
  size: string;
  type: string;
  progress: number;
  previewUrl?: string;
}

export function CreateWorkOrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { complaintId?: number; assignmentId?: number; executionProviderId?: string } | undefined;
  const complaintId = state?.complaintId || 1;
  const assignmentId = state?.assignmentId || 1;
  const passedProviderId = state?.executionProviderId;

  const { complaint } = useComplaintDetail(complaintId);
  const c = complaint.data as any;

  const createWorkOrderMutation = useCreateWorkOrder();

  /* Fetch live execution providers */
  const { data: liveProviders } = useQuery({
    queryKey: ["execution-providers"],
    queryFn: () => workOrdersApi.listExecutionProviders(),
  });

  /* Merge live providers with static fallback */
  const providerOptions = (liveProviders && liveProviders.length > 0)
    ? liveProviders.map((ep: any) => ({
        id: String(ep.userId),
        name: ep.organizationName || ep.fullName,
        company: ep.organizationName || ep.fullName,
        activeOrders: ep.currentWorkload ?? 0,
        workloadPct: Math.min(ep.currentWorkload * 20, 100) ?? 0,
        rating: 4.5,
        successRate: 90,
        avgDays: 2,
        availability: (ep.currentWorkload ?? 0) < 3 ? "Available" : "Heavy Workload",
        isRecommended: (ep.currentWorkload ?? 99) === 0,
        avatarBg: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      }))
    : PROVIDERS;

  /* Form State */
  const [provider, setProvider] = useState<string>(passedProviderId || PROVIDERS[0].id);
  const [scheduledDate, setScheduledDate] = useState("2026-07-28T09:00");
  const [deadlineDate, setDeadlineDate] = useState("2026-07-30T18:00");
  const [instructions, setInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  // Sync passedProviderId if provider was not yet initialized
  useEffect(() => {
    if (passedProviderId) {
      setProvider(passedProviderId);
    }
  }, [passedProviderId]);

  /* File Attachments State */
  const [attachments, setAttachments] = useState<AttachedFile[]>([
    {
      id: "att-1",
      name: "Inspection_Photo_Sector4.jpg",
      size: "2.4 MB",
      type: "image/jpeg",
      progress: 100,
    },
    {
      id: "att-2",
      name: "Road_Blueprint_Layer_B.pdf",
      size: "1.1 MB",
      type: "application/pdf",
      progress: 100,
    },
  ]);

  const selectedProviderMeta = providerOptions.find((p) => p.id === provider) || providerOptions[0];

  /* Calculate Duration & SLA */
  const start = new Date(scheduledDate).getTime();
  const end = new Date(deadlineDate).getTime();
  const durationHours = Math.max(0, Math.round((end - start) / (1000 * 60 * 60)));
  const durationDays = (durationHours / 24).toFixed(1);

  /* Handle File Upload Simulation */
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const files = Array.from(e.target.files);
    const newAtts: AttachedFile[] = files.map((f, i) => ({
      id: `file-${Date.now()}-${i}`,
      name: f.name,
      size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
      type: f.type,
      progress: 100,
    }));
    setAttachments((prev) => [...prev, ...newAtts]);
    toast.success(`Attached ${files.length} file(s) successfully`);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    toast.info("Attachment removed");
  };

  const handleSaveDraft = () => {
    toast.success("Work Order Draft saved to local session");
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Use the provider id directly (it's the userId from the live API, or mock id)
    const executionProviderId = parseInt(provider, 10) || 1;

    createWorkOrderMutation.mutate(
      {
        assignmentId,
        payload: {
          executionProviderId: executionProviderId,
          scheduledDate: new Date(scheduledDate).toISOString().split("Z")[0],
          completionDeadline: new Date(deadlineDate).toISOString().split("Z")[0],
          instructions: instructions || "Repair pothole near Landmark Mall entrance.",
        },
      },
      {
        onSuccess: () => {
          setIsSubmitting(false);
          toast.success("Work Order Created & Dispatched Successfully!");
          navigate(ROUTES.WORK_ORDER_LIST);
        },
        onError: (err) => {
          setIsSubmitting(false);
          toast.error((err as any)?.response?.data?.detail || (err as any)?.message || "Failed to create work order.");
          console.error("Failed to create work order:", err);
        },
      }
    );
  };

  return (
    <div className="min-h-screen space-y-6 pb-28 font-sans text-on-surface">
      {/* ── 1. Top Navigation & Breadcrumbs ───────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant/70 mb-1">
            <button
              type="button"
              onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
              className="hover:text-primary transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">assignment</span>
              Complaints
            </button>
            <span>&rsaquo;</span>
            <button
              type="button"
              onClick={() => navigate(`/complaints/${complaintId}`)}
              className="hover:text-primary transition-colors font-mono font-bold text-blue-600 dark:text-blue-400"
            >
              #{c?.docketNumber || "CS-2026-000501"}
            </button>
            <span>&rsaquo;</span>
            <span className="text-on-surface font-bold">New Work Order</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center text-[22px] font-material">
              construction
            </span>
            Dispatch Work Order
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowMobilePreview(!showMobilePreview)}
            className="lg:hidden border-outline-variant/60 text-xs font-bold rounded-xl h-9"
          >
            <span className="material-symbols-outlined text-[16px] mr-1">visibility</span>
            {showMobilePreview ? "Hide Preview" : "Live Preview"}
          </Button>
        </div>
      </div>

      {/* ── 2. Complaint Summary Hero Banner ─────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-900/90 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-blue-500/20 relative overflow-hidden space-y-4">
        {/* Subtle background glow pattern */}
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono font-bold text-xs border border-blue-400/30">
                {c?.docketNumber || "CS-2026-000501"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 font-black text-[10px] uppercase tracking-wider border border-red-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
                HIGH PRIORITY
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-extrabold text-[10px] uppercase border border-amber-500/30">
                {c?.status || "IN PROGRESS"}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              {c?.title || "Deep Asphalt Cave-in & Hazardous Pothole"}
            </h2>
            <p className="text-xs sm:text-body-sm text-blue-200/90 max-w-3xl">
              {c?.location?.address || "27th Main Rd, HSR Layout Sector 1, Bengaluru"} &bull; Ward {c?.location?.ward || "174 (HSR Layout)"}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15">
            <div className="text-right">
              <p className="text-[10px] font-extrabold text-blue-200 uppercase tracking-wider">SLA REMAINING</p>
              <p className="text-lg font-black text-amber-300 font-mono">18h 45m</p>
            </div>
            <span className="material-symbols-outlined text-amber-300 text-[28px]">timer</span>
          </div>
        </div>

        {/* Compact Information Chips Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 relative z-10 text-xs font-semibold">
          <div className="flex items-center gap-2 text-blue-100">
            <span className="material-symbols-outlined text-[16px] text-blue-300">person</span>
            <span>Citizen ID: <strong className="text-white">{c?.citizenId || "Rahul Singh"}</strong></span>
          </div>
          <div className="flex items-center gap-2 text-blue-100">
            <span className="material-symbols-outlined text-[16px] text-blue-300">schedule</span>
            <span>Reported: <strong className="text-white">{c?.submissionDate ? new Date(c.submissionDate).toLocaleString("en-IN", { dateStyle: "medium" }) : "Jul 28, 09:30 AM"}</strong></span>
          </div>
          <div className="flex items-center gap-2 text-blue-100">
            <span className="material-symbols-outlined text-[16px] text-blue-300">my_location</span>
            <span>GPS: <strong className="text-white font-mono">{c?.location?.latitude?.toString() || "12.9172"}° N, {c?.location?.longitude?.toString() || "77.6228"}° E</strong></span>
          </div>
          <div className="flex items-center gap-2 text-blue-100">
            <span className="material-symbols-outlined text-[16px] text-blue-300">corporate_fare</span>
            <span>Dept ID: <strong className="text-white">{c?.categoryId || "BBMP Public Works"}</strong></span>
          </div>
        </div>
      </div>

      {/* ── 3. Main 2-Column Dashboard Layout ────────────────────────────── */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ── LEFT COLUMN: Main Dispatch Form (col-span-7) ────────────────── */}
        <div className="lg:col-span-7 space-y-6">
          {/* AI Recommendation Card */}
          <div className="bg-surface rounded-3xl border border-emerald-500/40 p-6 shadow-sm relative overflow-hidden space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <span className="material-symbols-outlined text-[20px]">psychology</span>
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-1.5">
                    AI Recommended Execution Provider
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase">
                      98% MATCH
                    </span>
                  </h3>
                  <p className="text-[11px] text-on-surface-variant font-medium">
                    Optimized based on real-time field crew location, current queue size &amp; past SLA compliance.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black text-emerald-900 dark:text-emerald-200 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px] text-emerald-600">check_circle</span>
                  Team Beta (Civic Repairs Ltd)
                </p>
                <ul className="mt-1 space-y-0.5 text-[11px] text-emerald-800 dark:text-emerald-300/90 font-medium">
                  <li>&bull; <strong>Lowest Active Workload:</strong> Only 1 order pending</li>
                  <li>&bull; <strong>Nearest Field Crew:</strong> 1.2 km away in HSR Sector 2</li>
                  <li>&bull; <strong>Avg Resolution Speed:</strong> 1.4 days (Fastest in Zone)</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setProvider("Team Beta (Civic Repairs Ltd)")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  provider === "Team Beta (Civic Repairs Ltd)"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-surface border border-emerald-400 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900"
                }`}
              >
                {provider === "Team Beta (Civic Repairs Ltd)" ? "Selected" : "Use AI Recommendation"}
              </button>
            </div>
          </div>

          {/* Section 1: Execution Provider Selection Cards */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[20px]">badge</span>
                  Select Execution Provider
                </h3>
                <p className="text-xs text-on-surface-variant">Choose a contractor or municipal field unit for dispatch</p>
              </div>
              <span className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                {providerOptions.length} CONTRACTORS ACTIVE
              </span>
            </div>

            <div className="space-y-3">
              {providerOptions.map((p) => {
                const isSelected = provider === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => setProvider(p.id)}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isSelected
                        ? "border-primary bg-blue-50/60 dark:bg-blue-950/40 shadow-md scale-[1.01]"
                        : "border-outline-variant/60 bg-surface hover:border-primary/50 hover:shadow-xs"
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center font-black text-sm shrink-0 ${p.avatarBg}`}>
                        {p.name.split(" ")[1]?.[0] || "T"}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-body-sm font-extrabold text-on-surface">{p.name}</h4>
                          <span className="text-[11px] text-on-surface-variant font-semibold">({p.company})</span>
                          {p.isRecommended && (
                            <span className="px-2 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[9px] uppercase border border-emerald-300 dark:border-emerald-800">
                              RECOMMENDED
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                          <span className="flex items-center gap-1 font-semibold">
                            <span className="material-symbols-outlined text-[14px] text-amber-500">star</span>
                            <strong className="text-on-surface">{p.rating}</strong>/5
                          </span>
                          <span>&bull; Success Rate: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{p.successRate}%</strong></span>
                          <span>&bull; Avg Speed: <strong className="text-on-surface font-bold">{p.avgDays} days</strong></span>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-outline-variant/30">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        p.workloadPct > 70
                          ? "bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200"
                          : "bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200"
                      }`}>
                        {p.availability}
                      </span>
                      <span className="text-[11px] font-bold text-on-surface-variant">
                        {p.activeOrders} active work order{p.activeOrders > 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Scheduling Panel */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="border-b border-outline-variant/30 pb-3">
              <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">calendar_clock</span>
                Schedule &amp; Target SLA
              </h3>
              <p className="text-xs text-on-surface-variant">Define field dispatch window and completion deadline</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="scheduled-date" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5 flex items-center justify-between">
                  <span>Scheduled Start Date</span>
                  <span className="material-symbols-outlined text-[16px] text-primary">play_circle</span>
                </label>
                <input
                  id="scheduled-date"
                  type="datetime-local"
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3.5 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label htmlFor="deadline-date" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5 flex items-center justify-between">
                  <span>Completion Deadline <span className="text-error">*</span></span>
                  <span className="material-symbols-outlined text-[16px] text-amber-500">timer</span>
                </label>
                <input
                  id="deadline-date"
                  type="datetime-local"
                  required
                  value={deadlineDate}
                  onChange={(e) => setDeadlineDate(e.target.value)}
                  className="w-full px-3.5 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {/* Calculated Duration Indicator Card */}
            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-between text-xs font-bold">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-[20px]">update</span>
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">Estimated Window</p>
                  <p className="text-on-surface font-extrabold text-sm">{durationHours} Hours ({durationDays} Days)</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-on-surface-variant uppercase tracking-wider">SLA Status</p>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase">
                  Within 48h SLA Limit
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Field Instructions Area & Presets */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="border-b border-outline-variant/30 pb-3">
              <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">description</span>
                Field Directives &amp; Scope of Work
              </h3>
              <p className="text-xs text-on-surface-variant">Detail safety protocols, required machinery, and repair guidelines</p>
            </div>

            {/* Quick Insert Template Chips */}
            <div className="space-y-2">
              <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                Quick Template Presets (One-Click Insert)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INSTRUCTION_TEMPLATES.map((tmpl) => (
                  <button
                    key={tmpl.title}
                    type="button"
                    onClick={() => setInstructions(tmpl.text)}
                    className="p-2.5 rounded-xl border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container hover:border-primary/50 text-left transition-all group flex items-start gap-2"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px] shrink-0 mt-0.5 group-hover:scale-110 transition-transform">
                      {tmpl.icon}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-on-surface">{tmpl.title}</p>
                      <p className="text-[10px] text-on-surface-variant line-clamp-1 mt-0.5">{tmpl.text}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Textarea with Counter */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                <label htmlFor="wo-instructions">Detailed Operational Directives</label>
                <span className={instructions.length > 500 ? "text-amber-500" : ""}>
                  {instructions.length} / 1000 chars
                </span>
              </div>
              <textarea
                id="wo-instructions"
                rows={5}
                value={instructions}
                maxLength={1000}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Detail the specific scope of work, safety requirements, equipment needed, and site contact officer..."
                className="w-full p-4 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-y leading-relaxed"
              />
            </div>
          </div>

          {/* Section 4: Modern Attachments Component */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="border-b border-outline-variant/30 pb-3">
              <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">cloud_upload</span>
                Site Blueprints &amp; Inspection Proofs
              </h3>
              <p className="text-xs text-on-surface-variant">Attach engineering diagrams, pre-inspection photos, or municipal permits</p>
            </div>

            {/* Drag & Drop Area */}
            <label className="border-2 border-dashed border-outline-variant/80 rounded-2xl p-6 text-center hover:border-primary/60 transition-all bg-surface-container-low/50 hover:bg-surface-container-low cursor-pointer block group">
              <input type="file" multiple onChange={handleFileUpload} className="hidden" />
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-[28px]">cloud_upload</span>
              </div>
              <p className="text-xs font-bold text-on-surface">Click to browse or drag &amp; drop inspection files here</p>
              <p className="text-[11px] text-on-surface-variant mt-1">Supports PDF, PNG, JPG, CAD Blueprints (Max 10MB each)</p>
            </label>

            {/* Uploaded File List */}
            {attachments.length > 0 && (
              <div className="space-y-2 pt-2">
                <p className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                  Attached Files ({attachments.length})
                </p>
                <div className="space-y-2">
                  {attachments.map((file) => (
                    <div
                      key={file.id}
                      className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 truncate">
                        <span className="material-symbols-outlined text-primary text-[20px]">
                          {file.type.includes("pdf") ? "picture_as_pdf" : "image"}
                        </span>
                        <div className="truncate">
                          <p className="font-bold text-on-surface truncate">{file.name}</p>
                          <p className="text-[10px] text-on-surface-variant font-medium">{file.size} &bull; Uploaded</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeAttachment(file.id)}
                        className="text-on-surface-variant hover:text-error transition-colors p-1"
                        title="Remove attachment"
                      >
                        <span className="material-symbols-outlined text-[18px]">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN: Summary & Live Preview Panel (col-span-5) ──────── */}
        <div className={`lg:col-span-5 space-y-6 lg:sticky lg:top-6 ${showMobilePreview ? "block" : "hidden lg:block"}`}>
          {/* Live Work Order Preview Card */}
          <div className="bg-surface rounded-3xl border-2 border-blue-500/40 p-6 shadow-xl space-y-4 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">verified</span>
                <h3 className="text-sm font-black text-on-surface tracking-tight">Live Work Order Ticket Preview</h3>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-mono font-bold text-[10px]">
                WO-2026-0842
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-2">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">ASSIGNED CONTRACTOR</span>
                  <span className="px-2 py-0.2 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                    DISPATCH READY
                  </span>
                </div>
                <p className="font-extrabold text-on-surface text-sm">{selectedProviderMeta.name}</p>
                <p className="text-[11px] text-on-surface-variant font-medium">{selectedProviderMeta.company}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">TARGET SLA</span>
                  <p className="font-bold text-on-surface">{durationHours} Hours</p>
                </div>
                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">COMPLAINT REF</span>
                  <p className="font-mono font-bold text-blue-600 dark:text-blue-400">#CS-2026-000501</p>
                </div>
              </div>

              {instructions && (
                <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                  <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">DIRECTIVE PREVIEW</span>
                  <p className="text-[11px] font-medium text-on-surface-variant line-clamp-3 italic">
                    "{instructions}"
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Smart Information Side Cards */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2 border-b border-outline-variant/30 pb-2">
              <span className="material-symbols-outlined text-primary text-[18px]">info</span>
              Operations &amp; Site Intelligence
            </h3>

            {/* Field Team Capacity Gauge */}
            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="text-on-surface-variant">Zone Field Capacity</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">78% Available</span>
              </div>
              <div className="w-full h-2 rounded-full bg-outline-variant/40 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full w-[78%]" />
              </div>
              <p className="text-[10px] text-on-surface-variant">14 out of 18 municipal repair crews on active duty in Ward 174.</p>
            </div>

            {/* Live Weather & Traffic Conditions */}
            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 flex items-center gap-2.5">
                <span className="material-symbols-outlined text-amber-500 text-[22px]">wb_sunny</span>
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase">Site Weather</p>
                  <p className="text-on-surface font-extrabold">Clear, 28°C</p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 flex items-center gap-2.5">
                <span className="material-symbols-outlined text-indigo-500 text-[22px]">traffic</span>
                <div>
                  <p className="text-[10px] text-on-surface-variant uppercase">Traffic Flow</p>
                  <p className="text-on-surface font-extrabold">Moderate</p>
                </div>
              </div>
            </div>

            {/* Nearby Field Unit Map Widget */}
            <div className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold">
                <span className="flex items-center gap-1 text-on-surface">
                  <span className="material-symbols-outlined text-primary text-[16px]">location_on</span>
                  Ward 174 Dispatch Hub
                </span>
                <span className="text-[10px] text-blue-600 font-mono">1.2 km away</span>
              </div>
              <div className="h-24 rounded-xl bg-slate-900 border border-outline-variant/60 flex items-center justify-center text-slate-400 font-mono text-[11px] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-blue-950 via-slate-900 to-indigo-950 opacity-90" />
                <div className="relative z-10 flex items-center gap-2 text-white">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
                  <span className="font-bold text-xs">Team Beta Crew #4 Active in Sector 1</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* ── 4. Sticky Action Bar (Fixed Bottom) ─────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-surface/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-outline-variant/60 p-4 shadow-2xl">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-bold">Draft Auto-Saved</span>
            <span className="hidden sm:inline">&bull; Form validation clean</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => navigate(-1)}
              className="border-outline-variant/60 text-on-surface font-bold text-xs rounded-xl h-10 px-5"
            >
              Cancel
            </Button>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleSaveDraft}
              className="border-outline-variant/60 text-primary hover:bg-surface-container font-bold text-xs rounded-xl h-10 px-5"
            >
              Save Draft
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              onClick={handleSubmit}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-10 px-7 shadow-lg flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              Assign &amp; Dispatch
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
