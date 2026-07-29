import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useWorkOrderDetail } from "../hooks/useWorkOrderDetail";
import { WorkStatus, Priority } from "@/types/enums";
import { Button } from "@/components/ui/Button";

export const WorkOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const woId = id ?? "WO-2026-000801";

  const { data: workOrder, isLoading, isError } = useWorkOrderDetail(woId);

  const [selectedStatus, setSelectedStatus] = useState<string>("IN_PROGRESS");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);

  const handleUpdateStatusLog = () => {
    setIsUpdatingStatus(true);
    // TODO: Connect work status update mutation
    setTimeout(() => {
      setIsUpdatingStatus(false);
    }, 600);
  };

  const handleOpenMaps = (e: React.MouseEvent) => {
    e.preventDefault();
    // TODO: Connect Open Maps deep-link
    window.open(`https://maps.google.com/?q=12.9352,77.6245`, "_blank");
  };

  // Fallbacks for display
  const orderNumber = workOrder?.orderNumber ?? (woId.startsWith("WO-") ? woId : `WO-2026-000${woId}`);
  const complaintId = workOrder?.complaintId ? `CS-2026-000${workOrder.complaintId}` : "CS-2026-000501";
  const category = workOrder?.category ?? "Roads";
  const description = workOrder?.description ?? "Large pothole on main road causing traffic congestion and safety hazards for two-wheelers. The cavity is expanding rapidly due to recent rainfall.";
  const status = workOrder?.status ?? WorkStatus.IN_PROGRESS;
  const deadlineDateStr = workOrder?.deadline ? new Date(workOrder.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Jul 25, 2026";
  const assignedDateStr = workOrder?.createdAt ? new Date(workOrder.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Jul 18, 2026";
  const startedDateStr = "Jul 19, 2026";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (isError) {
    // Graceful fallback display if backend isn't returning data for this specific ID
  }

  return (
    <div className="space-y-6 pb-16">
      {/* ── Top Warning Banner ────────────────────────────────────────────── */}
      <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-900 px-6 py-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider -mx-6 -mt-6 mb-4">
        <span className="material-symbols-outlined text-[18px] text-amber-600">warning</span>
        <span>⚠ DEADLINE: {deadlineDateStr.toUpperCase()} — 6 DAYS REMAINING</span>
      </div>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => navigate(-1)}
            className="h-9 px-3 rounded-xl border-outline-variant/60 font-semibold text-on-surface hover:bg-surface-container-low"
          >
            ← Back
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
                Work Order #{orderNumber}
              </h1>
              <span className="px-2.5 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[11px] font-extrabold uppercase tracking-wide">
                {status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Layout Grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        {/* ════════════════════ LEFT COLUMN ════════════════════ */}
        <div className="space-y-6">
          {/* Reference Complaint Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">
                  REFERENCE COMPLAINT
                </p>
                <p className="text-lg font-extrabold text-on-surface mt-0.5">{complaintId}</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                {category}
              </span>
            </div>

            <p className="text-body-md text-on-surface-variant leading-relaxed">
              {description}
            </p>

            <div className="flex items-center gap-2 text-body-sm text-on-surface font-semibold pt-2 border-t border-outline-variant/30">
              <span className="material-symbols-outlined text-primary text-[18px]">location_city</span>
              <span>Ward 14 - Koramangala</span>
            </div>
          </div>

          {/* Officer Instructions Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-blue-700">
              <span className="material-symbols-outlined text-[20px]">assignment_turned_in</span>
              <h3 className="text-title-sm font-bold text-on-surface">Officer Instructions</h3>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/50 border-l-4 border-l-blue-600 text-body-md text-on-surface italic leading-relaxed">
              "Repair the 2m × 1.5m pothole. Use M30 grade concrete. Ensure a smooth finish to match existing asphalt levels. Barricade area before work begins and deploy safety cones."
            </div>
          </div>

          {/* Grid for Map + Priority/Severity + Before Photos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Map Card */}
            <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden flex flex-col">
              <div className="relative h-44 bg-slate-200 overflow-hidden">
                {/* GIS map simulation image */}
                <img
                  src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=600&auto=format&fit=crop&q=70"
                  alt="GIS Location Preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[11px] font-bold text-on-surface shadow-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-red-600 text-[14px]">location_on</span>
                  Live Location Pin
                </div>
                {/* TODO: Integrate GIS map viewer */}
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <p className="text-body-sm text-on-surface-variant font-medium">
                  80 Feet Rd, 4th Block, Koramangala, Bengaluru, Karnataka 560034
                </p>
                <button
                  type="button"
                  onClick={handleOpenMaps}
                  className="text-primary font-bold text-xs hover:underline flex items-center gap-1 self-start"
                >
                  Open in Maps
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </button>
                {/* TODO: Connect Open Maps deep-link */}
              </div>
            </div>

            {/* Right side of sub-grid: Priority/Severity & Before Photos */}
            <div className="space-y-6">
              {/* Priority + Severity */}
              <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm flex items-center justify-around text-center">
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">PRIORITY</p>
                  <p className="text-base font-extrabold text-red-600 mt-1 flex items-center justify-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-600" />
                    HIGH
                  </p>
                </div>
                <div className="h-8 w-px bg-outline-variant/40" />
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">SEVERITY</p>
                  <p className="text-base font-extrabold text-on-surface mt-1">MODERATE</p>
                </div>
              </div>

              {/* Before Photos (Evidence) */}
              <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-3">
                <h4 className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                  BEFORE PHOTOS (EVIDENCE)
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-100 border border-outline-variant/40">
                    <img
                      src="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=400&auto=format&fit=crop&q=70"
                      alt="Before evidence 1"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="aspect-video rounded-xl overflow-hidden bg-slate-100 border border-outline-variant/40">
                    <img
                      src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&auto=format&fit=crop&q=70"
                      alt="Before evidence 2"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ════════════════════ RIGHT SIDEBAR ════════════════════ */}
        <div className="space-y-6">
          {/* Work Status Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <h3 className="text-title-sm font-bold text-on-surface pb-3 border-b border-outline-variant/30">
              Work Status
            </h3>

            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5">
                CURRENT PROGRESS
              </p>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center gap-2 text-blue-700 font-extrabold text-sm uppercase tracking-wide">
                <span className="material-symbols-outlined text-[18px]">sync</span>
                IN PROGRESS
              </div>
            </div>

            <div>
              <label htmlFor="update-status" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                UPDATE STATUS
              </label>
              <select
                id="update-status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 h-10 text-body-sm bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="PENDING">PENDING</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="RETURNED">RETURNED</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 text-body-sm pt-2">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">ASSIGNED</p>
                <p className="font-bold text-on-surface mt-0.5">{assignedDateStr}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">STARTED</p>
                <p className="font-bold text-on-surface mt-0.5">{startedDateStr}</p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleUpdateStatusLog}
              isLoading={isUpdatingStatus}
              className="w-full h-11 border-outline-variant/60 font-bold rounded-xl text-on-surface hover:bg-surface-container-low"
            >
              Update Status Log
            </Button>
            {/* TODO: Connect work status update mutation */}
          </div>

          {/* Verification Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[24px]">hourglass_empty</span>
            </div>
            <h4 className="text-title-sm font-extrabold text-amber-800">Pending Review</h4>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Verification will be initiated once the completion proof is submitted.
            </p>
          </div>

          {/* Upload Completion Proof Sticky/Primary CTA */}
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => navigate(`/work-orders/${woId}/proof`)}
            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md flex items-center justify-center gap-2 text-base"
          >
            Upload Completion Proof
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default WorkOrderDetailPage;
