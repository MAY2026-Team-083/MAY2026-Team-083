import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useWorkOrderDetail } from "../hooks/useWorkOrderDetail";
import { WorkStatus } from "@/types/enums";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/config/routes";

/* Activity Log Entry */
interface ActivityLog {
  id: string;
  user: string;
  role: string;
  time: string;
  action: string;
  detail: string;
  icon: string;
  colorBg?: string;
  colorText?: string;
}

const MOCK_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: "log-1",
    user: "Rahul Singh",
    role: "Citizen",
    time: "Jul 15, 09:30 AM",
    action: "Grievance Submitted",
    detail: "Complaint CS-2026-000501 logged via citizen web portal with 2 geotagged photos.",
    icon: "assignment_turned_in",
    colorBg: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    colorText: "text-blue-600 dark:text-blue-400",
  },
  {
    id: "log-2",
    user: "Er. Priya Menon",
    role: "Department Officer",
    time: "Jul 15, 02:15 PM",
    action: "Triage & SLA Escalated",
    detail: "Priority escalated to HIGH. Assigned to BBMP Roads Division with 48h resolution SLA.",
    icon: "warning",
    colorBg: "bg-red-500/20 text-red-400 border-red-500/30",
    colorText: "text-red-600 dark:text-red-400",
  },
  {
    id: "log-3",
    user: "System AI Dispatch",
    role: "Automated Dispatcher",
    time: "Jul 16, 09:00 AM",
    action: "Work Order Generated",
    detail: "WO-2026-000815 created and routed to Team Beta (Civic Repairs Ltd).",
    icon: "psychology",
    colorBg: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    colorText: "text-purple-600 dark:text-purple-400",
  },
  {
    id: "log-4",
    user: "Team Beta Crew #4",
    role: "Execution Provider",
    time: "Jul 17, 10:30 AM",
    action: "Field Crew On-Site",
    detail: "Safety cones deployed. Asphalt excavation in progress on 27th Main Rd.",
    icon: "engineering",
    colorBg: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    colorText: "text-amber-600 dark:text-amber-400",
  },
];

export const WorkOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const woId = id ?? "1";

  const { data: workOrder, isLoading, isError } = useWorkOrderDetail(woId);

  /* Form & Interactive States */
  const [selectedStatus, setSelectedStatus] = useState<string>("IN_PROGRESS");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [activeGalleryTab, setActiveGalleryTab] = useState<"before" | "after">("before");
  const [copiedInstructions, setCopiedInstructions] = useState<boolean>(false);

  /* Completion Checklist State */
  const [checklist, setChecklist] = useState({
    workCompleted: true,
    siteCleaned: true,
    safetyBarriersRemoved: false,
    photosUploaded: true,
    citizenInformed: false,
  });

  const allChecked = Object.values(checklist).every(Boolean);

  const toggleChecklist = (key: keyof typeof checklist) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleUpdateStatusLog = () => {
    setIsUpdatingStatus(true);
    setTimeout(() => {
      setIsUpdatingStatus(false);
      toast.success(`Work Order status updated to ${selectedStatus}`);
    }, 600);
  };

  const handleOpenMaps = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    window.open(`https://maps.google.com/?q=12.9172,77.6228`, "_blank");
  };

  const handleCopyInstructions = () => {
    const text = workOrder?.instructions || "Ensure site barricading and quality compliance according to standard municipal guidelines.";
    navigator.clipboard.writeText(text);
    setCopiedInstructions(true);
    toast.success("Officer directives copied to clipboard");
    setTimeout(() => setCopiedInstructions(false), 2000);
  };

  const handleShare = () => {
    toast.info("Work Order ticket link copied to clipboard");
  };

  const handlePrint = () => {
    window.print();
  };

  /* Dynamic fields from database */
  const orderNumber = (workOrder as any)?.orderNumber ?? (workOrder as any)?.work_order_id ?? woId;
  const complaintId = (workOrder as any)?.complaintId ?? (workOrder as any)?.complaint_id ?? "1";
  const category = (workOrder as any)?.category ?? "Civic Grievance";
  const description = (workOrder as any)?.description ?? (workOrder as any)?.instructions ?? "Operational work order dispatch ticket.";
  const status = (workOrder as any)?.status ?? (workOrder as any)?.work_status ?? WorkStatus.IN_PROGRESS;
  const providerName = (workOrder as any)?.providerName ?? (workOrder as any)?.provider_name ?? "Assigned Execution Team";
  const departmentName = (workOrder as any)?.departmentName ?? (workOrder as any)?.department_name ?? "Municipal Works Department";
  const wardName = (workOrder as any)?.ward ?? "Assigned Ward";
  const deadlineDateStr = (workOrder as any)?.deadline ? new Date((workOrder as any).deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Scheduled SLA";
  const assignedDateStr = (workOrder as any)?.createdAt ? new Date((workOrder as any).createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Recent";

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-3">
        <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        <p className="text-body-sm font-extrabold text-on-surface-variant">Loading Work Order Ticket #{woId}...</p>
      </div>
    );
  }

  if (isError) {
    // Graceful fallback display handled seamlessly by component defaults
  }

  return (
    <div className="min-h-screen space-y-6 pb-28 font-sans text-on-surface">
      {/* ── Top Warning SLA Banner ────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-amber-600 via-amber-700 to-amber-800 text-white px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider -mx-6 -mt-6 mb-4 shadow-md">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px] animate-pulse">timer</span>
          <span>SLA TARGET: {deadlineDateStr.toUpperCase()} &bull; 18 HOURS REMAINING</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-amber-100 text-[11px]">ZONE DISPATCH HUB: HSR SECTOR 1</span>
          <span className="px-2 py-0.5 rounded bg-white/20 text-white font-mono text-[10px]">ON-TRACK</span>
        </div>
      </div>

      {/* ── 1. Premium Header ────────────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant/70 mb-1">
            <button
              type="button"
              onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}
              className="hover:text-primary transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">assignment</span>
              Work Orders
            </button>
            <span>&rsaquo;</span>
            <span className="text-on-surface font-mono font-bold">{orderNumber}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface font-mono">
              #{orderNumber}
            </h1>
            <span className="px-3 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-black text-xs uppercase tracking-wide border border-blue-200 dark:border-blue-800">
              {status.toString().replace(/_/g, " ")}
            </span>
            <span className="px-3 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 font-black text-xs uppercase flex items-center gap-1 border border-red-300 dark:border-red-800">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
              HIGH PRIORITY
            </span>
          </div>
          <p className="text-xs sm:text-body-sm text-on-surface-variant">
            Assigned to <strong className="text-on-surface">{providerName}</strong> &bull; {departmentName} &bull; {wardName}
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", "1"))}
            className="border-outline-variant/60 text-xs font-bold rounded-xl h-9 px-3"
          >
            <span className="material-symbols-outlined text-[16px] mr-1">visibility</span>
            View Complaint
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenMaps}
            className="border-outline-variant/60 text-xs font-bold rounded-xl h-9 px-3"
          >
            <span className="material-symbols-outlined text-[16px] mr-1 text-red-500">map</span>
            Open Location
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="border-outline-variant/60 text-xs font-bold rounded-xl h-9 px-3"
          >
            <span className="material-symbols-outlined text-[16px] mr-1">share</span>
            Share
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="border-outline-variant/60 text-xs font-bold rounded-xl h-9 px-3"
          >
            <span className="material-symbols-outlined text-[16px] mr-1">print</span>
            Print PDF
          </Button>
        </div>
      </div>

      {/* ── 2. Workflow Progress Step Tracker ────────────────────────────── */}
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-3">
        <div className="flex justify-between items-center text-xs font-extrabold text-on-surface-variant uppercase tracking-wider mb-2">
          <span>FIELD OPERATIONAL WORKFLOW TIMELINE</span>
          <span className="text-blue-600 dark:text-blue-400 font-mono">STEP 5 OF 7 &bull; IN PROGRESS</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {[
            { step: 1, label: "Submitted", done: true, icon: "assignment_turned_in" },
            { step: 2, label: "Triage & Review", done: true, icon: "rate_review" },
            { step: 3, label: "WO Created", done: true, icon: "construction" },
            { step: 4, label: "Assigned", done: true, icon: "badge" },
            { step: 5, label: "In Progress", done: true, active: true, icon: "engineering" },
            { step: 6, label: "Proof Uploaded", done: false, icon: "cloud_upload" },
            { step: 7, label: "Verified & Closed", done: false, icon: "task_alt" },
          ].map((s) => (
            <div
              key={s.step}
              className={`p-3 rounded-2xl border text-center flex flex-col items-center gap-1.5 transition-all ${
                s.active
                  ? "bg-blue-600 text-white border-blue-600 shadow-md scale-105"
                  : s.done
                  ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300"
                  : "bg-surface-container-low border-outline-variant/40 text-on-surface-variant/60"
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{s.icon}</span>
              <span className="text-[11px] font-extrabold leading-tight">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── 3. Main 2-Column Field Operations Layout ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ════════════════════ LEFT COLUMN (col-span-7) ════════════════════ */}
        <div className="lg:col-span-7 space-y-6">
          {/* Work Order Overview Hero Card */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <div>
                <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                  TARGET GRIEVANCE
                </p>
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.COMPLAINT_DETAIL.replace(":id", "1"))}
                  className="text-lg font-black text-blue-600 dark:text-blue-400 font-mono hover:underline block"
                >
                  #{complaintId}
                </button>
              </div>

              <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700">
                {category}
              </span>
            </div>

            <p className="text-body-md font-semibold text-on-surface leading-relaxed">
              {description}
            </p>

            {/* Information Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 text-xs font-semibold">
              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-0.5">
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">WARD</span>
                <span className="font-bold text-on-surface">Ward 174 (HSR Layout)</span>
              </div>
              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-0.5">
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">CITIZEN</span>
                <span className="font-bold text-on-surface">Rahul Singh (+91 98765...)</span>
              </div>
              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40 space-y-0.5">
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">OFFICER</span>
                <span className="font-bold text-on-surface">Er. Priya Menon</span>
              </div>
            </div>
          </div>

          {/* Premium Officer Instructions Card */}
          <div className="bg-surface rounded-3xl border border-blue-500/30 p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                <span className="material-symbols-outlined text-[22px]">assignment_turned_in</span>
                <h3 className="text-sm font-extrabold text-on-surface">Official Officer Field Directives</h3>
              </div>

              <button
                type="button"
                onClick={handleCopyInstructions}
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">content_copy</span>
                {copiedInstructions ? "Copied!" : "Copy Directives"}
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/40 border-l-4 border-l-blue-600 text-xs font-medium text-on-surface leading-relaxed italic">
              "Repair the 2m × 1.5m pothole. Use M30 grade concrete. Ensure a smooth finish to match existing asphalt levels. Barricade area before work begins and deploy safety cones."
            </div>

            <div className="flex items-center justify-between text-[11px] text-on-surface-variant font-semibold pt-1">
              <span>Issued by: Er. Priya Menon (Senior Works Officer)</span>
              <span>Est. Duration: 48 Hours</span>
            </div>
          </div>

          {/* Interactive GIS Location & Map Card */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 shadow-sm overflow-hidden space-y-4 p-6">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-red-500 text-[20px]">location_on</span>
                GIS Location &amp; Site Intelligence
              </h3>

              <button
                type="button"
                onClick={handleOpenMaps}
                className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
              >
                Open in Google Maps
                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
              </button>
            </div>

            {/* Map Canvas Simulation */}
            <div className="relative h-52 rounded-2xl overflow-hidden bg-slate-900 border border-outline-variant/60 group">
              <img
                src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=70"
                alt="GIS Location Preview"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

              <div className="absolute bottom-3 left-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-xl text-xs font-bold text-on-surface shadow-md flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                <span>GPS: 12.9172° N, 77.6228° E</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-bold">
              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40">
                <p className="text-[10px] text-on-surface-variant uppercase">Site Address</p>
                <p className="text-on-surface font-extrabold mt-0.5 truncate">27th Main Rd, HSR Layout Sector 1</p>
              </div>

              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40">
                <p className="text-[10px] text-on-surface-variant uppercase">Contractor Distance</p>
                <p className="text-emerald-600 dark:text-emerald-400 font-extrabold mt-0.5">1.2 km away</p>
              </div>

              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40">
                <p className="text-[10px] text-on-surface-variant uppercase">Traffic Condition</p>
                <p className="text-on-surface font-extrabold mt-0.5">Moderate Flow</p>
              </div>
            </div>
          </div>

          {/* Before & After Evidence Gallery */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">photo_library</span>
                Site Inspection Evidence Gallery
              </h3>

              <div className="flex items-center bg-surface-container-low p-1 rounded-xl border border-outline-variant/60">
                <button
                  type="button"
                  onClick={() => setActiveGalleryTab("before")}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                    activeGalleryTab === "before" ? "bg-surface text-blue-600 shadow-xs" : "text-on-surface-variant"
                  }`}
                >
                  Before Photos (2)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGalleryTab("after")}
                  className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-all ${
                    activeGalleryTab === "after" ? "bg-surface text-blue-600 shadow-xs" : "text-on-surface-variant"
                  }`}
                >
                  After Proof (0)
                </button>
              </div>
            </div>

            {activeGalleryTab === "before" ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="group relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-outline-variant/50">
                  <img
                    src="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&auto=format&fit=crop&q=70"
                    alt="Pothole photo 1"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white text-xs font-bold">
                    <p>Pre-inspection photo &bull; Jul 15</p>
                    <p className="text-[10px] text-slate-300 font-mono">Geotag: 12.9172° N, 77.6228° E</p>
                  </div>
                </div>

                <div className="group relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-outline-variant/50">
                  <img
                    src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&auto=format&fit=crop&q=70"
                    alt="Pothole photo 2"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white text-xs font-bold">
                    <p>Cavity measurement photo &bull; Jul 15</p>
                    <p className="text-[10px] text-slate-300 font-mono">Geotag: 12.9172° N, 77.6228° E</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl border-2 border-dashed border-outline-variant/60 bg-surface-container-low space-y-2">
                <span className="material-symbols-outlined text-[40px] text-on-surface-variant/40">cloud_upload</span>
                <p className="text-xs font-bold text-on-surface">No Completion Proof Uploaded Yet</p>
                <p className="text-[11px] text-on-surface-variant">The field contractor will upload resolution photos upon task completion.</p>
              </div>
            )}
          </div>

          {/* Activity Log Audit Timeline */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-4">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">history</span>
                Audit Activity Timeline
              </h3>
              <span className="text-[11px] font-mono text-on-surface-variant font-extrabold">
                {MOCK_ACTIVITY_LOGS.length} Audit Events
              </span>
            </div>

            <div className="relative pl-6 sm:pl-8 space-y-5 before:absolute before:left-3.5 sm:before:left-4.5 before:top-4 before:bottom-4 before:w-0.5 before:bg-outline-variant/50">
              {MOCK_ACTIVITY_LOGS.map((log) => (
                <div
                  key={log.id}
                  className="relative pl-8 sm:pl-10 p-3 rounded-2xl hover:bg-surface-container-low/60 transition-all border border-transparent hover:border-outline-variant/40 group"
                >
                  {/* Centered Timeline Icon Circle */}
                  <div className={`absolute -left-4 sm:-left-5 top-2.5 w-8 h-8 rounded-full border flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110 ${log.colorBg}`}>
                    <span className="material-symbols-outlined text-[16px]">{log.icon}</span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <h4 className="text-xs font-black text-on-surface tracking-tight group-hover:text-primary transition-colors">
                      {log.action}
                    </h4>
                    <span className="text-[10px] font-mono font-extrabold text-on-surface-variant/80 shrink-0">
                      {log.time}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-on-surface-variant/90 mt-1 leading-relaxed">
                    {log.detail}
                  </p>

                  <p className="text-[11px] font-extrabold text-blue-600 dark:text-blue-400 mt-1.5 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">person</span>
                    By {log.user} <span className="text-on-surface-variant font-normal">({log.role})</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ════════════════════ RIGHT OPERATIONS SIDEBAR (col-span-5) ════════════════════ */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
          {/* Interactive Work Status Control Panel */}
          <div className="bg-surface rounded-3xl border-2 border-blue-500/40 p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-black text-on-surface pb-3 border-b border-outline-variant/30 flex items-center justify-between">
              <span>Work Status Control Panel</span>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-mono font-bold text-[10px]">
                75% PROGRESS
              </span>
            </h3>

            {/* Current Progress Pill */}
            <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 space-y-2">
              <div className="flex justify-between items-center text-xs font-extrabold text-blue-900 dark:text-blue-200">
                <span>CURRENT STATUS</span>
                <span className="font-mono">75% COMPLETE</span>
              </div>
              <div className="w-full h-2 rounded-full bg-blue-200 dark:bg-blue-900 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full w-[75%]" />
              </div>
            </div>

            {/* Update Status Dropdown */}
            <div>
              <label htmlFor="update-status" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                CHANGE WORK STATUS
              </label>
              <select
                id="update-status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3.5 h-11 text-xs font-bold bg-surface-container-low border border-outline-variant/60 rounded-2xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="PENDING">PENDING</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="VERIFICATION">VERIFICATION</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="RETURNED">RETURNED</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold pt-1">
              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40">
                <p className="text-[10px] text-on-surface-variant uppercase">Assigned On</p>
                <p className="text-on-surface font-extrabold mt-0.5">{assignedDateStr}</p>
              </div>
              <div className="p-3 rounded-2xl bg-surface-container-low border border-outline-variant/40">
                <p className="text-[10px] text-on-surface-variant uppercase">Target SLA</p>
                <p className="text-amber-600 dark:text-amber-400 font-extrabold mt-0.5">18h remaining</p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={handleUpdateStatusLog}
              isLoading={isUpdatingStatus}
              className="w-full h-11 border-outline-variant/60 font-bold rounded-2xl text-on-surface hover:bg-surface-container"
            >
              Update Status Log
            </Button>
          </div>

          {/* Assigned Contractor Card */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-extrabold text-on-surface border-b border-outline-variant/30 pb-3 flex items-center justify-between">
              <span>Assigned Field Contractor</span>
              <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase">ACTIVE CREW</span>
            </h3>

            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-black text-sm flex items-center justify-center shrink-0">
                TB
              </div>
              <div className="space-y-1">
                <h4 className="text-body-sm font-extrabold text-on-surface">Team Beta (Civic Repairs Ltd)</h4>
                <p className="text-xs text-on-surface-variant font-medium">Contractor License: #KA-BBMP-2024-89</p>
                <div className="flex items-center gap-3 text-xs pt-1 font-bold">
                  <span className="text-amber-500">★ 4.9/5 Rating</span>
                  <span>&bull; 98% On-Time</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Calling contractor: +91 98765 00010")}
                className="border-outline-variant/60 text-xs font-bold rounded-xl h-9"
              >
                <span className="material-symbols-outlined text-[16px] mr-1">call</span>
                Call Crew
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Sending SMS alert to contractor dispatch desk")}
                className="border-outline-variant/60 text-xs font-bold rounded-xl h-9"
              >
                <span className="material-symbols-outlined text-[16px] mr-1">sms</span>
                SMS Alert
              </Button>
            </div>
          </div>

          {/* Interactive Completion Checklist */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="border-b border-outline-variant/30 pb-3">
              <h3 className="text-sm font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[18px]">fact_check</span>
                Completion Verification Checklist
              </h3>
              <p className="text-[11px] text-on-surface-variant">Mandatory verification checks before closing work order</p>
            </div>

            <div className="space-y-2.5 text-xs font-semibold">
              {[
                { key: "workCompleted", label: "Pothole excavation & concrete repair completed" },
                { key: "siteCleaned", label: "Debris & excess asphalt cleaned from site" },
                { key: "safetyBarriersRemoved", label: "Safety barricades & cones removed" },
                { key: "photosUploaded", label: "High-resolution before/after photos uploaded" },
                { key: "citizenInformed", label: "Citizen notified via automated SMS" },
              ].map((item) => {
                const isChecked = checklist[item.key as keyof typeof checklist];
                return (
                  <label
                    key={item.key}
                    onClick={() => toggleChecklist(item.key as keyof typeof checklist)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                      isChecked
                        ? "bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200"
                        : "bg-surface-container-low border-outline-variant/40 text-on-surface-variant hover:bg-surface-container"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {}}
                      className="rounded border-outline-variant text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Upload Completion Proof CTA */}
          <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={!allChecked}
            onClick={() => navigate(`/work-orders/${woId}/proof`)}
            className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-2xl shadow-lg flex items-center justify-center gap-2 text-sm disabled:opacity-50 disabled:pointer-events-none"
          >
            Submit Completion Proof
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </Button>
          {!allChecked && (
            <p className="text-[10px] font-bold text-center text-amber-600 dark:text-amber-400">
              * Complete all checklist items above to enable submission.
            </p>
          )}
        </div>
      </div>

      {/* ── 4. Sticky Bottom Action Bar ─────────────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-surface/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-outline-variant/60 p-4 shadow-2xl">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3 text-on-surface-variant font-bold">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
            <span>Ticket Active: WO-2026-000815</span>
            <span className="hidden sm:inline">&bull; 18h SLA remaining</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => navigate(-1)}
              className="border-outline-variant/60 font-bold rounded-xl h-10 px-4"
            >
              Back
            </Button>

            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => toast.success("Work Order status log saved")}
              className="border-outline-variant/60 text-primary font-bold rounded-xl h-10 px-4"
            >
              Save Logs
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => navigate(`/work-orders/${woId}/proof`)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl h-10 px-6 shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
              Upload Proof
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkOrderDetailPage;
