import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { workOrdersApi } from "../api";
import { complaintsApi } from "@/modules/complaints/api";
import { ComplaintStatusBadge } from "@/modules/complaints/components/ComplaintStatusBadge";
import type { ComplaintResponse } from "@/modules/complaints/types";
import { ComplaintStatus } from "@/types/enums";
import { Button } from "@/components/ui/Button";

/* ─────────────────────────────────────────────────────────────────────────────
 * Provider Options Interface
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

const FALLBACK_PROVIDERS: ProviderOption[] = [
  {
    id: "214",
    name: "Apex Infra Solutions",
    company: "Apex Infra Solutions",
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
    id: "215",
    name: "Civic Sanitation Services Team",
    company: "Civic Sanitation Services",
    activeOrders: 2,
    workloadPct: 40,
    rating: 4.6,
    successRate: 95,
    avgDays: 1.8,
    availability: "Available",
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
    text: "Deploy hydraulic bucket truck to replace faulty LED fixtures, inspect wiring harness, and verify automatic photocell sensor timer.",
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
}

/* Eligibility Checker Function */
interface EligibilityResult {
  isEligible: boolean;
  reason: string;
  badgeTone: "success" | "amber" | "danger" | "neutral";
}

function checkWorkOrderEligibility(c: ComplaintResponse): EligibilityResult {
  if (c.status === ComplaintStatus.SUBMITTED) {
    return {
      isEligible: false,
      reason: "Officer Verification Required",
      badgeTone: "danger",
    };
  }
  if (!c.executionProviderId && (!c.contractorName || c.contractorName === "Not assigned")) {
    return {
      isEligible: false,
      reason: "Execution Provider Missing",
      badgeTone: "amber",
    };
  }
  if (c.workOrderNumber && c.workOrderNumber !== "Not created") {
    return {
      isEligible: false,
      reason: `Work Order ${c.workOrderNumber} Exists`,
      badgeTone: "neutral",
    };
  }
  return {
    isEligible: true,
    reason: "Eligible for Work Order",
    badgeTone: "success",
  };
}

export function CreateWorkOrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { complaintId?: number; assignmentId?: number; executionProviderId?: string } | undefined;

  /* State for Complaint Selection vs Form Setup */
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintResponse | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"ALL" | "ELIGIBLE" | "BLOCKED">("ELIGIBLE");

  /* Date Helpers */
  const nowStr = new Date().toISOString().slice(0, 16);
  const in48hStr = new Date(Date.now() + 48 * 3600 * 1000).toISOString().slice(0, 16);

  /* Form Inputs */
  const [provider, setProvider] = useState<string>("");
  const [scheduledDate, setScheduledDate] = useState(nowStr);
  const [deadlineDate, setDeadlineDate] = useState(in48hStr);
  const [instructions, setInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* File Attachments State */
  const [attachments, setAttachments] = useState<AttachedFile[]>([
    {
      id: "att-1",
      name: "Inspection_Photo_Site.jpg",
      size: "2.4 MB",
      type: "image/jpeg",
      progress: 100,
    },
  ]);

  /* Fetch List of Complaints from Backend for Selection */
  const { data: complaintsData, isLoading: isLoadingComplaints, isError: isErrorComplaints, refetch: refetchComplaints } = useQuery({
    queryKey: ["complaints-work-order-selection"],
    queryFn: () => complaintsApi.list({ page: 1, pageSize: 100 }),
  });

  const allComplaints: ComplaintResponse[] = (complaintsData?.data as any) || [];

  /* Fetch live execution providers */
  const { data: liveProviders } = useQuery({
    queryKey: ["execution-providers"],
    queryFn: () => workOrdersApi.listExecutionProviders(),
  });

  /* Merge live providers */
  const providerOptions: ProviderOption[] = (liveProviders && liveProviders.length > 0)
    ? liveProviders.map((ep: any) => ({
        id: String(ep.userId),
        name: ep.organizationName || ep.fullName,
        company: ep.organizationName || ep.fullName,
        activeOrders: ep.currentWorkload ?? 0,
        workloadPct: Math.min((ep.currentWorkload ?? 0) * 20, 100),
        rating: 4.8,
        successRate: 95,
        avgDays: 1.5,
        availability: (ep.currentWorkload ?? 0) < 3 ? "Available" : "Heavy Workload",
        isRecommended: (ep.currentWorkload ?? 99) === 0,
        avatarBg: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      }))
    : FALLBACK_PROVIDERS;

  /* Sync pre-selected complaint from location.state if passed */
  useEffect(() => {
    if (state?.complaintId && allComplaints.length > 0) {
      const match = allComplaints.find((c) => c.complaintId === state.complaintId);
      if (match) {
        setSelectedComplaint(match);
      }
    }
  }, [state?.complaintId, allComplaints]);

  /* Update Provider default selection when selectedComplaint changes */
  useEffect(() => {
    if (selectedComplaint) {
      if (selectedComplaint.executionProviderId) {
        setProvider(String(selectedComplaint.executionProviderId));
      } else if (state?.executionProviderId) {
        setProvider(String(state.executionProviderId));
      } else if (providerOptions.length > 0) {
        setProvider(providerOptions[0].id);
      }
    }
  }, [selectedComplaint, providerOptions, state?.executionProviderId]);

  /* Filtered Complaints List */
  const filteredComplaints = allComplaints.filter((c) => {
    const docket = (c.docketNumber || `CS-2026-${c.complaintId}`).toLowerCase();
    const title = (c.title || "").toLowerCase();
    const cat = (c.category || "").toLowerCase();
    const ward = (c.ward || "").toLowerCase();
    const dept = (c.departmentName || "").toLowerCase();
    const q = searchQuery.toLowerCase().trim();

    const matchesSearch = !q || docket.includes(q) || title.includes(q) || cat.includes(q) || ward.includes(q) || dept.includes(q);
    const eligibility = checkWorkOrderEligibility(c);

    if (!matchesSearch) return false;
    if (filterTab === "ELIGIBLE") return eligibility.isEligible;
    if (filterTab === "BLOCKED") return !eligibility.isEligible;
    return true;
  });

  const selectedProviderMeta = providerOptions.find((p) => p.id === provider) || providerOptions[0];

  /* Calculate Duration & SLA */
  const start = new Date(scheduledDate).getTime();
  const end = new Date(deadlineDate).getTime();
  const durationHours = Math.max(0, Math.round((end - start) / (1000 * 60 * 60)));

  /* File Upload Handlers */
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

  /* Work Order Creation Submit Handler */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) {
      toast.error("Please select an eligible complaint first.");
      return;
    }

    const assignmentId = selectedComplaint.assignmentId || state?.assignmentId;
    if (!assignmentId) {
      toast.error("Assignment record missing for selected complaint. Please complete officer verification first.");
      return;
    }

    const epId = parseInt(provider, 10) || selectedComplaint.executionProviderId;
    if (!epId) {
      toast.error("Execution Provider selection required before work order creation.");
      return;
    }

    setIsSubmitting(true);
    try {
      const createdWo = await workOrdersApi.create(assignmentId, {
        executionProviderId: epId,
        scheduledDate: new Date(scheduledDate).toISOString(),
        completionDeadline: new Date(deadlineDate).toISOString(),
        instructions: instructions || `Execute repair operations for grievance ${selectedComplaint.docketNumber || selectedComplaint.title}`,
      });

      const woId = createdWo.workOrderId;
      toast.success(`Work Order WO-${String(woId).padStart(4, "0")} Created & Dispatched Successfully!`);

      // Navigate to newly created Work Order detail page or Work Orders list (NEVER to complaint page)

      if (woId) {
        navigate(ROUTES.WORK_ORDER_DETAIL.replace(":id", String(woId)));
      } else {
        navigate(ROUTES.WORK_ORDER_LIST);
      }
    } catch (err: any) {
      console.error("Failed to create work order:", err);
      const errMsg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || "Failed to create work order.";
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const locationDisplay = typeof selectedComplaint?.location === "string"
    ? selectedComplaint.location
    : selectedComplaint?.location?.address || "Site Location";

  return (
    <div className="min-h-screen space-y-6 pb-28 font-sans text-on-surface">
      {/* ── 1. Top Navigation & Page Header ───────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-outline-variant/40">
        <div className="space-y-2">
          {/* Breadcrumbs Row */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant/70">
            <button
              type="button"
              onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}
              className="hover:text-primary transition-colors flex items-center gap-1 font-extrabold"
            >
              <span className="material-symbols-outlined text-[15px]">engineering</span>
              Work Orders
            </button>
            <span className="text-on-surface-variant/50">&rsaquo;</span>
            <span className="text-on-surface font-extrabold">New Work Order Dispatch</span>
          </nav>

          {/* Title Row */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">construction</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
              Dispatch Municipal Work Order
            </h1>
          </div>

          {/* Subtitle Row */}
          <p className="text-xs sm:text-body-sm text-on-surface-variant max-w-3xl">
            Select an officer-verified grievance, configure contractor dispatch directives, and establish operational SLA windows.
          </p>
        </div>

        {selectedComplaint && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedComplaint(null)}
            className="border-outline-variant/60 text-xs font-bold rounded-xl h-10 px-4 flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
          >
            <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            Change Selected Complaint
          </Button>
        )}
      </div>


      {/* ─────────────────────────────────────────────────────────────────────────────
       * STEP 1: COMPLAINT SELECTION VIEW (Active when no complaint is selected)
       * ───────────────────────────────────────────────────────────────────────────── */}
      {!selectedComplaint ? (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-blue-900/90 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl border border-blue-500/20 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-300">
              <span className="material-symbols-outlined text-[18px]">checklist</span>
              STEP 1: SELECT ELIGIBLE COMPLAINT FOR WORK ORDER
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Select Verified Grievance Docket
            </h2>
            <p className="text-xs sm:text-body-sm text-blue-200/90 max-w-3xl">
              Work Orders can only be generated for grievances that have completed officer verification, municipal ward &amp; priority assignment, and an assigned Execution Provider.
            </p>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative w-full sm:w-96">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/70 text-[20px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search docket, title, ward, department..."
                  className="w-full pl-10 pr-4 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                )}
              </div>

              {/* Quick Filter Tabs */}
              <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-2xl border border-outline-variant/40 shrink-0">
                <button
                  type="button"
                  onClick={() => setFilterTab("ELIGIBLE")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                    filterTab === "ELIGIBLE"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  Eligible Only
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("ALL")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                    filterTab === "ALL"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">list</span>
                  All Tickets ({allComplaints.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("BLOCKED")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                    filterTab === "BLOCKED"
                      ? "bg-amber-600 text-white shadow-xs"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">block</span>
                  Ineligible / Blocked
                </button>
              </div>
            </div>
          </div>

          {/* Loading Skeleton */}
          {isLoadingComplaints && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-8 text-center space-y-3 shadow-xs">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold text-on-surface-variant">Fetching live grievances queue from server...</p>
            </div>
          )}

          {/* Error State */}
          {isErrorComplaints && (
            <div className="bg-surface rounded-3xl border border-red-500/40 p-8 text-center space-y-3 shadow-xs">
              <span className="material-symbols-outlined text-red-500 text-[36px]">error</span>
              <p className="text-sm font-bold text-on-surface">Failed to load complaints registry.</p>
              <Button type="button" variant="outline" size="sm" onClick={() => refetchComplaints()}>
                Retry Fetching
              </Button>
            </div>
          )}

          {/* Empty State */}
          {!isLoadingComplaints && !isErrorComplaints && filteredComplaints.length === 0 && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-12 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[32px]">inbox</span>
              </div>
              <h3 className="text-base font-extrabold text-on-surface">No Complaints Found</h3>
              <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                {filterTab === "ELIGIBLE"
                  ? "No complaints currently meet all eligibility criteria for Work Order dispatch (Officer Verified + Provider Assigned + No Active Work Order)."
                  : "No complaint records matched your search query."}
              </p>
            </div>
          )}

          {/* Searchable Selectable Table */}
          {!isLoadingComplaints && !isErrorComplaints && filteredComplaints.length > 0 && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant/40 text-[11px] font-black text-on-surface-variant uppercase tracking-wider">
                      <th className="p-4">Docket ID</th>
                      <th className="p-4">Grievance &amp; Category</th>
                      <th className="p-4">Ward &amp; Department</th>
                      <th className="p-4">Priority</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Execution Provider</th>
                      <th className="p-4">Work Order State</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 text-xs">
                    {filteredComplaints.map((item) => {
                      const eligibility = checkWorkOrderEligibility(item);
                      const docket = item.docketNumber || `CS-2026-${String(item.complaintId).padStart(6, "0")}`;

                      return (
                        <tr
                          key={item.complaintId}
                          className={`transition-colors ${
                            eligibility.isEligible
                              ? "hover:bg-blue-50/50 dark:hover:bg-blue-950/30"
                              : "bg-surface-container-low/40 opacity-80"
                          }`}
                        >
                          {/* Docket ID */}
                          <td className="p-4 font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 whitespace-nowrap">
                            #{docket}
                          </td>

                          {/* Grievance & Category */}
                          <td className="p-4 max-w-xs">
                            <p className="font-extrabold text-on-surface truncate">{item.title}</p>
                            <span className="text-[10px] text-on-surface-variant font-medium block mt-0.5">
                              {item.category || "General Maintenance"}
                            </span>
                          </td>

                          {/* Ward & Department */}
                          <td className="p-4 whitespace-nowrap">
                            <p className="font-bold text-on-surface">{item.ward || "Unassigned Ward"}</p>
                            <span className="text-[10px] text-on-surface-variant font-medium block">
                              {item.departmentName || "Unassigned Dept"}
                            </span>
                          </td>

                          {/* Priority */}
                          <td className="p-4 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              item.priority === "CRITICAL" ? "bg-red-100 text-red-800" :
                              item.priority === "HIGH" ? "bg-amber-100 text-amber-800" :
                              "bg-slate-100 text-slate-700"
                            }`}>
                              {item.priority || "MEDIUM"}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="p-4 whitespace-nowrap">
                            <ComplaintStatusBadge status={item.status} hasProvider={Boolean(item.executionProviderId)} />
                          </td>

                          {/* Execution Provider */}
                          <td className="p-4 whitespace-nowrap">
                            {item.contractorName && item.contractorName !== "Not assigned" ? (
                              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold">
                                <span className="material-symbols-outlined text-[15px]">engineering</span>
                                <span>{item.contractorName}</span>
                              </div>
                            ) : (
                              <span className="text-amber-600 dark:text-amber-400 font-semibold italic flex items-center gap-1">
                                <span className="material-symbols-outlined text-[14px]">warning</span> Not Assigned
                              </span>
                            )}
                          </td>

                          {/* Work Order State */}
                          <td className="p-4 whitespace-nowrap font-mono text-[11px] font-bold">
                            {item.workOrderNumber && item.workOrderNumber !== "Not created" ? (
                              <span className="text-indigo-600 dark:text-indigo-400">{item.workOrderNumber}</span>
                            ) : (
                              <span className="text-on-surface-variant/70 italic font-normal">None (Ready)</span>
                            )}
                          </td>

                          {/* Action */}
                          <td className="p-4 text-right whitespace-nowrap">
                            {eligibility.isEligible ? (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => setSelectedComplaint(item)}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl h-8 px-3 shadow-xs"
                              >
                                Select &amp; Continue &rarr;
                              </Button>
                            ) : (
                              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase">
                                <span className="material-symbols-outlined text-[14px]">info</span>
                                {eligibility.reason}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ─────────────────────────────────────────────────────────────────────────────
         * STEP 2: WORK ORDER CONFIGURATION & DISPATCH (Active when complaint selected)
         * ───────────────────────────────────────────────────────────────────────────── */
        <div className="space-y-6">
          {/* Selected Complaint Hero Banner */}
          <div className="bg-gradient-to-r from-blue-900/90 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-7 shadow-xl border border-blue-500/20 relative overflow-hidden space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono font-bold text-xs border border-blue-400/30">
                    #{selectedComplaint.docketNumber || `CS-2026-${String(selectedComplaint.complaintId).padStart(6, "0")}`}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 font-black text-[10px] uppercase tracking-wider border border-red-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-ping" />
                    {selectedComplaint.priority || "HIGH"} PRIORITY
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold text-[10px] uppercase border border-emerald-500/30">
                    VERIFIED &amp; READY FOR DISPATCH
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  {selectedComplaint.title}
                </h2>
                <p className="text-xs sm:text-body-sm text-blue-200/90 max-w-3xl">
                  {locationDisplay} &bull; Ward {selectedComplaint.ward} &bull; {selectedComplaint.departmentName}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15">
                <div className="text-right">
                  <p className="text-[10px] font-extrabold text-blue-200 uppercase tracking-wider">ASSIGNED PROVIDER</p>
                  <p className="text-sm font-black text-emerald-300">{selectedComplaint.contractorName || "Apex Infra Solutions"}</p>
                </div>
                <span className="material-symbols-outlined text-emerald-300 text-[26px]">engineering</span>
              </div>
            </div>
          </div>

          {/* Dispatch Form Layout */}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: Main Dispatch Inputs (col-span-7) */}
            <div className="lg:col-span-7 space-y-6">
              {/* Section 1: Execution Provider Selection */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[20px]">badge</span>
                      Select Execution Provider
                    </h3>
                    <p className="text-xs text-on-surface-variant">Confirmed contractor for ground dispatch &amp; field repair</p>
                  </div>
                  <span className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                    {providerOptions.length} PROVIDERS AVAILABLE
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
                            {p.name.split(" ")[0][0]}
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-body-sm font-extrabold text-on-surface">{p.name}</h4>
                              {p.isRecommended && (
                                <span className="px-2 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[9px] uppercase">
                                  RECOMMENDED
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                              <span className="flex items-center gap-1 font-semibold">
                                <span className="material-symbols-outlined text-[14px] text-amber-500">star</span>
                                <strong className="text-on-surface">{p.rating}</strong>/5
                              </span>
                              <span>&bull; Success: <strong className="text-emerald-600 font-bold">{p.successRate}%</strong></span>
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                            {p.availability}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: Scheduling & Target SLA */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/30 pb-3">
                  <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">calendar_clock</span>
                    Schedule &amp; Target SLA Window
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="scheduled-date" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                      Scheduled Start Date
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
                    <label htmlFor="deadline-date" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                      Completion Deadline *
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
              </div>

              {/* Section 3: Field Directives & Scope */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/30 pb-3">
                  <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">description</span>
                    Field Directives &amp; Scope of Work
                  </h3>
                </div>

                {/* Quick Presets */}
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                    Quick Template Presets
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {INSTRUCTION_TEMPLATES.map((tmpl) => (
                      <button
                        key={tmpl.title}
                        type="button"
                        onClick={() => setInstructions(tmpl.text)}
                        className="p-2.5 rounded-xl border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container hover:border-primary/50 text-left transition-all group flex items-start gap-2"
                      >
                        <span className="material-symbols-outlined text-primary text-[18px] shrink-0 mt-0.5">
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

                <div className="space-y-1.5">
                  <label htmlFor="wo-instructions" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                    Operational Instructions
                  </label>
                  <textarea
                    id="wo-instructions"
                    rows={4}
                    value={instructions}
                    maxLength={1000}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Specify detailed technical repair directives, machinery required, and site safety protocols..."
                    className="w-full p-4 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-y leading-relaxed"
                  />
                </div>
              </div>

              {/* Attachments Section */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/30 pb-3">
                  <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">cloud_upload</span>
                    Site Attachments &amp; Inspection Photos
                  </h3>
                </div>

                <label className="border-2 border-dashed border-outline-variant/80 rounded-2xl p-6 text-center hover:border-primary/60 transition-all bg-surface-container-low/50 hover:bg-surface-container-low cursor-pointer block group">
                  <input type="file" multiple onChange={handleFileUpload} className="hidden" />
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                    <span className="material-symbols-outlined text-[24px]">cloud_upload</span>
                  </div>
                  <p className="text-xs font-bold text-on-surface">Click to browse inspection files</p>
                </label>

                {attachments.length > 0 && (
                  <div className="space-y-2">
                    {attachments.map((file) => (
                      <div key={file.id} className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-between gap-3 text-xs">
                        <span className="font-bold text-on-surface truncate">{file.name}</span>
                        <button type="button" onClick={() => removeAttachment(file.id)} className="text-on-surface-variant hover:text-error">
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Live Ticket Preview (col-span-5) */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
              <div className="bg-surface rounded-3xl border-2 border-blue-500/40 p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-[20px]">verified</span>
                    <h3 className="text-sm font-black text-on-surface">Work Order Ticket Summary</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-mono font-bold text-[10px]">
                    DISPATCH READY
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                    <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">TARGET COMPLAINT</span>
                    <p className="font-bold text-on-surface">{selectedComplaint.title}</p>
                    <p className="font-mono text-blue-600 text-[11px]">#{selectedComplaint.docketNumber || selectedComplaint.complaintId}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                    <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">ASSIGNED PROVIDER</span>
                    <p className="font-bold text-on-surface">{selectedProviderMeta.name}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                      <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">ESTIMATED WINDOW</span>
                      <p className="font-bold text-on-surface">{durationHours} Hours</p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                      <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">WARD</span>
                      <p className="font-bold text-on-surface">{selectedComplaint.ward}</p>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-11 shadow-lg flex items-center justify-center gap-2 mt-4"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  Create &amp; Dispatch Work Order
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
