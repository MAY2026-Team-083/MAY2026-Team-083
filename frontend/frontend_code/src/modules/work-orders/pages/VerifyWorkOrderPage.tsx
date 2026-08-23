import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useWorkOrderDetail } from "../hooks/useWorkOrderDetail";
import { useVerifyWorkOrder } from "../hooks/useVerifyWorkOrder";
import { type VerifyWorkOrderPayload } from "../schemas";
import { WorkStatus } from "@/types/enums";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";

// ─── Approval Modal ───────────────────────────────────────────────────────────
interface ApprovalDialogProps {
  workOrderId: string;
  onCancel: () => void;
  onConfirm: () => void;
  isPending: boolean;
}

function ApprovalDialog({ workOrderId, onCancel, onConfirm, isPending }: ApprovalDialogProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="approve-dialog-title"
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="bg-surface rounded-2xl shadow-2xl p-7 max-w-sm w-full space-y-5 animate-in fade-in duration-200">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-emerald-600 text-[26px]">check_circle</span>
          </div>
          <div>
            <h2 id="approve-dialog-title" className="text-title-md font-extrabold text-on-surface">
              Confirm Approval
            </h2>
            <p className="text-body-sm text-on-surface-variant font-semibold">
              Work Order: {workOrderId}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant/40 text-body-sm text-on-surface-variant leading-relaxed">
          This will mark the complaint as{" "}
          <span className="text-emerald-600 font-extrabold">VERIFIED</span>{" "}
          and notify the citizen.
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl border-outline-variant/60 font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={onConfirm}
            isLoading={isPending}
            className="flex-1 h-11 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md"
          >
            Confirm &amp; Notify
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export const VerifyWorkOrderPage: React.FC = () => {
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();
  const woId     = id ?? "";

  const { data: wo, isLoading, isError } = useWorkOrderDetail(woId);
  const { mutateAsync: verifyWorkOrder, isPending } = useVerifyWorkOrder(woId);

  const [showApprove,  setShowApprove]  = useState(false);
  const [showReturn,   setShowReturn]   = useState(false);
  const [showReject,   setShowReject]   = useState(false);
  const [remarks,      setRemarks]      = useState("");
  const [remarkError,  setRemarkError]  = useState("");
  const [inspNotes,    setInspNotes]    = useState("");

  // ─── Handlers ──────────────────────────────────────────────────────────────
  const fireVerify = async (payload: VerifyWorkOrderPayload) => {
    try {
      await verifyWorkOrder(payload);
      navigate(ROUTES.WORK_ORDER_LIST);
    } catch (err) {
      console.error("Verify work order failed:", err);
    }
  };

  const handleApproveConfirm = () => fireVerify({ action: "APPROVE", remarks: inspNotes });

  const handleReturn = () => {
    if (!remarks.trim()) { setRemarkError("Remarks required for Return."); return; }
    setRemarkError("");
    fireVerify({ action: "RETURN_FOR_CORRECTION", remarks });
  };

  const handleReject = () => {
    if (!remarks.trim()) { setRemarkError("Remarks required for Reject."); return; }
    setRemarkError("");
    fireVerify({ action: "REJECT", remarks });
  };

  // ─── Loading / Error shells ─────────────────────────────────────────────────
  if (isLoading) return (
    <div className="flex items-center justify-center py-24">
      <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );

  if (isError || !wo) return (
    <div className="p-10 text-center">
      <p className="text-red-500 font-bold text-lg">Failed to load work order.</p>
      <Button type="button" variant="outline" onClick={() => navigate(-1)} className="mt-4 rounded-xl">← Back</Button>
    </div>
  );

  const isOverdue = wo.deadline ? new Date(wo.deadline) < new Date() : false;
  const deadlineStr = wo.deadline ? new Date(wo.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
  const completedDate = wo.updatedAt ? new Date(wo.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Jul 16, 2026";

  return (
    <div className="space-y-6 pb-12">

      {/* ── Breadcrumb ─────────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant/70" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate("/dashboard")} className="hover:text-primary">Work Orders</button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary font-bold">Work Order Review</span>
      </nav>

      {/* ── Page Header ────────────────────────────────────────────────────── */}
      <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
        Verify Completion — {wo.orderNumber}
      </h1>

      {/* ── 2-column Grid ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">

        {/* ══════════ LEFT PANEL ══════════ */}
        <div className="space-y-5">

          {/* Complaint Info Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <h3 className="text-title-sm font-bold text-on-surface pb-3 border-b border-outline-variant/30">
              Complaint Info
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
              {[
                { label: "Complaint ID",  value: <span className="text-primary font-extrabold">{wo.complaintId ?? "CS-2026-000801"}</span> },
                { label: "Department",   value: wo.departmentName },
                { label: "Category",     value: wo.category },
                { label: "Location",     value: typeof wo.location === "string" ? wo.location : (wo.location as any)?.address ?? "Roads" },
                { label: "Exec. Team",   value: wo.workerName },
                { label: "Completion Date", value: completedDate },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">{label}</p>
                  <p className="font-bold text-on-surface mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Proof Review (Before / After Gallery) */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <h3 className="text-title-sm font-bold text-on-surface pb-3 border-b border-outline-variant/30">
              Proof Review
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-2">BEFORE</p>
                {wo.evidence?.beforeImages && wo.evidence.beforeImages.length > 0 ? (
                  <div className="space-y-2">
                    {wo.evidence.beforeImages.slice(0, 2).map((src: string, i: number) => (
                      <div key={i} className="aspect-video rounded-xl overflow-hidden bg-slate-100 border border-outline-variant/40">
                        <img src={src} alt={`Before ${i + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="aspect-video rounded-xl bg-slate-100 border-2 border-dashed border-outline-variant/60 flex flex-col items-center justify-center">
                    <img
                      src="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=400&auto=format&fit=crop&q=60"
                      alt="Before – pothole damage"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                )}
              </div>

              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-2">AFTER</p>
                {wo.evidence?.afterImages && wo.evidence.afterImages.length > 0 ? (
                  <div className="space-y-2">
                    {wo.evidence.afterImages.slice(0, 2).map((src: string, i: number) => (
                      <div key={i} className="aspect-video rounded-xl overflow-hidden bg-slate-100 border border-outline-variant/40">
                        <img src={src} alt={`After ${i + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="aspect-video rounded-xl bg-slate-100 border-2 border-dashed border-outline-variant/60 flex flex-col items-center justify-center text-on-surface-variant/60 text-body-sm">
                    <img
                      src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&auto=format&fit=crop&q=60"
                      alt="After – repairs in progress"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Inspection Notes */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-3">
            <h3 className="text-title-sm font-bold text-on-surface">
              Inspection Notes
            </h3>
            <p className="text-body-sm text-on-surface-variant">
              {wo.description ?? "Enter your inspection observations below before approving or rejecting."}
            </p>
            <textarea
              rows={3}
              value={inspNotes}
              onChange={(e) => setInspNotes(e.target.value)}
              placeholder="Enter inspection notes here..."
              className="w-full p-3 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>
        </div>

        {/* ══════════ RIGHT PANEL ══════════ */}
        <div className="space-y-4">

          {/* Status Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <h3 className="text-title-sm font-bold text-on-surface pb-3 border-b border-outline-variant/30">Status</h3>

            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">CURRENT STATUS</p>
              <div className="flex items-center gap-2">
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${
                  wo.status === WorkStatus.COMPLETED ? "bg-emerald-500" :
                  wo.status === WorkStatus.IN_PROGRESS ? "bg-blue-500" :
                  wo.status === WorkStatus.PENDING ? "bg-amber-500" : "bg-slate-400"
                }`} />
                <span className="text-title-sm font-extrabold text-orange-600">
                  {wo.status?.replace(/_/g, " ") ?? "AWAITING OFFICER REVIEW"}
                </span>
              </div>
            </div>

            {isOverdue && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-body-sm text-red-900">
                <span className="material-symbols-outlined text-[18px] text-red-600 shrink-0">warning</span>
                <span>This work order is <strong>overdue</strong>. Deadline was {deadlineStr}.</span>
              </div>
            )}

            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1">COMPLETION SUMMARY</p>
              <p className="text-body-sm text-on-surface-variant">
                {wo.timeline && wo.timeline.length > 0
                  ? `${wo.timeline.length} status updates recorded.`
                  : "Work completed by execution team. Awaiting officer sign-off."}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => setShowApprove(true)}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
                Approve Completion
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => { setShowReturn(true); setRemarkError(""); }}
                className="w-full h-10 border-amber-300 text-amber-700 hover:bg-amber-50 font-semibold rounded-xl flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">undo</span>
                Return for Correction
              </Button>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => { setShowReject(true); setRemarkError(""); }}
                className="w-full h-10 border-red-200 text-red-600 hover:bg-red-50 font-semibold rounded-xl flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">cancel</span>
                Reject
              </Button>
            </div>
          </div>

          {/* Policy Note Card */}
          <div className="bg-blue-50 rounded-2xl border border-blue-200 p-4 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600 text-[18px]">info</span>
              <p className="text-body-sm font-bold text-blue-800">Policy Note</p>
            </div>
            <p className="text-[12px] text-blue-700 leading-relaxed">
              Completion approval must satisfy the quality standards of the supervising department for verification.
            </p>
          </div>
        </div>
      </div>

      {/* ── Approve Modal ───────────────────────────────────────────────────── */}
      {showApprove && (
        <ApprovalDialog
          workOrderId={wo.orderNumber || wo.docketNumber || String(wo.workOrderId || "WO-001")}
          onCancel={() => setShowApprove(false)}
          onConfirm={handleApproveConfirm}
          isPending={isPending}
        />
      )}

      {/* ── Return / Reject Modal ───────────────────────────────────────────── */}
      {(showReturn || showReject) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="action-dialog-title"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) { setShowReturn(false); setShowReject(false); } }}
        >
          <div className="bg-surface rounded-2xl shadow-2xl p-7 max-w-sm w-full space-y-5">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${showReturn ? "bg-amber-100" : "bg-red-100"}`}>
                <span className={`material-symbols-outlined text-[22px] ${showReturn ? "text-amber-600" : "text-red-600"}`}>
                  {showReturn ? "undo" : "cancel"}
                </span>
              </div>
              <div>
                <h2 id="action-dialog-title" className="text-title-md font-extrabold text-on-surface">
                  {showReturn ? "Return for Correction" : "Reject Work Order"}
                </h2>
                <p className="text-body-sm text-on-surface-variant font-semibold">{wo.orderNumber}</p>
              </div>
            </div>

            <div>
              <label htmlFor="action-remarks" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                REMARKS <span className="text-red-500">*</span>
              </label>
              <textarea
                id="action-remarks"
                rows={3}
                value={remarks}
                onChange={(e) => { setRemarks(e.target.value); setRemarkError(""); }}
                placeholder={showReturn ? "Describe corrections needed..." : "Reason for rejection..."}
                className={`w-full p-3 text-body-sm bg-surface-container-lowest border rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none ${remarkError ? "border-red-500" : "border-outline-variant"}`}
              />
              {remarkError && <p className="text-red-500 text-xs mt-1">{remarkError}</p>}
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => { setShowReturn(false); setShowReject(false); setRemarkError(""); }}
                disabled={isPending}
                className="flex-1 h-10 rounded-xl border-outline-variant/60 font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={showReturn ? handleReturn : handleReject}
                isLoading={isPending}
                className={`flex-1 h-10 font-bold rounded-xl text-white ${showReturn ? "bg-amber-500 hover:bg-amber-600" : "bg-red-600 hover:bg-red-700"}`}
              >
                {showReturn ? "Return" : "Reject"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
