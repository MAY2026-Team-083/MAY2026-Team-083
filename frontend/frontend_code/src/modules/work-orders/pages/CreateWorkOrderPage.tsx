import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useCreateWorkOrder } from "../hooks/useCreateWorkOrder";
import { Button } from "@/components/ui/Button";

import { Priority } from "@/types/enums";

export function CreateWorkOrderPage() {
  const navigate = useNavigate();
  const createWorkOrderMutation = useCreateWorkOrder();

  const [provider, setProvider] = useState("Team Alpha (Apex Infra Solutions)");
  const [scheduledDate, setScheduledDate] = useState("2026-07-28T09:00");
  const [deadlineDate, setDeadlineDate] = useState("2026-07-30T18:00");
  const [instructions, setInstructions] = useState("");
  const [_isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Trigger existing mutation
    createWorkOrderMutation.mutate(
      {
        complaintId: "1",
        departmentId: "1",
        executionProviderId: "10",
        priority: Priority.HIGH,
        scheduledDate: new Date(scheduledDate).toISOString(),
        deadline: new Date(deadlineDate).toISOString(),
        instructions: instructions || "Repair pothole near Landmark Mall entrance.",
      },
      {
        onSuccess: () => {
          setIsSubmitting(false);
          alert("Work Order Created Successfully!");
          navigate(ROUTES.WORK_ORDER_LIST);
        },
        onError: (err) => {
          setIsSubmitting(false);
          console.error("Failed to create work order:", err);
          navigate(ROUTES.WORK_ORDER_LIST);
        },
      }
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* ── Breadcrumbs ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant/70">
        <button type="button" onClick={() => navigate(ROUTES.COMPLAINT_LIST)} className="hover:text-primary">
          Complaints
        </button>
        <span>&rsaquo;</span>
        <button type="button" onClick={() => navigate("/complaints/1")} className="hover:text-primary">
          CS-2026-000501
        </button>
        <span>&rsaquo;</span>
        <span className="text-primary font-bold">Create Work Order</span>
      </div>

      {/* ── Complaint Summary Card ───────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-title-lg font-extrabold text-on-surface">
              Complaint CS-2026-000501
            </h2>
            <span className="px-3 py-0.5 rounded-full bg-orange-100 text-orange-800 text-[11px] font-extrabold uppercase">
              &bull; HIGH PRIORITY
            </span>
          </div>
          <p className="text-body-sm text-on-surface-variant mt-1">
            Roads &amp; Footpaths &bull; Sector 4, Koramangala
          </p>
        </div>

        <div className="flex items-center gap-2 text-body-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-primary text-[20px]">location_on</span>
          <span>Sector 4, Koramangala</span>
        </div>
      </div>

      {/* ── Work Order Form Card (Matches Reference Image 2) ───────────── */}
      <form onSubmit={handleSubmit} className="bg-surface rounded-2xl border border-outline-variant/50 p-6 sm:p-8 shadow-sm space-y-6">
        {/* Execution Provider */}
        <div>
          <label htmlFor="ep-select" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
            EXECUTION PROVIDER
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              search
            </span>
            <select
              id="ep-select"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full pl-10 pr-4 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="Team Alpha (Apex Infra Solutions)">Team Alpha (Apex Infra Solutions)</option>
              <option value="Team Beta (Civic Repairs Ltd)">Team Beta (Civic Repairs Ltd)</option>
              <option value="Team Gamma (Municipal Works)">Team Gamma (Municipal Works)</option>
            </select>
          </div>
        </div>

        {/* Workload Warning Callout Banner */}
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-body-sm flex items-start gap-3">
          <span className="material-symbols-outlined text-[20px] text-amber-700 shrink-0 mt-0.5" aria-hidden="true">
            warning
          </span>
          <p className="leading-snug">
            <strong>Team Alpha</strong> currently has 5 active orders. Consider <strong>Team Beta</strong> for faster resolution.
          </p>
        </div>

        {/* Schedule & Deadline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="scheduled-date" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
              SCHEDULED DATE &amp; TIME
            </label>
            <input
              id="scheduled-date"
              type="datetime-local"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3.5 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label htmlFor="deadline-date" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
              COMPLETION DEADLINE <span className="text-error">*</span>
            </label>
            <input
              id="deadline-date"
              type="datetime-local"
              required
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="w-full px-3.5 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Instructions */}
        <div>
          <label htmlFor="wo-instructions" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
            INSTRUCTIONS
          </label>
          <textarea
            id="wo-instructions"
            rows={4}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Detail the specific scope of work, safety requirements, and equipment needed..."
            className="w-full p-3.5 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-y"
          />
        </div>

        {/* File Upload Dropzone */}
        <div>
          <div className="border-2 border-dashed border-outline-variant/80 rounded-xl p-6 text-center hover:border-primary/60 transition-colors bg-surface-container-lowest cursor-pointer">
            <span className="material-symbols-outlined text-[36px] text-primary mb-1" aria-hidden="true">
              cloud_upload
            </span>
            <p className="text-body-sm font-bold text-on-surface">Click to upload site photos or blueprints</p>
            <p className="text-[11px] text-on-surface-variant/70 mt-0.5">Max size: 10MB (PDF, JPG, PNG)</p>
            {/* TODO: Connect document upload endpoint. */}
          </div>
        </div>

        {/* Form Actions */}
        <div className="pt-4 border-t border-outline-variant/30 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => navigate(-1)}
            className="h-11 px-6 rounded-xl"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={_isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold h-11 px-8 rounded-xl shadow-md"
          >
            Create Work Order
          </Button>
        </div>
      </form>

      {/* ── Footer Metadata Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-surface p-4 rounded-2xl border border-outline-variant/50 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">map</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Zone</p>
            <p className="text-body-sm font-bold text-on-surface">Bengaluru East</p>
          </div>
        </div>

        <div className="bg-surface p-4 rounded-2xl border border-outline-variant/50 shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]">history</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Reported</p>
            <p className="text-body-sm font-bold text-on-surface">2h 14m ago</p>
          </div>
        </div>
      </div>
    </div>
  );
}
