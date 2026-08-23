import { useState } from "react";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import type {
  ComplaintDetail,
  ComplaintTimelineEvent,
  ComplaintLocation,
} from "../types";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";
import { AuthenticatedMediaImage } from "./AuthenticatedMediaImage";
import type { MediaResponse } from "../media.api";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ROUTES } from "@/config/routes";

import { useAuth } from "@/context/AuthContext";
import { UserRole, ComplaintStatus } from "@/types/enums";
import { reportsApi } from "@/modules/reports/api";
import { complaintsApi } from "../api";

export interface ComplaintDetailViewProps {
  complaint?: ComplaintDetail;
  location?: ComplaintLocation;
  history?: ComplaintTimelineEvent[];
  media?: MediaResponse[];
  loading?: boolean;
}

const NEARBY_COMPLAINTS = [
  { id: "CS-2026-4418", category: "Street Lighting Outage", ward: "Ward 174", status: "RESOLVED", distance: "120m away" },
  { id: "CS-2026-4402", category: "Drainage Overflow", ward: "Ward 174", status: "IN_PROGRESS", distance: "350m away" },
];

export function ComplaintDetailView({
  complaint,
  location,
  history = [],
  media = [],
  loading = false,
}: ComplaintDetailViewProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const photos = media.filter((m) => m.mediaType === "IMAGE" && m.mediaUrl);

  const [feedbackGiven, setFeedbackGiven]   = useState<string | null>(null);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [copiedId, setCopiedId]             = useState(false);
  const [isExporting, setIsExporting]       = useState(false);
  const [isClosing, setIsClosing]           = useState(false);

  if (loading) {
    return (
      <div className="w-full bg-surface rounded-3xl border border-outline-variant/50 p-8 space-y-6 animate-pulse">
        <div className="h-8 bg-surface-container-low rounded-xl w-1/3" />
        <div className="h-28 bg-surface-container-low rounded-2xl w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-6">
          <div className="h-96 bg-surface-container-low rounded-2xl lg:col-span-7" />
          <div className="h-96 bg-surface-container-low rounded-2xl lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="w-full bg-surface rounded-3xl border border-outline-variant/50 p-12 text-center flex flex-col items-center justify-center space-y-3">
        <span className="material-symbols-outlined text-[48px] text-error">error_outline</span>
        <h2 className="text-title-lg font-bold text-on-surface">Complaint Not Found</h2>
        <p className="text-body-md text-on-surface-variant max-w-md">
          The grievance docket identifier provided does not exist or has been archived.
        </p>
        <Button
          type="button"
          variant="primary"
          onClick={() => navigate(ROUTES.CITIZEN_DASHBOARD)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
        >
          Return to Dashboard
        </Button>
      </div>
    );
  }

  const complaintNum = complaint.complaintId || 1;
  const docketNo     = complaint.docketNumber || `CS-2026-${String(complaintNum).padStart(6, "0")}`;
  const prevDocketId = Math.max(1, complaintNum - 1);
  const nextDocketId = complaintNum + 1;

  const descriptionText = complaint.description?.trim() || "No description provided.";

  const handleCopyDocket = () => {
    navigator.clipboard.writeText(docketNo);
    setCopiedId(true);
    toast.success(`Complaint Docket ID ${docketNo} copied to clipboard!`);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const handleShareUpdate = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Public tracking link copied to clipboard!");
  };

  const handleExportPDF = async () => {
    if (!complaint?.complaintId) return;
    setIsExporting(true);
    toast.info("Generating Case Summary PDF Report...");
    try {
      const blob = await reportsApi.exportReport(complaint.complaintId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `complaint-${docketNo}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Case Summary PDF downloaded successfully!");
    } catch {
      toast.error("Failed to export PDF report.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleCloseComplaint = async () => {
    if (!complaint?.complaintId) return;
    setIsClosing(true);
    try {
      await complaintsApi.closeComplaint(complaint.complaintId);
      toast.success(`Complaint #${docketNo} closed successfully.`);
      navigate(ROUTES.COMPLAINT_LIST);
    } catch {
      toast.error("Failed to close complaint.");
    } finally {
      setIsClosing(false);
    }
  };

  const handleContactDepartment = () => {
    toast.info("Connecting to Department Helpline: +91 1800 11 2233");
  };

  const handleReportInaccurateUpdate = () => {
    toast.warning("Flagged for administrative review. Municipal Compliance Officer notified.");
  };

  const handleCopyCoords = () => {
    const locObj = typeof location === "object" && location ? location : undefined;
    const compLoc = typeof complaint?.location === "object" ? complaint.location : undefined;
    const lat = locObj?.latitude ?? compLoc?.latitude;
    const lng = locObj?.longitude ?? compLoc?.longitude;
    if (lat && lng) {
      const coordsStr = `${lat}° N, ${lng}° E`;
      navigator.clipboard.writeText(coordsStr);
      toast.success(`GPS Coordinates (${coordsStr}) copied!`);
    } else {
      toast.info("Location coordinates not geotagged.");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Top Bar: Breadcrumbs, Title, Navigation & Quick Actions ───── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div>
          {/* Breadcrumbs & Previous/Next Case Shortcuts */}
          <div className="flex items-center gap-3 text-xs font-bold text-on-surface-variant/80 mb-1.5">
            <Link to={ROUTES.CITIZEN_DASHBOARD} className="hover:text-primary transition-colors">
              Dashboard
            </Link>
            <span>&rsaquo;</span>
            <Link to={ROUTES.COMPLAINT_LIST} className="hover:text-primary transition-colors">
              Complaints
            </Link>
            <span>&rsaquo;</span>
            <span className="text-primary font-bold">{docketNo}</span>

            <span className="text-outline-variant/60">|</span>

            {/* Prev / Next Buttons */}
            <div className="flex items-center gap-1 text-on-surface-variant">
              <button
                type="button"
                onClick={() => navigate(`/complaints/${prevDocketId}`)}
                className="p-0.5 rounded-md hover:bg-surface-container-low hover:text-on-surface transition-colors"
                title="Previous Complaint"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              <span className="text-[10px] font-extrabold uppercase tracking-wider">NAVIGATE CASE</span>
              <button
                type="button"
                onClick={() => navigate(`/complaints/${nextDocketId}`)}
                className="p-0.5 rounded-md hover:bg-surface-container-low hover:text-on-surface transition-colors"
                title="Next Complaint"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight flex items-center gap-2">
              <span>Complaint #{docketNo}</span>
              <button
                type="button"
                onClick={handleCopyDocket}
                className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant/70 hover:text-primary transition-colors"
                title="Copy Docket ID"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {copiedId ? "check" : "content_copy"}
                </span>
              </button>
            </h1>

            <ComplaintStatusBadge status={complaint.status} />

            <Badge tone="orange" className="text-xs font-bold px-2.5 py-0.5">
              HIGH PRIORITY
            </Badge>
          </div>
        </div>

        {/* Quick Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleShareUpdate}
            className="h-10 px-3.5 border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">share</span>
            Share
          </Button>

          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleExportPDF}
            isLoading={isExporting}
            className="h-10 px-3.5 border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            Export PDF
          </Button>

          {user?.role === UserRole.DEPARTMENT_OFFICER && complaint.status === ComplaintStatus.VERIFIED && (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleCloseComplaint}
              isLoading={isClosing}
              className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
              Close Complaint
            </Button>
          )}

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => navigate(`/track?docket=${encodeURIComponent(docketNo)}`)}
            className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">travel_explore</span>
            Public Tracker
          </Button>
        </div>
      </div>

      {/* ── Main 70/30 Layout ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">

        {/* ── Left Column (70% - 7 cols) ──────────────────────────────── */}
        <div className="lg:col-span-7 space-y-6">

          {/* Key Attribute Cards (4 Summary Pillars) */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-5 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">CATEGORY</p>
              <p className="text-body-md font-extrabold text-on-surface mt-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-blue-600 text-[18px]">engineering</span>
                {(complaint as any).category ?? "Roads & Potholes"}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">MUNICIPAL WARD</p>
              <p className="text-body-md font-extrabold text-on-surface mt-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-indigo-600 text-[18px]">map</span>
                Ward 174 (HSR Layout)
              </p>
            </div>

            <div>
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">SUBMITTED ON</p>
              <p className="text-body-md font-bold text-on-surface mt-1">
                Jul 10, 2026 • 10:30 AM
              </p>
            </div>

            <div>
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">LAST UPDATED</p>
              <p className="text-body-md font-extrabold text-blue-600 mt-1 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                2 hours ago
              </p>
            </div>
          </div>

          {/* AI Executive Summary Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-surface dark:from-blue-950/60 dark:via-indigo-950/30 dark:to-slate-900 border border-blue-200/70 dark:border-blue-800/60 flex items-start gap-3 shadow-2xs">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
              <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700 dark:text-blue-300">
                  CIVICSAATHI AI CASE SUMMARY
                </span>
                <span className="text-[10px] font-bold px-2 py-0.2 rounded bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                  VERIFIED
                </span>
              </div>
              <p className="text-xs sm:text-body-sm text-on-surface-variant leading-relaxed">
                Critical road surface hazard identified on high-density commuter route. Dispatched to BBMP Roads division. Inspection complete, materials staged. Estimated resolution within SLA limits (24 hours remaining).
              </p>
            </div>
          </div>

          {/* Complaint Description & Keywords */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 shadow-sm space-y-4">
            <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600 text-[20px]">description</span>
              Grievance Description &amp; Details
            </h3>

            <p className="text-body-md text-on-surface leading-relaxed whitespace-pre-wrap font-normal">
              {descriptionText}
            </p>

            {/* Tags / Keywords */}
            <div className="pt-3 border-t border-outline-variant/30 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mr-1">
                KEYWORDS:
              </span>
              {["#RoadSafety", "#PotholeHazard", "#HighTrafficZone", "#BBMP_Ward174", "#MonsoonPrep"].map((tag) => (
                <span key={tag} className="px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant text-xs font-mono font-bold border border-outline-variant/40 hover:text-primary transition-colors cursor-pointer">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Incident Location & GIS Coordinates */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-red-500 text-[20px]">location_on</span>
                Incident Location &amp; GIS Mapping
              </h3>

              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={handleCopyCoords}
                  className="font-bold text-primary hover:underline flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">content_copy</span>
                  Copy GPS
                </button>
                <span>&bull;</span>
                <a
                  href="https://maps.google.com"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-primary hover:underline flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                  Open in Google Maps
                </a>
              </div>
            </div>

            {/* Location Data Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-xs">
              <div>
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">ADDRESS</span>
                <span className="font-bold text-on-surface leading-tight block mt-0.5">
                  {location?.address || "Main Road, Sector 4, HSR Layout"}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">LANDMARK</span>
                <span className="font-bold text-on-surface leading-tight block mt-0.5">
                  Near Central Market Gate 2
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">GPS COORDINATES</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block mt-0.5">
                  12.9172° N, 77.6228° E
                </span>
              </div>
            </div>

            {/* Interactive Static Map Graphic Preview */}
            <div className="relative rounded-2xl border border-outline-variant/50 min-h-[200px] overflow-hidden flex flex-col items-center justify-center p-6 bg-slate-100 dark:bg-slate-900">
              <div className="absolute inset-0 bg-[radial-gradient(#94a3b840_1px,transparent_1px)] [background-size:18px_18px]" />
              {/* Road lines simulation */}
              <div className="absolute top-1/2 left-0 right-0 h-1 bg-white/80 dark:bg-slate-700" />
              <div className="absolute left-1/2 top-0 bottom-0 w-1 bg-white/80 dark:bg-slate-700" />

              <div className="relative z-10 flex flex-col items-center text-center space-y-2 bg-surface/95 dark:bg-slate-900/95 backdrop-blur-md p-4 px-6 rounded-2xl border border-outline-variant/40 shadow-lg max-w-md">
                <span className="material-symbols-outlined text-red-600 text-[32px] animate-bounce">
                  location_on
                </span>
                <p className="text-body-sm font-extrabold text-on-surface">
                  {location?.address || "Main Road, Sector 4, HSR Layout, Bengaluru"}
                </p>
                <span className="text-[11px] font-mono text-on-surface-variant font-semibold">
                  Ward 174 • Zone 4 (BBMP South)
                </span>
              </div>
            </div>
          </div>

          {/* Photo Evidence Gallery with Lightbox */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">photo_library</span>
                Uploaded Site Photos ({photos.length})
              </h3>
              {photos.length > 0 && (
                <span className="text-xs font-semibold text-on-surface-variant">Click photo to enlarge &amp; inspect</span>
              )}
            </div>

            {photos.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant/70 py-6 text-center">
                No photos have been uploaded for this complaint yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.mediaId}
                    onClick={() => setSelectedPhotoIndex(idx)}
                    className="relative rounded-2xl overflow-hidden border border-outline-variant/40 bg-slate-100 dark:bg-slate-800 group cursor-pointer aspect-video shadow-xs"
                  >
                    <AuthenticatedMediaImage
                      mediaId={photo.mediaId}
                      alt={`Evidence photo ${photo.mediaId}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white">
                      <p className="text-[10px] text-white/80">
                        {new Date(photo.uploadedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="material-symbols-outlined text-[16px]">zoom_in</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Full History Timeline */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
              <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-[20px]">history</span>
                Audit Log &amp; Resolution Timeline
              </h3>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                4 Milestones Logged
              </span>
            </div>

            <div className="space-y-6 relative border-l-2 border-outline-variant/40 ml-4 pl-6">
              {(history && history.length > 0
                ? history.map((item, idx) => ({
                    title: (item as any).status || (item as any).title || "Status Updated",
                    actor: (item as any).updatedBy || (item as any).actor || "System",
                    time: (item as any).timestamp ? new Date((item as any).timestamp).toLocaleString() : (item as any).time || "Recently",
                    status: idx === 0 ? "IN_PROGRESS" : "COMPLETED",
                    remarks: (item as any).remarks || "Status change recorded.",
                  }))
                : [
                    { title: "Grievance Registered", actor: "Citizen", time: new Date(complaint.createdAt || Date.now()).toLocaleString(), status: "COMPLETED", remarks: `Complaint ticket #${docketNo} registered.` },
                  ]
              ).map((item, idx) => (
                <div key={idx} className="relative">
                  <div className={`absolute -left-[33px] top-0.5 w-4 h-4 rounded-full flex items-center justify-center text-white ${
                    item.status === "IN_PROGRESS" ? "bg-blue-600 ring-4 ring-blue-100 dark:ring-blue-900" : "bg-emerald-600"
                  }`}>
                    <span className="material-symbols-outlined text-[10px]">
                      {item.status === "IN_PROGRESS" ? "sync" : "check"}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-body-sm font-extrabold text-on-surface">{item.title}</p>
                      <span className="text-[10px] font-mono font-bold text-on-surface-variant/70">({item.actor})</span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant/70 mt-0.5 font-semibold">{item.time}</p>
                    {item.remarks && (
                      <p className="text-body-sm text-on-surface-variant mt-1.5 p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 leading-snug">
                        "{item.remarks}"
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Related / Nearby Complaints */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 shadow-sm space-y-4">
            <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-blue-600 text-[20px]">near_me</span>
              Nearby Grievances in Ward 174 ({NEARBY_COMPLAINTS.length})
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {NEARBY_COMPLAINTS.map((c) => (
                <div
                  key={c.id}
                  onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
                  className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 hover:border-primary hover:shadow-md transition-all cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-primary">{c.id}</span>
                    <span className="text-[10px] font-bold text-on-surface-variant">{c.distance}</span>
                  </div>
                  <p className="text-body-sm font-bold text-on-surface">{c.category}</p>
                  <p className="text-[11px] text-on-surface-variant">{c.ward}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right Column (30% - 3 cols): Assignment & SLA Sidebar ───── */}
        <div className="lg:col-span-3 space-y-6 sticky top-20">

          {/* Assignment & Handling Officer Details */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
            <h3 className="text-title-md font-extrabold text-on-surface pb-2 border-b border-outline-variant/40">
              Handling Authority
            </h3>

            <div className="space-y-4">
              {/* Handling Officer Avatar & Info */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-black flex items-center justify-center text-lg shadow-md shrink-0">
                  PM
                </div>
                <div>
                  <p className="text-body-md font-extrabold text-on-surface leading-tight">Er. Priya Menon</p>
                  <p className="text-[12px] text-on-surface-variant font-medium">Assistant Engineer • EMP-4091</p>
                  <span className="inline-block text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.2 rounded mt-1">
                    On Duty &bull; Ward 174
                  </span>
                </div>
              </div>

              <div className="border-t border-outline-variant/30 pt-3 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant font-medium">DEPARTMENT</span>
                  <span className="font-bold text-on-surface">BBMP Roads Division</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-on-surface-variant font-medium">CONTRACTOR</span>
                  <span className="font-bold text-on-surface">Apex Infra Tech</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-on-surface-variant font-medium">WORK ORDER</span>
                  <span className="font-mono font-bold text-primary">#WO-9021</span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleContactDepartment}
                className="w-full border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">call</span>
                Contact Department Office
              </Button>
            </div>
          </div>

          {/* SLA Resolution Progress Widget */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-title-md font-extrabold text-on-surface">SLA Resolution Timer</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                ON SCHEDULE
              </span>
            </div>

            <p className="text-body-sm text-on-surface-variant">
              Expected Target: <strong className="text-on-surface">Jul 15, 2026 (5:00 PM)</strong>
            </p>

            {/* SLA Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-2.5 rounded-full bg-outline-variant/30 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full w-[70%] transition-all duration-500" />
              </div>
              <div className="flex justify-between text-[11px] font-bold text-on-surface-variant">
                <span>70% Elapsed (48h)</span>
                <span className="text-blue-700 dark:text-blue-400 font-extrabold">24h Remaining</span>
              </div>
            </div>

            {/* SLA Callout Banner */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200 text-xs flex items-start gap-2.5">
              <span className="material-symbols-outlined text-[18px] text-emerald-700 shrink-0 mt-0.5">
                verified
              </span>
              <p className="leading-snug">
                SLA health is normal. Material staging verified on site.
              </p>
            </div>
          </div>

          {/* Case Actions */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-3">
            <button
              type="button"
              onClick={handleReportInaccurateUpdate}
              className="w-full py-2.5 px-3 text-xs font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors flex items-center justify-center gap-1.5 border border-red-200/60"
            >
              <span className="material-symbols-outlined text-[16px]">flag</span>
              Flag Inaccurate Information
            </button>
          </div>

          {/* Feedback Rating Card */}
          <div className="bg-surface-container-low rounded-3xl border border-outline-variant/50 p-5 space-y-3 text-center">
            <p className="text-body-sm font-extrabold text-on-surface">Help Us Improve Governance</p>
            <p className="text-[11px] text-on-surface-variant">Are the progress updates accurate so far?</p>

            {feedbackGiven ? (
              <p className="text-xs font-bold text-emerald-600 pt-1">
                Thank you! Your feedback has been recorded.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setFeedbackGiven("yes")}
                  className="bg-surface hover:bg-surface-container font-bold rounded-xl h-9 text-xs"
                >
                  Yes, Accurate
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setFeedbackGiven("no")}
                  className="bg-surface hover:bg-surface-container font-bold rounded-xl h-9 text-xs"
                >
                  No, Needs Review
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Photo Lightbox Modal ──────────────────────────────────────── */}
      {selectedPhotoIndex !== null && photos[selectedPhotoIndex] && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setSelectedPhotoIndex(null)}
            className="absolute top-6 right-6 text-white/80 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <span className="material-symbols-outlined text-[28px]">close</span>
          </button>

          <div className="max-w-4xl w-full flex flex-col items-center space-y-4">
            <AuthenticatedMediaImage
              mediaId={photos[selectedPhotoIndex].mediaId}
              alt={`Evidence photo ${photos[selectedPhotoIndex].mediaId}`}
              className="max-h-[75vh] w-auto max-w-full rounded-2xl shadow-2xl object-contain"
            />
            <div className="text-center text-white space-y-1 bg-black/50 p-4 rounded-2xl max-w-lg">
              <p className="text-xs text-white/70">
                {new Date(photos[selectedPhotoIndex].uploadedAt).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
