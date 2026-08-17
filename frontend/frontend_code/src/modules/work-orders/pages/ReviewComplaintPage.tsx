import { useState, useEffect, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useComplaintDetail } from "@/modules/complaints/hooks/useComplaintDetail";
import { confirmComplaint } from "@/modules/complaints/api";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { useDepartments } from "@/modules/departments/hooks/useDepartments";
import { useCreateAssignment } from "@/modules/assignments/hooks/useAssignments";
import { workOrdersApi } from "../api";
import { AssignmentRole, PriorityLevel, SeverityLevel, ComplaintStatus } from "@/types/enums";


// ─── Types ────────────────────────────────────────────────────────────────────
type UISeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

interface ContractorOption {
  id: string;
  name: string;
  rating: number;
  availability: string;
  busy: boolean;
  workload: string;
}

const DEPARTMENTS = ["Public Works (PWD)", "Traffic Police", "Water & Sewage"];

const PRIORITIES = [
  { value: "1", label: "Priority 1 (Immediate)" },
  { value: "2", label: "Priority 2 (Within 24 Hours)" },
  { value: "3", label: "Priority 3 (Within 3 Days)" },
  { value: "4", label: "Priority 4 (Within a Week)" },
];

// ─── Severity chip colours ────────────────────────────────────────────────────
const SEVERITY_STYLES: Record<UISeverity, { active: string; dot: string }> = {
  LOW:      { active: "border-emerald-600 bg-emerald-50 text-emerald-800", dot: "bg-emerald-500" },
  MEDIUM:   { active: "border-amber-500  bg-amber-50  text-amber-800",    dot: "bg-amber-400"  },
  HIGH:     { active: "border-blue-600   bg-blue-50   text-blue-800",     dot: "bg-blue-500"   },
  CRITICAL: { active: "border-red-600    bg-red-50    text-red-800",      dot: "bg-red-500"    },
};

// ─── Component ────────────────────────────────────────────────────────────────
export function ReviewComplaintPage() {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const numId    = parseInt(id ?? "1", 10) || 1;

  const { complaint } = useComplaintDetail(numId);
  const c = complaint.data;

  // Dispatch form state
  const [severity,    setSeverity]    = useState<UISeverity>("HIGH");
  const [dispatchPri, setDispatchPri] = useState("2");

  const { data: dbDepartments = [], isLoading: loadingDepts } = useDepartments();
  const [department,  setDepartment]  = useState("");
  const createAssignmentMutation = useCreateAssignment();

  /* Fetch live execution providers */
  const { data: liveProviders, isLoading: loadingProviders, isError: providersError } = useQuery({
    queryKey: ["execution-providers"],
    queryFn: () => workOrdersApi.listExecutionProviders(),
  });

  const contractorOptions: ContractorOption[] = (liveProviders && liveProviders.length > 0)
    ? liveProviders.map((ep: any) => ({
        id: String(ep.userId),
        name: ep.organizationName || ep.fullName,
        rating: 4.5,
        availability: (ep.currentWorkload ?? 0) < 3 ? "Available Now" : `Busy (${ep.currentWorkload} Jobs)`,
        busy: (ep.currentWorkload ?? 0) >= 3,
        workload: `${ep.currentWorkload ?? 0} active`,
      }))
    : [];

  const [contractor, setContractor] = useState<string>("");

  useEffect(() => {
    if (contractorOptions.length > 0 && (!contractor || !contractorOptions.some(c => c.id === contractor))) {
      setContractor(contractorOptions[0].id);
    } else if (contractorOptions.length === 0) {
      setContractor("");
    }
  }, [contractorOptions, contractor]);

  useEffect(() => {
    if (dbDepartments.length > 0 && !department) {
      setDepartment((dbDepartments[0] as any).departmentName || dbDepartments[0].name);
    }
  }, [dbDepartments, department]);

  const departmentOptions = dbDepartments.length > 0
    ? dbDepartments.map((d) => (d as any).departmentName || d.name)
    : DEPARTMENTS;

  const [notes,       setNotes]       = useState("");
  const [loading,     setLoading]     = useState(false);
  const [showReject,  setShowReject]  = useState(false);

  const handleDispatch = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Resolve department ID
      const selectedDept = (dbDepartments as any[]).find(
        (d) => ((d as any).departmentName || d.name) === department
      );
      const departmentId = selectedDept?.departmentId;
      if (!departmentId) {
        throw new Error("Department ID not found");
      }

      // Map priority
      const priorityMap: Record<string, PriorityLevel> = {
        "1": PriorityLevel.LOW,
        "2": PriorityLevel.MEDIUM,
        "3": PriorityLevel.HIGH,
        "4": PriorityLevel.CRITICAL,
      };
      const mappedPriority = priorityMap[dispatchPri] || PriorityLevel.MEDIUM;

      // Map severity to backend string enums locally
      const severityMap: Record<UISeverity, SeverityLevel> = {
        "LOW": SeverityLevel.MINOR,
        "MEDIUM": SeverityLevel.MODERATE,
        "HIGH": SeverityLevel.SEVERE,
        "CRITICAL": SeverityLevel.HAZARDOUS,
      };
      const mappedSeverity = severityMap[severity as UISeverity] || SeverityLevel.MODERATE;

      // If the complaint is currently SUBMITTED or ACKNOWLEDGED, confirm it first to transition to CONFIRMED status
      if (c?.status === ComplaintStatus.SUBMITTED || c?.status === ComplaintStatus.ACKNOWLEDGED) {
        await confirmComplaint(numId);
      }

      // Create Assignment
      const assignment = await createAssignmentMutation.mutateAsync({
        complaintId: numId,
        body: {
          departmentId,
          role: AssignmentRole.OWNER,
          priority: mappedPriority,
          severity: mappedSeverity,
          completionDeadline: undefined,
        },
      });

      toast.success("Assignment created successfully");
      navigate(ROUTES.CREATE_WORK_ORDER, {
        state: { complaintId: numId, assignmentId: assignment.assignmentId, executionProviderId: contractor },
      });
    } catch (err) {
      console.error(err);
      toast.error((err as any).message ?? "Failed to create assignment");
    } finally {
      setLoading(false);
    }
  };

  const isDispatchDisabled = loading || loadingProviders || contractorOptions.length === 0 || !contractor;

  const handleReject = () => {
    toast.warning("Complaint rejected.");
    navigate(ROUTES.COMPLAINT_LIST);
  };

  const submittedAt = c?.createdAt
    ? new Date(c.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
    : "Oct 24, 11:42 AM";

  return (
    <div className="space-y-0 pb-12">

      {/* ── Breadcrumbs ────────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant/70 mb-4" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate("/dashboard")} className="hover:text-primary transition-colors">Dashboard</button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <button type="button" onClick={() => navigate(ROUTES.COMPLAINT_LIST)} className="hover:text-primary transition-colors">Complaints</button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary font-bold">
          Review #{c?.docketNumber ?? `CMP-${String(numId).padStart(5, "0")}`}
        </span>
      </nav>

      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
          Complaint Review &amp; Assignment
        </h1>
        <div className="flex items-center gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setShowReject(true)}
            className="h-10 px-5 border-outline-variant/60 font-semibold rounded-xl text-on-surface hover:border-red-300 hover:text-red-600 flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
            Reject
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleDispatch}
            isLoading={loading}
            disabled={isDispatchDisabled}
            className="h-10 px-5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 disabled:opacity-50 disabled:pointer-events-none"
          >
            <span className="material-symbols-outlined text-[18px]">bolt</span>
            Approve and Dispatch
          </Button>
        </div>
      </div>

      {/* ── 65/35 Body ─────────────────────────────────────────────────────── */}
      <form onSubmit={handleDispatch} className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">

        {/* ════════════════════ LEFT PANEL ════════════════════ */}
        <div className="space-y-5">

          {/* Visual Evidence Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">photo_library</span>
                <h3 className="text-title-sm font-bold text-on-surface">Visual Evidence</h3>
              </div>
              <span className="text-xs text-on-surface-variant font-medium">
                Submitted on {submittedAt}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {/* Photo 1 – pothole (referenced from mockup) */}
              <div className="rounded-xl overflow-hidden aspect-video bg-slate-200 col-span-1">
                <img
                  src="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=70"
                  alt="Site evidence – pothole"
                  className="w-full h-full object-cover"
                />
              </div>
              {/* Photo 2 */}
              <div className="rounded-xl overflow-hidden aspect-video bg-slate-200 col-span-1">
                <img
                  src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&auto=format&fit=crop&q=70"
                  alt="Site evidence – road damage"
                  className="w-full h-full object-cover"
                />
              </div>
              {/* Photo add slot */}
              <div className="rounded-xl aspect-video bg-surface-container-low border-2 border-dashed border-outline-variant/60 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-primary/60 transition-colors">
                <span className="material-symbols-outlined text-[28px] text-on-surface-variant/50">add_photo_alternate</span>
                {/* TODO: Connect image upload endpoint. */}
              </div>
            </div>
          </div>

          {/* Complaint Info + Map (side-by-side on md+) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Complaint Info */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
              <span className="inline-flex items-center px-3 py-1 rounded-md bg-blue-100 text-blue-800 text-[11px] font-extrabold uppercase tracking-wider">
                INFRASTRUCTURE
              </span>
              <h3 className="text-title-md font-extrabold text-on-surface leading-snug">
                {(c as any)?.category ?? "Severely Damaged Roadway"}
              </h3>
              <p className="text-body-sm text-on-surface-variant leading-relaxed">
                {c?.description ?? "Extremely large pothole at the intersection of Maple and 4th. It's approximately 3 feet wide and several inches deep. Cars are swerving into the opposite lane to avoid it, which is creating a dangerous traffic situation. There have already been two instances of flat tires this morning."}
              </p>
              <div className="space-y-2.5 pt-2 border-t border-outline-variant/30">
                <div className="flex items-center gap-2 text-body-sm">
                  <span className="material-symbols-outlined text-primary text-[18px]">location_on</span>
                  <div>
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase block">Location</span>
                    <span className="font-semibold text-on-surface">
                      {(c as any)?.location ?? "Intersection of Maple Ave & 4th Street"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-body-sm">
                  <span className="material-symbols-outlined text-primary text-[18px]">person</span>
                  <div>
                    <span className="text-[10px] font-bold text-on-surface-variant uppercase block">Reporter</span>
                    <span className="font-semibold text-on-surface">Amit Kumar (Verified Citizen)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* GIS Map Preview */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden relative min-h-[240px]">
              {/* Dotted grid simulation */}
              <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] opacity-60" />
              {/* Coloured city-map-like blobs */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-52 h-52 rounded-full bg-emerald-100/60 border border-emerald-200" />
              </div>
              <div className="absolute inset-0 flex items-center justify-center translate-x-8 -translate-y-6">
                <div className="w-28 h-28 rounded-full bg-blue-100/50 border border-blue-200" />
              </div>
              {/* Red pin */}
              <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg ring-2 ring-white">
                  <span className="material-symbols-outlined text-[18px]">location_on</span>
                </div>
                <div className="mt-1 px-2.5 py-1 bg-white rounded-lg border border-outline-variant/40 shadow text-[10px] font-bold text-on-surface whitespace-nowrap">
                  COORDINATES<br />
                  <span className="text-primary">28.6139° N, 77.2090° E</span>
                </div>
              </div>
              {/* TODO: Integrate GIS map viewer. */}
            </div>
          </div>

          {/* Status History Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">history</span>
              <h3 className="text-title-sm font-bold text-on-surface">Status History</h3>
            </div>

            <div className="relative ml-3 border-l-2 border-outline-variant/40 pl-6 space-y-5">
              {[
                { label: "Assigned to Review",    sub: "Allocated to your queue for classification.",          time: "10 mins ago",  active: true  },
                { label: "Verification Complete", sub: "Automated GIS system confirmed duplicate check.",      time: "24 mins ago",  active: false },
                { label: "Complaint Registered",  sub: "Citizen Amit Kumar submitted via Mobile App.",         time: "45 mins ago",  active: false },
              ].map((step, i) => (
                <div key={i} className="relative">
                  <div className={`absolute -left-[31px] top-0.5 w-4 h-4 rounded-full flex items-center justify-center border-2 ${
                    step.active ? "bg-blue-600 border-blue-600" : "bg-surface border-outline-variant/60"
                  }`}>
                    {step.active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-body-sm font-bold text-on-surface">{step.label}</p>
                      <p className="text-[12px] text-on-surface-variant mt-0.5">{step.sub}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-on-surface-variant/80 shrink-0">{step.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ════════════════════ RIGHT PANEL ════════════════════ */}
        <div className="space-y-0">
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-5 sticky top-4">
            {/* Panel header */}
            <div className="flex items-start gap-3 pb-4 border-b border-outline-variant/30">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">send</span>
              </div>
              <div>
                <h3 className="text-title-sm font-bold text-on-surface">Dispatch Configuration</h3>
                <p className="text-[12px] text-on-surface-variant mt-0.5">Define parameters for immediate execution</p>
              </div>
            </div>

            {/* Incident Severity */}
            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">
                INCIDENT SEVERITY
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(["LOW", "MEDIUM", "HIGH", "CRITICAL"] as UISeverity[]).map((sev) => {
                  const s = SEVERITY_STYLES[sev];
                  const isActive = severity === sev;
                  return (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setSeverity(sev)}
                      className={`py-2 rounded-lg border text-[11px] font-bold transition-all flex flex-col items-center gap-1 ${
                        isActive ? s.active : "border-outline-variant/50 text-on-surface-variant hover:bg-surface-container-low"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                      {sev}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dispatch Priority */}
            <div>
              <label htmlFor="dispatch-priority" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block mb-1.5">
                DISPATCH PRIORITY
              </label>
              <select
                id="dispatch-priority"
                value={dispatchPri}
                onChange={(e) => setDispatchPri(e.target.value)}
                className="w-full px-3 h-10 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Assign Department */}
            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">
                ASSIGN DEPARTMENT
              </p>
              <div className="flex flex-wrap gap-2">
                {loadingDepts ? (
                  <span className="text-[12px] text-on-surface-variant">Loading departments...</span>
                ) : departmentOptions.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setDepartment(dept)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      department === dept
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-surface-container-low text-on-surface border-outline-variant/40 hover:border-blue-400"
                    }`}
                  >
                    {dept}
                  </button>
                ))}
              </div>
            </div>

            {/* Execution Team (Contractor) */}
            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">
                EXECUTION TEAM (CONTRACTOR)
              </p>
              <div className="space-y-2.5">
                {loadingProviders ? (
                  <p className="text-xs text-on-surface-variant p-3 bg-surface-container-low rounded-xl">
                    Loading execution providers...
                  </p>
                ) : providersError ? (
                  <p className="text-xs text-red-600 p-3 bg-red-50 border border-red-200 rounded-xl font-medium">
                    Failed to load execution providers. Please try again.
                  </p>
                ) : contractorOptions.length === 0 ? (
                  <p className="text-xs text-amber-800 p-3 bg-amber-50 border border-amber-200 rounded-xl font-medium">
                    No execution providers available.
                  </p>
                ) : (
                  contractorOptions.map((ct) => {
                    const isSelected = contractor === ct.id;
                    return (
                      <label
                        key={ct.id}
                        className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? "border-blue-600 bg-blue-50/40 ring-1 ring-blue-500/30"
                            : "border-outline-variant/40 hover:bg-surface-container-low"
                        }`}
                      >
                        <input
                          type="radio"
                          name="contractor"
                          value={ct.id}
                          checked={isSelected}
                          onChange={() => setContractor(ct.id)}
                          className="w-4 h-4 accent-blue-600"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-body-sm font-bold text-on-surface truncate">{ct.name}</p>
                            <span className="text-[10px] font-semibold text-on-surface-variant shrink-0">Load</span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[11px] text-amber-600 font-bold">★ {ct.rating}</span>
                            <span className="text-[11px] text-on-surface-variant">•</span>
                            <span className={`text-[11px] font-semibold ${ct.busy ? "text-orange-600" : "text-emerald-700"}`}>
                              {ct.availability}
                            </span>
                          </div>
                          {/* Workload bar */}
                          <div className="mt-1.5 h-1.5 rounded-full bg-outline-variant/30 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${ct.busy ? "bg-orange-400 w-[65%]" : "bg-emerald-500 w-[30%]"}`}
                            />
                          </div>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            {/* Internal Instructions */}
            <div>
              <label htmlFor="dispatch-notes" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block mb-1.5">
                INTERNAL INSTRUCTIONS
              </label>
              <textarea
                id="dispatch-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add specific notes for the contractor..."
                className="w-full p-3 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            {/* Primary CTA */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={loading}
              disabled={isDispatchDisabled}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md tracking-wide flex items-center justify-center gap-2 text-base disabled:opacity-50 disabled:pointer-events-none"
            >
              <span className="material-symbols-outlined text-[20px]">send</span>
              Confirm &amp; Dispatch Team
            </Button>
          </div>
        </div>
      </form>

      {/* ── Reject Confirmation Modal ───────────────────────────────────────── */}
      {showReject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowReject(false); }}
        >
          <div className="bg-surface rounded-2xl shadow-2xl p-7 max-w-sm w-full space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-red-600 text-[22px]">cancel</span>
              </div>
              <div>
                <h2 id="reject-dialog-title" className="text-title-md font-extrabold text-on-surface">
                  Reject Complaint
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  #{c?.docketNumber ?? "CMP-89422"}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-body-sm text-red-900">
              This will mark the complaint as <strong>REJECTED</strong> and notify the citizen.
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setShowReject(false)}
                className="flex-1 h-10 rounded-xl border-outline-variant/60 font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleReject}
                className="flex-1 h-10 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl"
              >
                Confirm Reject
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
