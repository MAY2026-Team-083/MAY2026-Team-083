import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ROUTES } from "@/config/routes";
import { workOrdersApi } from "../api";
import type { OperationalTemplate } from "../types";
import { complaintsApi } from "@/modules/complaints/api";
import type { ComplaintResponse } from "@/modules/complaints/types";
import { ComplaintStatus, PriorityLevel } from "@/types/enums";
import { Button } from "@/components/ui/Button";

/* ── Execution Provider Interface (100% Database Attributes) ───────────── */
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
  availabilityStatus: "AVAILABLE" | "LIMITED CAPACITY" | "AT CAPACITY" | "UNAVAILABLE";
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
  const woNum = (c as any).workOrderNumber || (c as any).work_order_number;
  if (woNum && woNum !== "Not created" && woNum !== "None (Ready)") {
    return {
      isEligible: false,
      reason: `Work Order ${woNum} Exists`,
      badgeTone: "neutral",
    };
  }
  return {
    isEligible: true,
    reason: "Verified & Ready for Dispatch",
    badgeTone: "success",
  };
}

export function CreateWorkOrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = location.state as { complaintId?: number | string; assignmentId?: number; executionProviderId?: string } | undefined;

  const urlComplaintId = searchParams.get("complaintId");
  const targetComplaintId = urlComplaintId ? (parseInt(urlComplaintId, 10) || urlComplaintId) : state?.complaintId;

  /* Flow States */
  const [selectedComplaint, setSelectedComplaint] = useState<ComplaintResponse | null>(null);
  const [searchQuery, setSearchQuery]             = useState("");
  const [quickQueueFilter, setQuickQueueFilter]   = useState<"ALL_ELIGIBLE" | "CRITICAL" | "HIGH" | "SLA_AT_RISK" | "OVERDUE" | "RECENTLY_VERIFIED" | "READY_ASSIGNMENT">("ALL_ELIGIBLE");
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

  /* Calculate Live Database KPI Summaries */
  const actionableComplaints = allComplaints.filter((c) => {
    const isUnassigned = !(c as any).contractorName && !(c as any).contractor_name && !(c as any).executionProviderId && !(c as any).execution_provider_id;
    const hasNoWO = !(c as any).workOrderNumber && !(c as any).work_order_number;
    const isActionableStatus = [ComplaintStatus.SUBMITTED, ComplaintStatus.CONFIRMED, ComplaintStatus.UNDER_REVIEW].includes(c.status);
    return isUnassigned && hasNoWO && isActionableStatus;
  });

  const needsAssignmentCount = actionableComplaints.length;
  const criticalCount        = actionableComplaints.filter((c) => c.priority === PriorityLevel.CRITICAL).length;
  const highCount            = actionableComplaints.filter((c) => c.priority === PriorityLevel.HIGH).length;
  const slaAtRiskCount       = actionableComplaints.filter((c) => {
    const health = (c as any).slaHealth || (c as any).sla_health;
    const hrs = (c as any).slaRemainingHours ?? (c as any).sla_remaining_hours;
    return health === "OVERDUE" || health === "APPROACHING_SLA" || (hrs !== null && hrs < 12);
  }).length;

  const readyToDispatchCount = allComplaints.filter((c) => checkWorkOrderEligibility(c).isEligible).length;

  /* Fetch Live Execution Providers for Selected Complaint's Department */
  const targetDepartmentId = selectedComplaint ? ((selectedComplaint as any).departmentId || (selectedComplaint as any).department_id) : undefined;
  const { data: liveProviders, isLoading: isLoadingProviders } = useQuery({
    queryKey: ["execution-providers", targetDepartmentId],
    queryFn: () => workOrdersApi.listExecutionProviders(targetDepartmentId || undefined),
    enabled: Boolean(selectedComplaint),
  });

  /* Fetch Dynamic Operational Templates for Sub-Issue from Backend DB */
  const issueTypeIdVal = selectedComplaint ? ((selectedComplaint as any).issueTypeId || (selectedComplaint as any).issue_type_id) : undefined;
  const selComplaintId = selectedComplaint ? ((selectedComplaint as any).complaintId || (selectedComplaint as any).complaint_id) : undefined;
  
  const { data: dbTemplates, isLoading: isLoadingTemplates } = useQuery({
    queryKey: [
      "operational-templates",
      selComplaintId,
      issueTypeIdVal,
      targetDepartmentId,
    ],
    queryFn: () =>
      workOrdersApi.getOperationalTemplates({
        complaintId: selComplaintId || undefined,
        issueTypeId: issueTypeIdVal || undefined,
        departmentId: targetDepartmentId || undefined,
      }),
    enabled: Boolean(selectedComplaint),
  });

  const operationalTemplates: OperationalTemplate[] = dbTemplates || [];

  /* Filter Eligible Providers matching Selected Complaint's Department */
  const rawProviderList: any[] = liveProviders || [];
  const compDeptNameStr = selectedComplaint ? ((selectedComplaint as any).departmentName || (selectedComplaint as any).department_name || "").toLowerCase() : "";
  
  const departmentFiltered = selectedComplaint
    ? rawProviderList.filter((ep) => {
        const epDeptId = ep.departmentId || ep.department_id;
        const epDeptName = (ep.departmentName || ep.department_name || "").toLowerCase();

        if (targetDepartmentId && epDeptId) {
          return epDeptId === targetDepartmentId;
        }
        if (compDeptNameStr && epDeptName) {
          return epDeptName.includes(compDeptNameStr) || compDeptNameStr.includes(epDeptName);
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
    
    let capacityState: "AVAILABLE" | "LIMITED CAPACITY" | "AT CAPACITY" | "UNAVAILABLE" = "AVAILABLE";
    if (workload >= 12) capacityState = "AT CAPACITY";
    else if (workload >= 6) capacityState = "LIMITED CAPACITY";
    else capacityState = "AVAILABLE";

    const compDept = selectedComplaint ? ((selectedComplaint as any).departmentName || (selectedComplaint as any).department_name) : "Municipal Department";

    return {
      id: String(ep.userId),
      providerId: ep.providerId || `EP-${ep.userId}`,
      name: ep.organizationName || ep.fullName,
      organizationName: ep.organizationName || ep.fullName,
      departmentId: ep.departmentId || ep.department_id,
      departmentName: ep.departmentName || ep.department_name || compDept || "Municipal Department",
      specialization: ep.specialization || "General Field Maintenance",
      providerType: (ep.providerType || "CONTRACTED").replace("_", " "),
      currentWorkload: workload,
      isRecommended: isLowest,
      availabilityStatus: capacityState,
      avatarBg: isLowest ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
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
    toast.success(`Loaded "${tmpl.title}" directives (${durationHours}h execution target)`);
  };

  /* Reset form state cleanly whenever selected complaint changes to prevent cross-contamination */
  const selectedComplaintId = selectedComplaint ? ((selectedComplaint as any).complaintId || (selectedComplaint as any).complaint_id) : null;
  const [prevComplaintId, setPrevComplaintId] = useState<number | null>(null);

  useEffect(() => {
    if (selectedComplaintId !== prevComplaintId) {
      setPrevComplaintId(selectedComplaintId);
      setProvider("");
      setSelectedTemplateId("");
      setInstructions("");
      setDeadlineDate("");
    }
  }, [selectedComplaintId, prevComplaintId]);

  /* Handle pre-selected complaint passed via router state or query parameter */
  useEffect(() => {
    if (targetComplaintId && allComplaints.length > 0) {
      const match = allComplaints.find((c) => {
        const cid = (c as any).complaintId || (c as any).complaint_id || (c as any).id;
        return String(cid) === String(targetComplaintId);
      });
      if (match) {
        setSelectedComplaint(match);
        setCurrentStep(2);
      }
    }
  }, [targetComplaintId, allComplaints]);

  /* Auto-select when exactly 1 template exists; require officer choice when multiple exist */
  useEffect(() => {
    if (selectedComplaint && operationalTemplates.length > 0) {
      if (operationalTemplates.length === 1 && !selectedTemplateId) {
        const singleTmpl = operationalTemplates[0];
        setSelectedTemplateId(singleTmpl.templateId);
        setInstructions(singleTmpl.directives);
        const duration = singleTmpl.executionDurationHours || prioritySlaTargetHours;
        const defaultDeadline = new Date(Date.now() + duration * 3600 * 1000).toISOString().slice(0, 16);
        setDeadlineDate(defaultDeadline);
      } else if (!deadlineDate) {
        const defaultDeadline = new Date(Date.now() + prioritySlaTargetHours * 3600 * 1000).toISOString().slice(0, 16);
        setDeadlineDate(defaultDeadline);
      }
    }
  }, [selectedComplaint, operationalTemplates, selectedTemplateId, deadlineDate, prioritySlaTargetHours]);

  /* Auto-select lowest workload available provider if none selected, never auto-selecting AT CAPACITY */
  useEffect(() => {
    if (eligibleProviders.length > 0 && !provider) {
      const availableProviders = eligibleProviders.filter((p) => p.availabilityStatus === "AVAILABLE");
      const recommended = availableProviders.find((p) => p.isRecommended) || availableProviders[0];
      if (recommended) {
        setProvider(recommended.id);
      } else {
        const limited = eligibleProviders.find((p) => p.availabilityStatus === "LIMITED CAPACITY");
        if (limited) setProvider(limited.id);
      }
    }
  }, [eligibleProviders, provider]);

  /* Multi-Tier Priority Queue Filtering & Sorting */
  const sortedComplaints = [...allComplaints].sort((a, b) => {
    const eligibilityA = checkWorkOrderEligibility(a).isEligible ? 1 : 2;
    const eligibilityB = checkWorkOrderEligibility(b).isEligible ? 1 : 2;
    if (eligibilityA !== eligibilityB) return eligibilityA - eligibilityB;

    const prioRank = (p: string | null | undefined) => {
      if (p === PriorityLevel.CRITICAL) return 1;
      if (p === PriorityLevel.HIGH) return 2;
      if (p === PriorityLevel.MEDIUM) return 3;
      if (p === PriorityLevel.LOW) return 4;
      return 5;
    };
    const rankA = prioRank(a.priority);
    const rankB = prioRank(b.priority);
    if (rankA !== rankB) return rankA - rankB;

    const remA = (a as any).slaRemainingHours ?? (a as any).sla_remaining_hours ?? 999;
    const remB = (b as any).slaRemainingHours ?? (b as any).sla_remaining_hours ?? 999;
    if (remA !== remB) return remA - remB;

    const dateA = new Date((a as any).submissionDate || (a as any).submission_date || 0).getTime();
    const dateB = new Date((b as any).submissionDate || (b as any).submission_date || 0).getTime();
    return dateA - dateB;
  });

  const filteredComplaints = sortedComplaints.filter((c) => {
    const docketStr = (c as any).docketNumber || (c as any).docket_number || `CS-2026-${(c as any).complaintId || (c as any).complaint_id}`;
    const docket = String(docketStr || "").toLowerCase();
    const title = String(c.title || "").toLowerCase();
    const cat = String(c.category || "").toLowerCase();
    const ward = String(c.ward || "").toLowerCase();
    const dept = String((c as any).departmentName || (c as any).department_name || "").toLowerCase();
    const q = searchQuery.toLowerCase().trim();

    const matchesSearch = !q || docket.includes(q) || title.includes(q) || cat.includes(q) || ward.includes(q) || dept.includes(q);
    if (!matchesSearch) return false;

    const eligibility = checkWorkOrderEligibility(c);
    const health = (c as any).slaHealth || (c as any).sla_health;

    if (quickQueueFilter === "ALL_ELIGIBLE") return eligibility.isEligible;
    if (quickQueueFilter === "CRITICAL") return eligibility.isEligible && c.priority === PriorityLevel.CRITICAL;
    if (quickQueueFilter === "HIGH") return eligibility.isEligible && c.priority === PriorityLevel.HIGH;
    if (quickQueueFilter === "SLA_AT_RISK") return eligibility.isEligible && (health === "APPROACHING_SLA" || health === "OVERDUE");
    if (quickQueueFilter === "OVERDUE") return eligibility.isEligible && health === "OVERDUE";
    if (quickQueueFilter === "RECENTLY_VERIFIED") return eligibility.isEligible && c.status === ComplaintStatus.CONFIRMED;
    if (quickQueueFilter === "READY_ASSIGNMENT") return eligibility.isEligible && !(c as any).contractorName && !(c as any).contractor_name;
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
    const docId = (c as any).docketNumber || (c as any).docket_number || ((c as any).complaintId || (c as any).complaint_id);
    toast.success(`Selected Complaint #${docId}`);
  };

  /* Work Order Submission */
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) {
      toast.error("Please select an eligible complaint first.");
      return;
    }

    const cid = (selectedComplaint as any).complaintId || (selectedComplaint as any).complaint_id;
    const assignmentId = (selectedComplaint as any).assignmentId || (selectedComplaint as any).assignment_id || state?.assignmentId || cid;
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
    : (selectedComplaint?.location as any)?.address || selectedComplaint?.ward || "Site Location";

  return (
    <div className="space-y-6 pb-16 font-sans text-on-surface max-w-[1600px] mx-auto w-full px-2 sm:px-4 lg:px-6">
      {/* ── 1. Top Command Centre Navigation & Title Header ───────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-outline-variant/40">
        <div className="space-y-1.5">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <button
              type="button"
              onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}
              className="hover:text-cyan-400 transition-colors flex items-center gap-1 font-bold"
            >
              <span className="material-symbols-outlined text-[15px]">engineering</span>
              Work Orders Command Centre
            </button>
            <span className="text-on-surface-variant/40">&rsaquo;</span>
            <span className="text-cyan-400 font-extrabold">Dispatch Desk / Assignment Queue</span>
          </nav>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[24px]">construction</span>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-on-surface">
                WORK ORDER DISPATCH COMMAND CENTRE
              </h1>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Dispatch Desk
              </span>
            </div>
          </div>

          <p className="text-xs text-on-surface-variant max-w-4xl">
            Triage officer-verified grievances, evaluate provider capacity &amp; SLA risk, load operational presets, and issue field dispatch orders.
          </p>
        </div>

        {selectedComplaint && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => { setSelectedComplaint(null); setProvider(""); setCurrentStep(1); }}
            className="border-outline-variant/60 bg-surface hover:bg-surface-container-low text-on-surface font-bold text-xs rounded-xl h-10 px-4 flex items-center gap-1.5 shrink-0 self-start lg:self-auto"
          >
            <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
            Change Selected Ticket
          </Button>
        )}
      </div>

      {/* ── 2. Live Database Contextual KPI Summaries (Top Bar) ───────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* KPI 1: Needs Assignment (Amber / Orange) */}
        <div className="bg-surface border border-amber-500/30 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:border-amber-500/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">NEEDS ASSIGNMENT</span>
            <span className="material-symbols-outlined text-amber-400 text-[20px]">assignment_late</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-amber-400">{needsAssignmentCount}</div>
            <p className="text-[11px] font-medium text-on-surface-variant mt-0.5">Actionable grievance queue</p>
          </div>
        </div>

        {/* KPI 2: Critical Priority (Red) */}
        <div className="bg-surface border border-red-500/30 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:border-red-500/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-400">CRITICAL PRIORITY</span>
            <span className="material-symbols-outlined text-red-400 text-[20px] animate-pulse">warning</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-red-400">{criticalCount}</div>
            <p className="text-[11px] font-medium text-on-surface-variant mt-0.5">Immediate emergency dispatch</p>
          </div>
        </div>

        {/* KPI 3: High Priority (Amber / Orange distinct from Critical) */}
        <div className="bg-surface border border-amber-500/30 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:border-amber-500/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">HIGH PRIORITY</span>
            <span className="material-symbols-outlined text-amber-300 text-[20px]">priority_high</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-amber-300">{highCount}</div>
            <p className="text-[11px] font-medium text-on-surface-variant mt-0.5">24h - 48h execution window</p>
          </div>
        </div>

        {/* KPI 4: SLA At Risk / Overdue (Red / Rose) */}
        <div className="bg-surface border border-rose-500/30 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:border-rose-500/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-400">SLA AT RISK / OVERDUE</span>
            <span className="material-symbols-outlined text-rose-400 text-[20px]">schedule</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-rose-400">{slaAtRiskCount}</div>
            <p className="text-[11px] font-medium text-on-surface-variant mt-0.5">Requires priority escalation</p>
          </div>
        </div>

        {/* KPI 5: Ready to Dispatch (Green) */}
        <div className="bg-surface border border-emerald-500/30 rounded-2xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:border-emerald-500/60 transition-all col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">READY TO DISPATCH</span>
            <span className="material-symbols-outlined text-emerald-400 text-[20px]">check_circle</span>
          </div>
          <div className="mt-3">
            <div className="text-2xl sm:text-3xl font-black text-emerald-400">{readyToDispatchCount}</div>
            <p className="text-[11px] font-medium text-on-surface-variant mt-0.5">Verified &amp; validated</p>
          </div>
        </div>
      </div>

      {/* ── 3. Step Stepper Process Navigation (Progress-Aware Semantic Colors) ───── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/60 p-2.5 shadow-sm flex items-center justify-between gap-2 overflow-x-auto text-xs font-extrabold">
        {/* Step 1 */}
        <div
          onClick={() => setCurrentStep(1)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer ${
            currentStep === 1
              ? "bg-cyan-600 text-white shadow-md"
              : selectedComplaint
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
              : "text-on-surface-variant hover:bg-surface-container-low"
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-black">1</span>
          <span>1. Select Grievance Queue</span>
          {selectedComplaint && <span className="material-symbols-outlined text-[16px]">check</span>}
        </div>

        <span className="text-on-surface-variant/40">&rsaquo;</span>

        {/* Step 2 */}
        <div
          onClick={() => selectedComplaint && setCurrentStep(2)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
            !selectedComplaint ? "opacity-50 cursor-not-allowed text-on-surface-variant/40 bg-surface-container-low/20 border border-outline-variant/30" : "cursor-pointer"
          } ${
            currentStep === 2
              ? "bg-cyan-600 text-white shadow-md"
              : currentStep === 3 && provider
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
              : selectedComplaint
              ? "text-on-surface-variant bg-surface-container-low/40 border border-outline-variant/40 hover:bg-surface-container"
              : ""
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-black">2</span>
          <span>2. Assign Provider &amp; Operational Presets</span>
          {currentStep === 3 && provider && <span className="material-symbols-outlined text-[16px]">check</span>}
        </div>

        <span className="text-on-surface-variant/40">&rsaquo;</span>

        {/* Step 3 */}
        <div
          onClick={() => selectedComplaint && provider && setCurrentStep(3)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
            !selectedComplaint || !provider ? "opacity-50 cursor-not-allowed text-on-surface-variant/40 bg-surface-container-low/20 border border-outline-variant/30" : "cursor-pointer"
          } ${
            currentStep === 3
              ? "bg-cyan-600 text-white shadow-md"
              : selectedComplaint && provider
              ? "text-on-surface-variant bg-surface-container-low/40 border border-outline-variant/40 hover:bg-surface-container"
              : ""
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-current/20 flex items-center justify-center text-[10px] font-black">3</span>
          <span>3. Confirm &amp; Dispatch Order</span>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────────
       * STEP 1: OPERATIONAL QUEUE & COMPLAINT DISPATCH SELECTION VIEW
       * ───────────────────────────────────────────────────────────────────────────── */}
      {currentStep === 1 || !selectedComplaint ? (
        <div className="space-y-5">
          {/* Quick Queue Pill Filters & Search */}
          <div className="bg-surface rounded-2xl border border-outline-variant/60 p-4 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Quick Queue Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-on-surface-variant mr-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-cyan-400">filter_alt</span>
                  QUICK QUEUES:
                </span>

                <button
                  type="button"
                  onClick={() => setQuickQueueFilter("ALL_ELIGIBLE")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    quickQueueFilter === "ALL_ELIGIBLE"
                      ? "bg-emerald-600 text-white shadow-md ring-1 ring-emerald-400"
                      : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 border border-emerald-500/30"
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  All Eligible ({readyToDispatchCount})
                </button>

                <button
                  type="button"
                  onClick={() => setQuickQueueFilter("CRITICAL")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    quickQueueFilter === "CRITICAL"
                      ? "bg-red-600 text-white shadow-md ring-1 ring-red-400"
                      : "bg-red-500/10 text-red-700 dark:text-red-300 hover:bg-red-500/20 border border-red-500/30"
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
                  Critical ({criticalCount})
                </button>

                <button
                  type="button"
                  onClick={() => setQuickQueueFilter("HIGH")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    quickQueueFilter === "HIGH"
                      ? "bg-amber-600 text-white shadow-md ring-1 ring-amber-400"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/30"
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  High Priority ({highCount})
                </button>

                <button
                  type="button"
                  onClick={() => setQuickQueueFilter("SLA_AT_RISK")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    quickQueueFilter === "SLA_AT_RISK"
                      ? "bg-rose-600 text-white shadow-md ring-1 ring-rose-400"
                      : "bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 border border-rose-500/30"
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">warning</span>
                  SLA At Risk ({slaAtRiskCount})
                </button>

                <button
                  type="button"
                  onClick={() => setQuickQueueFilter("READY_ASSIGNMENT")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 ${
                    quickQueueFilter === "READY_ASSIGNMENT"
                      ? "bg-amber-600 text-white shadow-md ring-1 ring-amber-400"
                      : "bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/30"
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">how_to_reg</span>
                  Needs Assignment ({needsAssignmentCount})
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative w-full lg:w-80">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px]">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search docket, title, ward, department..."
                  className="w-full pl-9 pr-8 h-10 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-xl text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Loading & Error Indicators */}
          {isLoadingComplaints && (
            <div className="bg-surface rounded-2xl border border-outline-variant/60 p-12 text-center space-y-3 shadow-sm">
              <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold text-on-surface-variant">Loading municipal assignment queue from backend database...</p>
            </div>
          )}

          {!isLoadingComplaints && !isErrorComplaints && filteredComplaints.length === 0 && (
            <div className="bg-surface rounded-2xl border border-outline-variant/60 p-12 text-center space-y-3 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-on-surface-variant flex items-center justify-center mx-auto">
                <span className="material-symbols-outlined text-[30px]">inbox</span>
              </div>
              <h3 className="text-base font-black text-on-surface">No Grievances Found in Selected Queue</h3>
              <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                No grievance dockets match your active filter parameters. Try selecting &quot;All Eligible&quot; or clearing search.
              </p>
            </div>
          )}

          {/* Operational Dispatch Table */}
          {!isLoadingComplaints && !isErrorComplaints && filteredComplaints.length > 0 && (
            <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden">
              <div className="overflow-x-auto lg:overflow-x-visible">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low border-b border-outline-variant/50 text-[10px] font-black text-on-surface-variant/80 uppercase tracking-wider">
                      <th className="p-4 w-10 text-center">SELECT</th>
                      <th className="py-4 px-3">DOCKET ID</th>
                      <th className="py-4 px-3">CITIZEN</th>
                      <th className="py-4 px-3">CATEGORY / SUB-ISSUE</th>
                      <th className="py-4 px-3">PRIORITY</th>
                      <th className="py-4 px-3">DEPARTMENT</th>
                      <th className="py-4 px-3">VERIFICATION</th>
                      <th className="py-4 px-3">SLA / DUE</th>
                      <th className="py-4 px-3">EXECUTION PROVIDER</th>
                      <th className="py-4 px-3">WORK ORDER</th>
                      <th className="py-4 px-4 text-right">ACTION</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-outline-variant/30">
                    {filteredComplaints.map((item) => {
                      const cid = (item as any).complaintId || (item as any).complaint_id;
                      const docket = (item as any).docketNumber || (item as any).docket_number || `CS-2026-${String(cid).padStart(6, "0")}`;
                      const eligibility = checkWorkOrderEligibility(item);
                      const selId = selectedComplaint ? ((selectedComplaint as any).complaintId || (selectedComplaint as any).complaint_id) : undefined;
                      const isSelected = selId === cid;

                      const citizenName = (item as any).citizenName || (item as any).citizen_name || "Citizen User";
                      const deptName = (item as any).departmentName || (item as any).department_name || "Unassigned Dept";
                      const providerName = (item as any).contractorName || (item as any).contractor_name;
                      const woNum = (item as any).workOrderNumber || (item as any).work_order_number;
                      const slaHealth = (item as any).slaHealth || (item as any).sla_health;
                      const slaHours = (item as any).slaRemainingHours ?? (item as any).sla_remaining_hours;

                      return (
                        <tr
                          key={cid}
                          onClick={() => eligibility.isEligible && handleSelectComplaint(item)}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-cyan-500/10 border-l-4 border-l-cyan-400 font-bold"
                              : eligibility.isEligible
                              ? "hover:bg-surface-container-low/60"
                              : "bg-surface-container-low/30 opacity-60 cursor-not-allowed"
                          }`}
                        >
                          {/* Radio Selector */}
                          <td className="p-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="radio"
                              name="complaint-dispatch-radio"
                              checked={isSelected}
                              disabled={!eligibility.isEligible}
                              onChange={() => handleSelectComplaint(item)}
                              className="w-4 h-4 text-cyan-500 focus:ring-cyan-400 border-outline-variant bg-surface-container-lowest"
                            />
                          </td>

                          {/* Docket ID */}
                          <td className="py-4 px-3 font-mono font-extrabold text-cyan-400 shrink-0 whitespace-nowrap">
                            #{docket}
                          </td>

                          {/* Citizen */}
                          <td className="py-4 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-surface-container-high text-on-surface border border-outline-variant/60 font-black text-[11px] flex items-center justify-center shrink-0">
                                {citizenName[0]}
                              </div>
                              <span className="font-bold text-on-surface text-xs">{citizenName}</span>
                            </div>
                          </td>

                          {/* Category / Sub-issue */}
                          <td className="py-4 px-3 max-w-xs">
                            <p className="font-extrabold text-on-surface truncate">{item.title}</p>
                            <span className="text-[10px] text-on-surface-variant font-medium block mt-0.5">
                              {item.category} &bull; {(item as any).issueType || (item as any).issue_type || "Field Grievance"}
                            </span>
                          </td>

                          {/* Priority Pill */}
                          <td className="py-4 px-3 whitespace-nowrap">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              item.priority === PriorityLevel.CRITICAL ? "bg-red-500/15 text-red-300 border border-red-500/30" :
                              item.priority === PriorityLevel.HIGH ? "bg-amber-500/15 text-amber-300 border border-amber-500/30" :
                              item.priority === PriorityLevel.MEDIUM ? "bg-blue-500/15 text-blue-300 border border-blue-500/30" :
                              "bg-surface-container-low text-on-surface-variant border border-outline-variant/50"
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                item.priority === PriorityLevel.CRITICAL ? "bg-red-400 animate-ping" : "bg-current"
                              }`} />
                              {item.priority || "MEDIUM"}
                            </span>
                          </td>

                          {/* Department */}
                          <td className="py-4 px-3 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant font-bold text-[11px] border border-outline-variant/50">
                              {deptName}
                            </span>
                          </td>

                          {/* Verification */}
                          <td className="py-4 px-3 whitespace-nowrap">
                            <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-extrabold text-[10px] uppercase border border-emerald-500/30 flex items-center gap-1 w-fit">
                              <span className="material-symbols-outlined text-[13px]">verified</span>
                              VERIFIED
                            </span>
                          </td>

                          {/* SLA / Due */}
                          <td className="py-4 px-3 whitespace-nowrap">
                            <div className="flex flex-col gap-0.5">
                              {slaHealth === "OVERDUE" ? (
                                <span className="text-[10px] font-black text-rose-400 flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[12px]">error</span> OVERDUE
                                </span>
                              ) : slaHealth === "APPROACHING_SLA" || (slaHours !== null && slaHours < 12) ? (
                                <span className="text-[10px] font-extrabold text-amber-400 flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[12px]">schedule</span>
                                  {slaHours !== null ? `${Math.round(slaHours)}h AT RISK` : "AT RISK"}
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold text-emerald-400">
                                  {slaHours !== null ? `${Math.round(slaHours)}h remaining` : "ON TRACK"}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Execution Provider (Purple) */}
                          <td className="py-4 px-3 whitespace-nowrap">
                            {providerName && providerName !== "Not assigned" ? (
                              <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 font-bold text-[11px] border border-purple-500/30">
                                {providerName}
                              </span>
                            ) : (
                              <span className="text-[11px] font-semibold text-amber-400 italic flex items-center gap-1">
                                <span className="material-symbols-outlined text-[13px]">warning</span> NOT ASSIGNED
                              </span>
                            )}
                          </td>

                          {/* Work Order State */}
                          <td className="py-4 px-3 whitespace-nowrap font-mono font-bold">
                            {woNum && woNum !== "Not created" && woNum !== "None (Ready)" ? (
                              <span className="px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-300 text-[11px] border border-blue-500/30">
                                {woNum}
                              </span>
                            ) : (
                              <span className="text-[11px] text-on-surface-variant/60 italic">
                                NOT CREATED
                              </span>
                            )}
                          </td>

                          {/* Action Button */}
                          <td className="py-4 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            {eligibility.isEligible ? (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                onClick={() => handleSelectComplaint(item)}
                                className="bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs rounded-xl h-8 px-3.5 shadow-md flex items-center gap-1 ml-auto"
                              >
                                <span className="material-symbols-outlined text-[15px]">assignment_turned_in</span>
                                Review &amp; Assign &rarr;
                              </Button>
                            ) : (
                              <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                                {eligibility.reason}
                              </span>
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
         * STEP 2 & 3: DISPATCH CONTROL & CONTINUOUS REVIEW PANEL VIEW
         * ───────────────────────────────────────────────────────────────────────────── */
        <div className="space-y-6">
          {/* Selected Grievance Banner (READ-ONLY CONTEXTUAL REFERENCE) */}
          <div className="bg-surface border border-outline-variant/60 rounded-3xl p-6 shadow-sm relative overflow-hidden space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-cyan-400 text-[18px]">receipt_long</span>
                <span className="text-[11px] font-black uppercase tracking-wider text-on-surface-variant">SOURCE GRIEVANCE (ATTACHED)</span>
              </div>
              <span className="px-3 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">verified</span>
                VERIFIED ✓
              </span>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 font-mono font-bold text-xs border border-cyan-500/30">
                    #{(selectedComplaint as any).docketNumber || (selectedComplaint as any).docket_number || `CS-2026-${String((selectedComplaint as any).complaintId || (selectedComplaint as any).complaint_id).padStart(6, "0")}`}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase tracking-wider border flex items-center gap-1 ${
                    selectedComplaint.priority === "CRITICAL" ? "bg-red-500/15 text-red-300 border-red-500/30" :
                    selectedComplaint.priority === "HIGH" ? "bg-amber-500/15 text-amber-300 border-amber-500/30" :
                    "bg-blue-500/15 text-blue-300 border-blue-500/30"
                  }`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                    {selectedComplaint.priority || "HIGH"} PRIORITY
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-on-surface">
                  {selectedComplaint.title}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-on-surface-variant pt-1 font-medium">
                  <p><strong className="text-on-surface font-bold">Category:</strong> {selectedComplaint.category || "General"}</p>
                  <p><strong className="text-on-surface font-bold">Sub-Issue:</strong> {(selectedComplaint as any).issueTypeName || (selectedComplaint as any).issue_type_name || (selectedComplaint as any).subIssue || "Field Grievance"}</p>
                  <p><strong className="text-on-surface font-bold">Department:</strong> {(selectedComplaint as any).departmentName || (selectedComplaint as any).department_name || "Assigned Dept"}</p>
                  <p><strong className="text-on-surface font-bold">Location:</strong> {locationDisplay}</p>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (window.confirm("You are changing the grievance associated with this work order. Do you want to return to the grievance queue?")) {
                    setSelectedComplaint(null);
                    setProvider("");
                    setCurrentStep(1);
                  }
                }}
                className="border-outline-variant/60 bg-surface-container-low text-on-surface hover:bg-surface-container font-bold text-xs rounded-xl h-9 px-4 shrink-0 self-start lg:self-auto"
              >
                <span className="material-symbols-outlined text-[16px]">swap_horiz</span>
                Change selected grievance
              </Button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Provider Selection & Directives (col-span-7) */}
            <div className="lg:col-span-7 space-y-6">
              {/* STEP 2: Execution Provider Selection (PURPLE DOMINANT) */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3">
                  <div>
                    <h3 className="text-base font-black text-on-surface flex items-center gap-2">
                      <span className="material-symbols-outlined text-purple-400 text-[20px]">badge</span>
                      Step 2: Select Execution Provider *
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Showing qualified contractors for Department: <strong className="text-on-surface font-bold">{(selectedComplaint as any).departmentName || (selectedComplaint as any).department_name || "Assigned Department"}</strong>
                    </p>
                  </div>
                  <span className="text-[10px] font-black text-purple-300 uppercase tracking-wider bg-purple-500/10 px-2.5 py-1 rounded-lg border border-purple-500/20">
                    {eligibleProviders.length} PROVIDERS ELIGIBLE
                  </span>
                </div>

                {isLoadingProviders && (
                  <div className="p-6 text-center text-xs font-bold text-on-surface-variant space-y-2">
                    <div className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p>Loading execution provider workload matrix...</p>
                  </div>
                )}

                {!isLoadingProviders && eligibleProviders.length === 0 && (
                  <div className="p-6 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-center space-y-2">
                    <span className="material-symbols-outlined text-amber-400 text-[32px]">warning</span>
                    <h4 className="text-sm font-black text-on-surface">No Eligible Execution Providers Available</h4>
                    <p className="text-xs text-on-surface-variant max-w-md mx-auto">
                      No registered provider currently matches Department: <strong className="text-on-surface">{(selectedComplaint as any).departmentName || (selectedComplaint as any).department_name || "Unassigned"}</strong>.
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
                              ? "border-purple-500 bg-purple-950/30 shadow-lg ring-1 ring-purple-400/40 scale-[1.01]"
                              : "border-outline-variant/60 bg-surface-container-low/40 hover:border-purple-500/40 hover:bg-surface-container-low"
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <input
                              type="radio"
                              name="execution-provider-radio"
                              checked={isSelected}
                              onChange={() => setProvider(p.id)}
                              className="mt-2.5 w-4 h-4 text-purple-600 focus:ring-purple-500 border-outline-variant bg-surface-container-lowest"
                            />
                            <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center font-black text-sm shrink-0 ${p.avatarBg}`}>
                              {p.name.split(" ")[0][0]}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-black text-on-surface">{p.name}</h4>
                                {isSelected && (
                                  <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-black text-[9px] uppercase tracking-wider flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[11px]">check_circle</span>
                                    SELECTED FOR DISPATCH
                                  </span>
                                )}
                              </div>

                              <p className="text-xs font-semibold text-purple-300">{p.specialization}</p>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-on-surface-variant">
                                <span>Dept: <strong className="text-on-surface font-semibold">{p.departmentName}</strong></span>
                                <span>&bull; Active Workload: <strong className="text-on-surface font-bold">{p.currentWorkload} orders</strong></span>
                              </div>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              p.availabilityStatus === "AVAILABLE" ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30" :
                              p.availabilityStatus === "LIMITED CAPACITY" ? "bg-amber-500/15 text-amber-300 border border-amber-500/30" :
                              "bg-red-500/15 text-red-300 border border-red-500/30"
                            }`}>
                              {p.availabilityStatus} ({p.currentWorkload} orders)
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

              {/* Dynamic Operational Templates & Directives (PURPLE / CONFIGURATION) */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/40 pb-3 flex items-center justify-between">
                  <h3 className="text-base font-black text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-purple-400 text-[20px]">description</span>
                    Operational Directives &amp; Field Scope *
                  </h3>
                  <span className="text-[10px] font-black text-purple-300 uppercase tracking-wider bg-purple-500/10 px-2.5 py-1 rounded-lg border border-purple-500/20">
                    {operationalTemplates.length === 0
                      ? "NO TEMPLATES CONFIGURED"
                      : `${operationalTemplates.length} TEMPLATE${operationalTemplates.length > 1 ? "S" : ""} CONFIGURED`}
                  </span>
                </div>

                {/* Dynamic Preset Cards */}
                <div className="space-y-2">
                  <label className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                    Quick Operational Presets (Contextual for {(selectedComplaint as any)?.issueTypeName || (selectedComplaint as any)?.issueType || selectedComplaint?.category || (selectedComplaint as any)?.departmentName || (selectedComplaint as any)?.department_name || "Sub-Issue"})
                  </label>

                  {isLoadingTemplates && (
                    <div className="p-4 text-center text-xs font-bold text-on-surface-variant">
                      Fetching contextual operational templates from database...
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
                              <p className="font-bold text-on-surface">THIS COMPLAINT TYPE DOES NOT REQUIRE A MUNICIPAL FIELD WORK ORDER</p>
                              <p className="text-[11px] text-on-surface-variant mt-0.5">
                                Sub-issue &quot;{(selectedComplaint as any)?.issueTypeName || (selectedComplaint as any)?.issueType || selectedComplaint?.title || 'Selected Sub-issue'}&quot; is categorized as an administrative/policy grievance.
                              </p>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-on-surface-variant flex items-start gap-3">
                          <span className="material-symbols-outlined text-rose-400 text-[20px] shrink-0 mt-0.5">error</span>
                          <div>
                            <p className="font-bold text-on-surface">NO OPERATIONAL PROCEDURES CONFIGURED</p>
                            <p className="text-[11px] text-on-surface-variant mt-0.5">
                              No pre-configured templates found for sub-issue &quot;{(selectedComplaint as any)?.issueTypeName || (selectedComplaint as any)?.issueType || selectedComplaint?.title || 'Selected Sub-issue'}&quot;. Enter custom directives manually below.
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
                                ? "border-purple-500 bg-purple-950/30 shadow-md ring-1 ring-purple-400/40"
                                : "border-outline-variant/60 bg-surface-container-low/40 hover:border-purple-500/40 hover:bg-surface-container-low"
                            }`}
                          >
                            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0 mt-0.5 border border-purple-500/30">
                              <span className="material-symbols-outlined text-[18px]">{tmpl.iconName || tmpl.icon || "construction"}</span>
                            </div>
                            <div className="space-y-1 overflow-hidden">
                              <p className="text-xs font-black text-on-surface truncate">{tmpl.title}</p>
                              <p className="text-[10px] text-on-surface-variant line-clamp-2 leading-relaxed">{tmpl.shortDescription || tmpl.directives}</p>
                              <div className="flex items-center justify-between text-[9px] font-bold text-purple-300 pt-1">
                                <span>Target: {tmpl.executionDurationHours} Hours</span>
                                {tmpl.issueTypeName && (
                                  <span className="text-on-surface-variant bg-surface-container-high px-1.5 py-0.5 rounded text-[8px] font-semibold border border-outline-variant/40">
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
                    <label htmlFor="wo-instructions" className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">
                      Detailed Field Directives *
                    </label>
                    {selectedTemplateMeta && (
                      <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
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
                    className="w-full p-4 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y leading-relaxed"
                  />
                </div>
              </div>

              {/* Schedule & SLA Target Execution Window */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/40 pb-3 flex items-center justify-between">
                  <h3 className="text-base font-black text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-on-surface-variant text-[20px]">calendar_clock</span>
                    Schedule &amp; Target SLA Execution Window
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-container-low text-on-surface font-black text-[10px] uppercase border border-outline-variant/50">
                    Target Execution: {activeExecutionHours} Hours
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="scheduled-date" className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                      Scheduled Start Date *
                    </label>
                    <input
                      id="scheduled-date"
                      type="datetime-local"
                      required
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full px-3.5 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="deadline-date" className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                      Completion Deadline *
                    </label>
                    <input
                      id="deadline-date"
                      type="datetime-local"
                      required
                      value={deadlineDate}
                      onChange={(e) => setDeadlineDate(e.target.value)}
                      className="w-full px-3.5 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-cyan-500"
                    />
                  </div>
                </div>
              </div>

              {/* Inspection Files Upload */}
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
                <div className="border-b border-outline-variant/40 pb-3">
                  <h3 className="text-base font-black text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-on-surface-variant text-[20px]">cloud_upload</span>
                    Site Inspection Photos &amp; Files
                  </h3>
                </div>

                <label className="border-2 border-dashed border-outline-variant/60 rounded-2xl p-6 text-center hover:border-cyan-500/60 transition-all bg-surface-container-low/30 cursor-pointer block group">
                  <input type="file" multiple onChange={handleFileUpload} className="hidden" />
                  <div className="w-10 h-10 rounded-2xl bg-surface-container text-on-surface flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform border border-outline-variant/50">
                    <span className="material-symbols-outlined text-[24px]">cloud_upload</span>
                  </div>
                  <p className="text-xs font-bold text-on-surface">Click to browse site inspection photos or attachments</p>
                </label>

                {attachments.length > 0 && (
                  <div className="space-y-2">
                    {attachments.map((file) => (
                      <div key={file.id} className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/60 flex items-center justify-between gap-3 text-xs">
                        <span className="font-bold text-on-surface truncate">{file.name}</span>
                        <button type="button" onClick={() => removeAttachment(file.id)} className="text-on-surface-variant hover:text-red-400">
                          <span className="material-symbols-outlined text-[18px]">close</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Persistent Dispatch Review Panel (NEUTRAL SLATE BASE WITH SEMANTIC ACCENTS) */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
              <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-xl space-y-4">
                <div className="flex items-center justify-between border-b border-outline-variant/40 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-on-surface-variant text-[20px]">send</span>
                    <h3 className="text-sm font-black text-on-surface uppercase tracking-wider">WORK ORDER DISPATCH REVIEW</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold text-[10px] uppercase">
                    {isSubmitting ? "CREATING..." : "READY TO DISPATCH"}
                  </span>
                </div>

                {/* Complete Traceability Chain Display */}
                <div className="space-y-3 text-xs">
                  {/* Citizen Complaint */}
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-wider block">CITIZEN COMPLAINT</span>
                    <p className="font-extrabold text-on-surface">{selectedComplaint.title}</p>
                    <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-1">
                      <span className="font-mono text-cyan-400 font-bold">#{(selectedComplaint as any).docketNumber || (selectedComplaint as any).docket_number || ((selectedComplaint as any).complaintId || (selectedComplaint as any).complaint_id)}</span>
                      <span>Ward: <strong className="text-on-surface">{selectedComplaint.ward}</strong></span>
                    </div>
                  </div>

                  {/* Category -> Sub-Issue -> Department Chain */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-0.5">
                      <span className="text-[9px] font-black text-on-surface-variant/70 uppercase tracking-wider block">CATEGORY</span>
                      <p className="font-bold text-on-surface truncate">{selectedComplaint.category || "General"}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-0.5">
                      <span className="text-[9px] font-black text-on-surface-variant/70 uppercase tracking-wider block">SUB-ISSUE</span>
                      <p className="font-bold text-on-surface truncate">{(selectedComplaint as any).issueType || (selectedComplaint as any).issue_type || "Field Grievance"}</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-0.5 text-[11px]">
                    <span className="text-[9px] font-black text-on-surface-variant/70 uppercase tracking-wider block">RESPONSIBLE DEPARTMENT</span>
                    <p className="font-extrabold text-on-surface">{(selectedComplaint as any).departmentName || (selectedComplaint as any).department_name || "Unassigned"}</p>
                  </div>

                  {/* Priority & SLA */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-0.5">
                      <span className="text-[9px] font-black text-on-surface-variant/70 uppercase tracking-wider block">PRIORITY</span>
                      <p className={`font-bold ${
                        selectedComplaint.priority === "CRITICAL" ? "text-red-400" :
                        selectedComplaint.priority === "HIGH" ? "text-amber-400" :
                        "text-blue-400"
                      }`}>{selectedComplaint.priority || "HIGH"}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-0.5">
                      <span className="text-[9px] font-black text-on-surface-variant/70 uppercase tracking-wider block">SLA REMAINING</span>
                      <p className={`font-bold ${
                        (selectedComplaint as any).slaHealth === "OVERDUE" ? "text-rose-400" :
                        (selectedComplaint as any).slaHealth === "APPROACHING_SLA" ? "text-amber-400" :
                        "text-emerald-400"
                      }`}>
                        {(selectedComplaint as any).slaRemainingHours !== null ? `${Math.round((selectedComplaint as any).slaRemainingHours)}h remaining` : "ON TRACK"}
                      </p>
                    </div>
                  </div>

                  {/* Assigned Execution Provider (PURPLE ACCENT) */}
                  <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-1">
                    <span className="text-[10px] font-black text-purple-300 uppercase tracking-wider block">ASSIGNED EXECUTION PROVIDER</span>
                    {selectedProviderMeta ? (
                      <div>
                        <p className="font-black text-sm text-on-surface">{selectedProviderMeta.name}</p>
                        <p className="text-[11px] text-purple-300 font-medium">{selectedProviderMeta.specialization}</p>
                        <div className="text-[10px] text-on-surface-variant pt-1 flex items-center justify-between">
                          <span>Type: <strong>{selectedProviderMeta.providerType}</strong></span>
                          <span>Active Workload: <strong>{selectedProviderMeta.currentWorkload} orders</strong></span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-amber-400 italic">No execution provider selected yet</p>
                    )}
                  </div>

                  {/* Operational Procedure & Execution Window */}
                  <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-wider block">OPERATIONAL PROCEDURE</span>
                    <p className="font-extrabold text-on-surface">{selectedTemplateMeta?.title || "Custom Repair Directives"}</p>
                    <p className="text-[10px] text-on-surface-variant line-clamp-2 italic pt-0.5">{instructions || "No directives entered"}</p>
                  </div>

                  <div className="p-3 rounded-xl bg-surface-container-low border border-outline-variant/50 space-y-1">
                    <span className="text-[10px] font-black text-on-surface-variant uppercase tracking-wider block">TARGET EXECUTION WINDOW</span>
                    <p className="font-extrabold text-on-surface text-sm">{activeExecutionHours} Hours</p>
                  </div>
                </div>

                {/* Submit & Dispatch Action Button (Established Primary Action Blue/Cyan) */}
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={!selectedComplaint || !provider || eligibleProviders.length === 0 || !instructions.trim() || isSubmitting}
                  isLoading={isSubmitting}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-black text-xs uppercase tracking-wider rounded-xl h-12 shadow-lg flex items-center justify-center gap-2 mt-4 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  {isSubmitting ? "Dispatching Work Order..." : "Confirm & Dispatch Work Order"}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
