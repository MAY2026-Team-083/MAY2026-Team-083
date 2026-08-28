import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { workOrdersApi } from "../api";
import type { OperationalTemplate } from "../types";
import { complaintsApi } from "@/modules/complaints/api";
import { ComplaintStatusBadge } from "@/modules/complaints/components/ComplaintStatusBadge";
import type { ComplaintResponse } from "@/modules/complaints/types";
import { ComplaintStatus } from "@/types/enums";
import { Button } from "@/components/ui/Button";

/* ── Execution Provider Interface (100% Real DB Attributes) ───────────── */
interface ProviderOption {
  id: string;
  providerId: string;
  name: string;
  organizationName: string;
  departmentId?: number;
  departmentName?: string;
  specialization: string;
  providerType: string;
  currentWorkload: number;
  isRecommended: boolean;
  availabilityStatus: string;
  avatarBg: string;
}

interface AttachedFile {

  id: string;
  name: string;
  size: string;
  type: string;
  progress: number;
}

/* ── Work Order Eligibility Checker ───────────────────────────────────── */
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
  if (!c.ward || c.ward === "Unassigned Ward") {
    return {
      isEligible: false,
      reason: "Municipal Ward Missing",
      badgeTone: "amber",
    };
  }
  if (!c.priority) {
    return {
      isEligible: false,
      reason: "Priority Assignment Missing",
      badgeTone: "amber",
    };
  }
  if (c.workOrderNumber && c.workOrderNumber !== "Not created" && c.workOrderNumber !== "None (Ready)") {
    return {
      isEligible: false,
      reason: `Work Order ${c.workOrderNumber} Exists`,
      badgeTone: "neutral",
    };
  }
  return {
    isEligible: true,
    reason: "Verified & Ready for Work Order",
    badgeTone: "success",
  };
}

export function CreateWorkOrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { complaintId?: number; assignmentId?: number; executionProviderId?: string } | undefined;

  /* Flow States */
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintResponse | null>(null);
  const [searchQuery, setSearchQuery]             = useState("");
  const [filterTab, setFilterTab]                 = useState<"ALL" | "ELIGIBLE" | "BLOCKED">("ELIGIBLE");
  const [currentStep, setCurrentStep]             = useState<1 | 2 | 3>(1);

  /* Form Inputs */
  const nowStr = new Date().toISOString().slice(0, 16);
  const [provider, setProvider]                   = useState<string>("");
  const [scheduledDate, setScheduledDate]         = useState(nowStr);
  const [deadlineDate, setDeadlineDate]           = useState("");
  const [instructions, setInstructions]           = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [isSubmitting, setIsSubmitting]           = useState(false);
  const [attachments, setAttachments]           = useState<AttachedFile[]>([]);

  /* Fetch List of Complaints for Selection */
  const {
    data: complaintsData,
    isLoading: isLoadingComplaints,
    isError: isErrorComplaints,
  } = useQuery({
    queryKey: ["complaints-work-order-selection"],
    queryFn: () => complaintsApi.list({ page: 1, pageSize: 100 }),
  });

  const allComplaints: ComplaintResponse[] = (complaintsData?.data as any) || [];

  /* Fetch Live Execution Providers for Selected Complaint's Department */
  const targetDepartmentId = selectedComplaint?.departmentId;
  const { data: liveProviders, isLoading: isLoadingProviders } = useQuery({
    queryKey: ["execution-providers", targetDepartmentId],
    queryFn: () => workOrdersApi.listExecutionProviders(targetDepartmentId || undefined),
    enabled: Boolean(selectedComplaint),
  });

  /* Fetch Dynamic Operational Templates for Sub-Issue from Backend DB */
  const { data: dbTemplates, isLoading: isLoadingTemplates } = useQuery({
    queryKey: [
      "operational-templates",
      selectedComplaint?.complaintId,
      (selectedComplaint as any)?.issueTypeId,
      targetDepartmentId,
    ],
    queryFn: () =>
      workOrdersApi.getOperationalTemplates({
        complaintId: selectedComplaint?.complaintId || undefined,
        issueTypeId: (selectedComplaint as any)?.issueTypeId || undefined,
        departmentId: targetDepartmentId || undefined,
      }),
    enabled: Boolean(selectedComplaint),
  });




  const operationalTemplates: OperationalTemplate[] = dbTemplates || [];

  /* Filter Eligible Providers matching Selected Complaint's Department */
  const rawProviderList: any[] = liveProviders || [];
  const departmentFiltered = selectedComplaint
    ? rawProviderList.filter((ep) => {
        const epDeptId = ep.departmentId || ep.department_id;
        const epDeptName = (ep.departmentName || ep.department_name || "").toLowerCase();
        const compDeptName = (selectedComplaint.departmentName || "").toLowerCase();

        if (targetDepartmentId && epDeptId) {
          return epDeptId === targetDepartmentId;
        }
        if (compDeptName && epDeptName) {
          return epDeptName.includes(compDeptName) || compDeptName.includes(epDeptName);
        }
        return true;
      })
    : rawProviderList;

  const minWorkload = departmentFiltered.length > 0
    ? Math.min(...departmentFiltered.map((p) => p.currentWorkload ?? 0))
    : 0;

  const eligibleProviders: ProviderOption[] = departmentFiltered.map((ep: any) => {
    const workload = ep.currentWorkload ?? 0;
    const isLowest = ep.isLowestWorkload ?? (workload === minWorkload && departmentFiltered.length > 1);
    return {
      id: String(ep.userId),
      providerId: ep.providerId || `EP-${ep.userId}`,
      name: ep.organizationName || ep.fullName,
      organizationName: ep.organizationName || ep.fullName,
      departmentId: ep.departmentId || ep.department_id,
      departmentName: ep.departmentName || ep.department_name || selectedComplaint?.departmentName || "Municipal Department",
      specialization: ep.specialization || "General Field Maintenance",
      providerType: (ep.providerType || "CONTRACTED").replace("_", " "),
      currentWorkload: workload,
      isRecommended: isLowest,
      availabilityStatus: workload < 3 ? "Available" : workload < 6 ? "Limited Capacity" : "At Capacity",
      avatarBg: isLowest ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-blue-500/20 text-blue-400 border-blue-500/30",
    };
  });

  /* Calculate Priority-Based SLA Target Window */
  const prioritySlaTargetHours = selectedComplaint?.priority === "CRITICAL" ? 24 :
    selectedComplaint?.priority === "HIGH" ? 48 :
    selectedComplaint?.priority === "MEDIUM" ? 72 : 168;

  /* Handle Template Selection & Dynamic Instruction/Deadline Syncing */
  const handleSelectTemplate = (tmpl: OperationalTemplate) => {
    setSelectedTemplateId(tmpl.templateId);
    setInstructions(tmpl.directives);
    const durationHours = tmpl.executionDurationHours || prioritySlaTargetHours;
    const computedDeadline = new Date(Date.now() + durationHours * 3600 * 1000).toISOString().slice(0, 16);
    setDeadlineDate(computedDeadline);
    toast.success(`Loaded "${tmpl.title}" directives (${durationHours}h execution SLA)`);
  };

  /* Flow A: Handle pre-selected complaint passed via router state */
  useEffect(() => {
    if (state?.complaintId && allComplaints.length > 0) {
      const match = allComplaints.find((c) => c.complaintId === state.complaintId);
      if (match) {
        setSelectedComplaint(match);
        setCurrentStep(2);
      }
    }
  }, [state?.complaintId, allComplaints]);

  /* Set default deadline when selected complaint or templates change */
  useEffect(() => {
    if (selectedComplaint && !deadlineDate) {
      const hours = operationalTemplates.length > 0 ? (operationalTemplates[0].executionDurationHours || prioritySlaTargetHours) : prioritySlaTargetHours;
      const defaultDeadline = new Date(Date.now() + hours * 3600 * 1000).toISOString().slice(0, 16);
      setDeadlineDate(defaultDeadline);
      if (operationalTemplates.length > 0 && !selectedTemplateId) {
        setSelectedTemplateId(operationalTemplates[0].templateId);
        setInstructions(operationalTemplates[0].directives);
      }
    }
  }, [selectedComplaint, operationalTemplates, deadlineDate, selectedTemplateId, prioritySlaTargetHours]);



  /* Filter complaints list for selection table */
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

  const selectedProviderMeta = eligibleProviders.find((p) => p.id === provider);
  const selectedTemplateMeta = operationalTemplates.find((t) => t.templateId === selectedTemplateId);

  const activeExecutionHours = selectedTemplateMeta?.executionDurationHours || prioritySlaTargetHours;

  /* File Handlers */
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
    toast.success(`Attached ${files.length} inspection file(s)`);
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    toast.info("Attachment removed");
  };

  /* Step 1 Complaint Selection Action */
  const handleSelectComplaint = (c: ComplaintResponse) => {
    setSelectedComplaint(c);
    setProvider("");
    setSelectedTemplateId("");
    setInstructions("");
    setDeadlineDate("");
    setCurrentStep(2);
    toast.success(`Selected Complaint #${c.docketNumber || c.complaintId}`);
  };

  /* Work Order Submission */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) {
      toast.error("Please select an eligible complaint first.");
      return;
    }

    const assignmentId = selectedComplaint.assignmentId || state?.assignmentId;
    if (!assignmentId) {
      toast.error("Assignment record missing for selected complaint. Complete officer verification first.");
      return;
    }

    const epId = parseInt(provider, 10);
    if (!epId) {
      toast.error("An eligible Execution Provider must be selected for dispatch.");
      return;
    }

    if (!instructions.trim()) {
      toast.error("Detailed operational directives are required for work-order creation.");
      return;
    }

    if (new Date(deadlineDate) <= new Date(scheduledDate)) {
      toast.error("Completion deadline must be strictly after the scheduled start date.");
      return;
    }

    setIsSubmitting(true);
    try {
      const createdWo = await workOrdersApi.create(assignmentId, {
        executionProviderId: epId,
        scheduledDate: new Date(scheduledDate).toISOString(),
        completionDeadline: new Date(deadlineDate).toISOString(),
        instructions: instructions.trim(),
      });

      const woId = createdWo.workOrderId;
      toast.success(`Work Order WO-${String(woId).padStart(4, "0")} Created & Dispatched Successfully!`);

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
    <div className="min-h-screen space-y-6 pb-28 font-sans text-on-surface max-w-7xl mx-auto w-full">
      {/* ── 1. Top Navigation & Page Header ───────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-outline-variant/40">
        <div className="space-y-2">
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

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">construction</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface">
              Dispatch Municipal Work Order
            </h1>
          </div>

          <p className="text-xs sm:text-body-sm text-on-surface-variant max-w-3xl">
            Select an officer-verified grievance, assign a qualified Execution Provider, and establish operational SLA execution targets.
          </p>
        </div>

        {selectedComplaint && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => { setSelectedComplaint(null); setProvider(""); setCurrentStep(1); }}
            className="border-outline-variant/60 text-xs font-bold rounded-xl h-10 px-4 flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
          >
            <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            Change Selected Complaint
          </Button>
        )}
      </div>

      {/* ── 2. Interactive Step Stepper Bar ───────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/60 p-3 shadow-xs flex items-center justify-between gap-2 overflow-x-auto text-xs font-extrabold">
        <div
          onClick={() => setCurrentStep(1)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer ${
            currentStep === 1
              ? "bg-blue-600 text-white shadow-xs"
              : selectedComplaint
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-black">1</span>
          <span>1. Select Verified Complaint</span>
          {selectedComplaint && <span className="material-symbols-outlined text-[16px]">check</span>}
        </div>

        <span className="text-on-surface-variant/40">&rarr;</span>

        <div
          onClick={() => selectedComplaint && setCurrentStep(2)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
            !selectedComplaint ? "opacity-50 cursor-not-allowed text-on-surface-variant" : "cursor-pointer"
          } ${
            currentStep === 2
              ? "bg-blue-600 text-white shadow-xs"
              : provider
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-black">2</span>
          <span>2. Assign Provider &amp; Directives</span>
          {provider && <span className="material-symbols-outlined text-[16px]">check</span>}
        </div>

        <span className="text-on-surface-variant/40">&rarr;</span>

        <div
          onClick={() => selectedComplaint && provider && setCurrentStep(3)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
            !selectedComplaint || !provider ? "opacity-50 cursor-not-allowed text-on-surface-variant" : "cursor-pointer"
          } ${
            currentStep === 3
              ? "bg-blue-600 text-white shadow-xs"
              : "text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-black">3</span>
          <span>3. Review &amp; Dispatch</span>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────────
       * STEP 1: COMPLAINT SELECTION VIEW
       * ───────────────────────────────────────────────────────────────────────────── */}
      {currentStep === 1 || !selectedComplaint ? (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-blue-900/90 via-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl border border-blue-500/20 space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-300">
              <span className="material-symbols-outlined text-[18px]">checklist</span>
              STEP 1: SELECT ELIGIBLE COMPLAINT FOR WORK ORDER
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Select Verified Grievance Docket
            </h2>
            <p className="text-xs sm:text-body-sm text-blue-200/90 max-w-3xl">
              Work Orders can only be generated for grievances that have completed officer verification, municipal ward &amp; priority assignment, and an eligible department provider.
            </p>
          </div>

          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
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

          {isLoadingComplaints && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-8 text-center space-y-3 shadow-xs">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold text-on-surface-variant">Fetching live grievances queue from server...</p>
            </div>
          )}

          {!isLoadingComplaints && !isErrorComplaints && filteredComplaints.length === 0 && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 p-12 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[32px]">inbox</span>
              </div>
              <h3 className="text-base font-extrabold text-on-surface">No Eligible Complaints Found</h3>
              <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                {filterTab === "ELIGIBLE"
                  ? "No verified complaints are currently ready for Work Order creation."
                  : "No complaint records matched your search query."}
              </p>
            </div>
          )}

          {!isLoadingComplaints && !isErrorComplaints && filteredComplaints.length > 0 && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant/40 text-[11px] font-black text-on-surface-variant uppercase tracking-wider">
                      <th className="p-4 w-10 text-center">Select</th>
                      <th className="p-4">Docket ID</th>
                      <th className="p-4">Grievance &amp; Category</th>
                      <th className="p-4">Ward &amp; Department</th>
                      <th className="p-4">Priority</th>
                      <th className="p-4">Verification</th>
                      <th className="p-4">Execution Provider</th>
                      <th className="p-4">Work Order State</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30 text-xs">
                    {filteredComplaints.map((item) => {
                      const eligibility = checkWorkOrderEligibility(item);
                      const docket = item.docketNumber || `CS-2026-${String(item.complaintId).padStart(6, "0")}`;
                      const isSelected = selectedComplaint?.complaintId === item.complaintId;

                      return (
                        <tr
                          key={item.complaintId}
                          onClick={() => eligibility.isEligible && handleSelectComplaint(item)}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-blue-50/90 dark:bg-blue-950/70 border-l-4 border-l-blue-600 font-bold"
                              : eligibility.isEligible
                              ? "hover:bg-blue-50/50 dark:hover:bg-blue-950/30"
                              : "bg-surface-container-low/40 opacity-70 cursor-not-allowed"
                          }`}
                        >
                          <td className="p-4 text-center">
                            <input
                              type="radio"
                              name="selected-complaint-radio"
                              checked={isSelected}
                              disabled={!eligibility.isEligible}
                              onChange={() => handleSelectComplaint(item)}
                              className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-outline-variant"
                            />
                          </td>

                          <td className="p-4 font-mono font-bold text-blue-600 dark:text-blue-400 shrink-0 whitespace-nowrap">
                            #{docket}
                          </td>

                          <td className="p-4 max-w-xs">
                            <p className="font-extrabold text-on-surface truncate">{item.title}</p>
                            <span className="text-[10px] text-on-surface-variant font-medium block mt-0.5">
                              {item.category || "General Maintenance"}
                            </span>
                          </td>

                          <td className="p-4 whitespace-nowrap">
                            <p className="font-bold text-on-surface">{item.ward || "Unassigned Ward"}</p>
                            <span className="text-[10px] text-on-surface-variant font-medium block">
                              {item.departmentName || "Unassigned Dept"}
                            </span>
                          </td>

                          <td className="p-4 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              item.priority === "CRITICAL" ? "bg-red-100 text-red-800" :
                              item.priority === "HIGH" ? "bg-amber-100 text-amber-800" :
                              "bg-slate-100 text-slate-700"
                            }`}>
                              {item.priority || "MEDIUM"}
                            </span>
                          </td>

                          <td className="p-4 whitespace-nowrap">
                            <ComplaintStatusBadge status={item.status} hasProvider={Boolean(item.executionProviderId)} />
                          </td>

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

                          <td className="p-4 whitespace-nowrap font-mono text-[11px] font-bold">
                            {item.workOrderNumber && item.workOrderNumber !== "Not created" && item.workOrderNumber !== "None (Ready)" ? (
                              <span className="text-indigo-600 dark:text-indigo-400 font-bold">{item.workOrderNumber}</span>
                            ) : (
                              <span className="text-gray-400 dark:text-gray-500 font-medium italic">
                                NOT CREATED
                              </span>
                            )}
                          </td>


                          <td className="p-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            {eligibility.isEligible ? (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => handleSelectComplaint(item)}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl h-8 px-3 shadow-xs"
                              >
                                Select &amp; Assign Provider &rarr;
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
         * STEP 2 & 3: EXECUTION PROVIDER & OPERATIONAL DIRECTIVES FORM VIEW
         * ───────────────────────────────────────────────────────────────────────────── */
        <div className="space-y-6">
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

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => { setSelectedComplaint(null); setProvider(""); setCurrentStep(1); }}
                className="border-white/20 text-white hover:bg-white/10 font-bold text-xs rounded-xl h-9 px-4 shrink-0"
              >
                Change Selected Complaint
              </Button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: Provider Selection & Directives (col-span-7) */}
            <div className="lg:col-span-7 space-y-6">
              {/* STEP 2: Execution Provider Selection */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary text-[20px]">badge</span>
                      Step 2: Assign Execution Provider *
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Showing qualified contractors for Department: <strong className="text-on-surface">{selectedComplaint.departmentName || "Assigned Department"}</strong>
                    </p>
                  </div>
                  <span className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                    {eligibleProviders.length} PROVIDERS ELIGIBLE
                  </span>
                </div>

                {isLoadingProviders && (
                  <div className="p-6 text-center text-xs font-bold text-on-surface-variant space-y-2">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p>Loading department execution providers from database...</p>
                  </div>
                )}

                {!isLoadingProviders && eligibleProviders.length === 0 && (
                  <div className="p-6 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-center space-y-2">
                    <span className="material-symbols-outlined text-amber-500 text-[32px]">warning</span>
                    <h4 className="text-sm font-extrabold text-on-surface">No Eligible Execution Providers Available</h4>
                    <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                      No active execution provider is currently registered for Department: <strong className="text-on-surface">{selectedComplaint.departmentName || "Unassigned"}</strong>.
                      Please onboard or assign an execution provider to this department before creating a Work Order.
                    </p>
                  </div>
                )}

                {!isLoadingProviders && eligibleProviders.length > 0 && (
                  <div className="space-y-3">
                    {eligibleProviders.map((p) => {
                      const isSelected = provider === p.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => setProvider(p.id)}
                          className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                            isSelected
                              ? "border-blue-600 bg-blue-50/60 dark:bg-blue-950/40 shadow-md scale-[1.01]"
                              : "border-outline-variant/60 bg-surface hover:border-blue-400 hover:shadow-xs"
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <input
                              type="radio"
                              name="execution-provider-radio"
                              checked={isSelected}
                              onChange={() => setProvider(p.id)}
                              className="mt-3 w-4 h-4 text-blue-600 focus:ring-blue-500 border-outline-variant"
                            />
                            <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center font-black text-sm shrink-0 ${p.avatarBg}`}>
                              {p.name.split(" ")[0][0]}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <h4 className="text-body-sm font-extrabold text-on-surface">{p.name}</h4>
                                {p.isRecommended && (
                                  <span className="px-2 py-0.2 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[9px] uppercase">
                                    LOWEST WORKLOAD
                                  </span>
                                )}
                              </div>

                              <p className="text-xs font-semibold text-primary">{p.specialization}</p>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                                <span>Dept: <strong className="text-on-surface font-semibold">{p.departmentName}</strong></span>
                                <span>&bull; Active Workload: <strong className="text-on-surface font-bold">{p.currentWorkload} orders</strong></span>
                              </div>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              p.currentWorkload < 3 ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300" :
                              "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300"
                            }`}>
                              {p.availabilityStatus}
                            </span>
                            <span className="text-[10px] font-bold text-on-surface-variant/70 uppercase">
                              {p.providerType}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Dynamic Operational Templates & Directives */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/30 pb-3 flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">description</span>
                    Operational Instructions &amp; Field Scope *
                  </h3>
                  <span className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                    {operationalTemplates.length === 0
                      ? "NO TEMPLATES CONFIGURED"
                      : `${operationalTemplates.length} TEMPLATE${operationalTemplates.length > 1 ? "S" : ""} CONFIGURED`}
                  </span>
                </div>

                {/* Dynamic Preset Cards */}
                <div className="space-y-2">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                    Quick Operational Presets (Contextual for {(selectedComplaint as any)?.issueTypeName || (selectedComplaint as any)?.issueType || selectedComplaint?.category || selectedComplaint?.departmentName || "Sub-Issue"})
                  </label>

                  {isLoadingTemplates && (
                    <div className="p-4 text-center text-xs font-bold text-on-surface-variant">
                      Fetching contextual operational templates from server...
                    </div>
                  )}

                  {!isLoadingTemplates && operationalTemplates.length === 0 && (
                    (() => {
                      const isNonFieldExecutable =
                        selectedComplaint?.category === "Noise & Public Nuisance" ||
                        selectedComplaint?.category === "Other Civic Issue" ||
                        (selectedComplaint as any)?.isFieldExecutable === false;

                      if (isNonFieldExecutable) {
                        return (
                          <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-2xl text-xs text-on-surface-variant flex items-start gap-3">
                            <span className="material-symbols-outlined text-blue-400 text-[20px] shrink-0 mt-0.5">info</span>
                            <div>
                              <p className="font-bold text-on-surface">This complaint type does not require a municipal field Work Order.</p>
                              <p className="text-[11px] text-on-surface-variant/80 mt-0.5">
                                Sub-issue &quot;{(selectedComplaint as any)?.issueTypeName || (selectedComplaint as any)?.issueType || selectedComplaint?.title || 'Selected Sub-issue'}&quot; is categorized as an administrative/policy grievance. Custom field directives can be entered manually below if needed.
                              </p>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-on-surface-variant flex items-start gap-3">
                          <span className="material-symbols-outlined text-rose-500 text-[20px] shrink-0 mt-0.5">error</span>
                          <div>
                            <p className="font-bold text-on-surface">No operational procedures are configured for this field-executable complaint type.</p>
                            <p className="text-[11px] text-on-surface-variant/80 mt-0.5">
                              No pre-configured operational templates found for sub-issue &quot;{(selectedComplaint as any)?.issueTypeName || (selectedComplaint as any)?.issueType || selectedComplaint?.title || 'Selected Sub-issue'}&quot;. Please enter custom detailed directives manually below.
                            </p>
                          </div>
                        </div>
                      );
                    })()
                  )}


                  {!isLoadingTemplates && operationalTemplates.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {operationalTemplates.map((tmpl) => {
                        const isSelected = selectedTemplateId === tmpl.templateId;
                        return (
                          <button
                            key={tmpl.templateId}
                            type="button"
                            onClick={() => handleSelectTemplate(tmpl)}
                            className={`p-3.5 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                              isSelected
                                ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/50 shadow-xs"
                                : "border-outline-variant/60 bg-surface-container-low hover:bg-surface-container hover:border-primary/50"
                            }`}
                          >
                            <div className="w-8 h-8 rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                              <span className="material-symbols-outlined text-[18px]">{tmpl.iconName || tmpl.icon || "construction"}</span>
                            </div>
                            <div className="space-y-1 overflow-hidden">
                              <div className="flex items-center justify-between gap-1">
                                <p className="text-xs font-extrabold text-on-surface truncate">{tmpl.title}</p>
                              </div>
                              <p className="text-[10px] text-on-surface-variant line-clamp-2 leading-relaxed">{tmpl.shortDescription || tmpl.directives}</p>
                              <div className="flex items-center justify-between text-[9px] font-bold text-primary pt-1">
                                <span>Execution Target: {tmpl.executionDurationHours} Hours</span>
                                {tmpl.issueTypeName && (
                                  <span className="text-on-surface-variant/70 bg-surface-container px-1.5 py-0.5 rounded text-[8px] font-semibold">
                                    {tmpl.issueTypeName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>



                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between">
                    <label htmlFor="wo-instructions" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                      Detailed Field Directives *
                    </label>
                    {selectedTemplateMeta && (
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">verified</span>
                        Derived from Template: {selectedTemplateMeta.title}
                      </span>
                    )}
                  </div>
                  <textarea
                    id="wo-instructions"
                    rows={4}
                    required
                    value={instructions}
                    maxLength={1000}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Specify technical repair directives, equipment required, and site safety protocols..."
                    className="w-full p-4 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-y leading-relaxed"
                  />
                </div>
              </div>

              {/* Schedule & SLA Target Execution Window */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/30 pb-3 flex items-center justify-between">
                  <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">calendar_clock</span>
                    Schedule &amp; Target SLA Execution Window
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-extrabold text-[10px] uppercase">
                    Target Execution: {activeExecutionHours} Hours
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="scheduled-date" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                      Scheduled Start Date *
                    </label>
                    <input
                      id="scheduled-date"
                      type="datetime-local"
                      required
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

              {/* Attachments Section */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/30 pb-3">
                  <h3 className="text-base font-extrabold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-[20px]">cloud_upload</span>
                    Site Photos &amp; Inspection Files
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

            {/* RIGHT COLUMN: STEP 3 Summary Review Card (col-span-5) */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
              <div className="bg-surface rounded-3xl border-2 border-blue-500/40 p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-blue-600 text-[20px]">verified</span>
                    <h3 className="text-sm font-black text-on-surface">Step 3: Work Order Review</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-on-surface font-mono font-bold text-[10px] uppercase">
                    {isSubmitting ? "CREATING..." : "READY TO CREATE"}
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  {/* Verified Complaint Review */}
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                    <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">VERIFIED COMPLAINT</span>
                    <p className="font-bold text-on-surface">{selectedComplaint.title}</p>
                    <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-1">
                      <span className="font-mono text-blue-600">#{selectedComplaint.docketNumber || selectedComplaint.complaintId}</span>
                      <span>Ward: <strong className="text-on-surface">{selectedComplaint.ward}</strong></span>
                    </div>
                  </div>

                  {/* Execution Provider Review */}
                  <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/60 border border-blue-400/40 space-y-1">
                    <span className="text-[10px] font-extrabold text-blue-800 dark:text-blue-300 uppercase tracking-wider block">ASSIGNED EXECUTION PROVIDER</span>
                    {selectedProviderMeta ? (
                      <div>
                        <p className="font-extrabold text-sm text-blue-900 dark:text-blue-100">{selectedProviderMeta.name}</p>
                        <p className="text-[11px] text-blue-700 dark:text-blue-300">{selectedProviderMeta.specialization}</p>
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-amber-600 italic">No provider selected</p>
                    )}
                  </div>

                  {/* Operational Scope Review */}
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                    <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">OPERATIONAL SCOPE</span>
                    <p className="font-bold text-on-surface">{selectedTemplateMeta?.title || "Custom Repair Directives"}</p>
                    <p className="text-[10px] text-on-surface-variant line-clamp-2 italic pt-0.5">{instructions || "No directives entered"}</p>
                  </div>

                  {/* Schedule & SLA Review */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                      <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">TARGET WINDOW</span>
                      <p className="font-bold text-on-surface">{activeExecutionHours} Hours</p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-1">
                      <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">PRIORITY</span>
                      <p className="font-bold text-on-surface">{selectedComplaint.priority || "HIGH"}</p>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={!selectedComplaint || !provider || eligibleProviders.length === 0 || !instructions.trim() || isSubmitting}
                  isLoading={isSubmitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl h-12 shadow-lg flex items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  {isSubmitting ? "Creating Work Order..." : "Create & Dispatch Work Order"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
