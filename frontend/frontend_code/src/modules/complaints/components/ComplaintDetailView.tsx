import { useState } from "react";
import type {
  ComplaintDetail,
  ComplaintTimelineEvent,
  ComplaintEvidence,
  ComplaintLocation,
} from "../types";
import { ComplaintStatusBadge } from "./ComplaintStatusBadge";
import { Button } from "@/components/ui/Button";

export interface ComplaintDetailViewProps {
  complaint?: ComplaintDetail;
  location?: ComplaintLocation;
  history?: ComplaintTimelineEvent[];
  attachments?: ComplaintEvidence[];
  loading?: boolean;
  onAttachmentClick?: (attachment: ComplaintEvidence) => void;
}

const formatDateTime = (dateString: string | null | undefined): string => {
  if (!dateString) return "-";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
};

const formatDateOnly = (dateString: string | null | undefined): string => {
  if (!dateString) return "-";
  try {
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
};

export function ComplaintDetailView({
  complaint,
  location,
  history,
  attachments: _attachments,
  loading = false,
  onAttachmentClick: _onAttachmentClick,
}: ComplaintDetailViewProps) {
  const [feedbackGiven, setFeedbackGiven] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="w-full bg-surface rounded-2xl border border-outline-variant/50 p-8 space-y-6 animate-pulse">
        <div className="h-8 bg-surface-variant rounded w-1/3" />
        <div className="h-24 bg-surface-variant rounded-xl w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-64 bg-surface-variant rounded-xl md:col-span-2" />
          <div className="h-64 bg-surface-variant rounded-xl" />
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="w-full bg-surface rounded-2xl border border-outline-variant/50 p-12 text-center flex flex-col items-center justify-center space-y-3">
        <span className="material-symbols-outlined text-[48px] text-error" aria-hidden="true">
          error_outline
        </span>
        <h2 className="text-title-md font-bold text-on-surface">Complaint Not Found</h2>
        <p className="text-body-sm text-on-surface-variant max-w-md">
          The complaint you are looking for does not exist or you do not have permission to view it.
        </p>
      </div>
    );
  }

  const docketNo = complaint.docketNumber || `#CS-2026-${String(complaint.complaintId).padStart(6, "0")}`;

  const handleShareUpdate = () => {
    // TODO: Implement Share Update API.
    alert("Share link copied to clipboard.");
  };

  const handleExportPDF = () => {
    // TODO: Wire Export PDF endpoint.
    alert("Generating complaint report PDF...");
  };

  const handleContactDepartment = () => {
    // TODO: Implement department contact modal.
  };

  const handleReportInaccurateUpdate = () => {
    // TODO: Wire report inaccurate update endpoint.
  };

  const handleFeedback = (response: "yes" | "no") => {
    // TODO: Connect report feedback endpoint.
    setFeedbackGiven(response);
  };

  // Sample static images for demonstration preview matching reference mockup
  const samplePhotos = [
    { id: 1, src: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=400&auto=format&fit=crop&q=60", alt: "Pothole site photo 1" },
    { id: 2, src: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=400&auto=format&fit=crop&q=60", alt: "Road condition photo 2" },
    { id: 3, src: "https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=400&auto=format&fit=crop&q=60", alt: "Site inspection photo 3" },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* ── Top Bar: Breadcrumbs, Title, Actions ───────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant/70 mb-1">
            <span>Complaints</span>
            <span>&rsaquo;</span>
            <span className="text-primary font-bold">Detail</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
              Complaint #{docketNo}
            </h1>
            <ComplaintStatusBadge status={complaint.status} />
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={handleShareUpdate}
            className="border-outline-variant/60 text-on-surface hover:bg-surface-container-low gap-2 rounded-xl h-10"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              share
            </span>
            Share Update
          </Button>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleExportPDF}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2 rounded-xl h-10 px-4"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            Export PDF
          </Button>
        </div>
      </div>

      {/* ── Main Section: 70/30 Grid Layout ───────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        {/* ── Left Column (70% - 7 cols) ──────────────────────────────── */}
        <div className="lg:col-span-7 space-y-6">
          {/* Summary Bar Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-5 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                DOCKET NUMBER
              </p>
              <p className="text-body-md font-extrabold text-on-surface mt-1">
                {docketNo}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                CATEGORY
              </p>
              <p className="text-body-md font-bold text-on-surface mt-1">
                {(complaint as any).category ?? "Roads & Potholes"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                SUBMISSION DATE
              </p>
              <p className="text-body-md font-bold text-on-surface mt-1">
                {formatDateOnly(complaint.submissionDate || complaint.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                LAST UPDATED
              </p>
              <p className="text-body-md font-bold text-blue-600 mt-1">
                2 hours ago
              </p>
            </div>
          </div>

          {/* Complaint Description Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-3">
            <h3 className="text-title-md font-bold text-on-surface">
              Complaint Description
            </h3>
            <p className="text-body-md text-on-surface-variant leading-relaxed whitespace-pre-wrap">
              {complaint.description}
            </p>
          </div>

          {/* Incident Location Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-title-md font-bold text-on-surface">
                Incident Location
              </h3>
              <a
                href="#map"
                onClick={(e) => {
                  e.preventDefault();
                  // TODO: Open interactive GIS map.
                }}
                className="text-body-sm font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  open_in_new
                </span>
                Open in Maps
              </a>
            </div>

            {/* Static Map graphic preview */}
            <div className="relative rounded-xl border border-outline-variant/40 bg-slate-100 min-h-[180px] overflow-hidden flex flex-col items-center justify-center p-4">
              <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:16px_16px] opacity-70" />
              <div className="relative z-10 flex flex-col items-center text-center space-y-1 bg-white/90 backdrop-blur-md p-3 px-6 rounded-xl border border-outline-variant/30 shadow-sm">
                <span className="material-symbols-outlined text-red-600 text-[28px]" aria-hidden="true">
                  location_on
                </span>
                <p className="text-body-sm font-bold text-on-surface">
                  {location?.address || "Main Road, Sector 4, HSR Layout, Bengaluru, Karnataka 560102"}
                </p>
              </div>
            </div>
          </div>

          {/* Uploaded Photos Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <h3 className="text-title-md font-bold text-on-surface">
              Uploaded Photos
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {samplePhotos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="relative rounded-xl overflow-hidden border border-outline-variant/40 bg-slate-100 group cursor-pointer aspect-video"
                  onClick={() => {
                    // TODO: Connect image gallery backend.
                  }}
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {idx === 2 && (
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center text-white font-extrabold text-title-md">
                      +1 more
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Status History / Timeline Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-5">
            <h3 className="text-title-md font-bold text-on-surface">
              Status History
            </h3>

            {(() => {
              const historyItems: ComplaintTimelineEvent[] = Array.isArray(history)
                ? history
                : (history as any)?.data ?? (history as any)?.items ?? (history as any)?.history ?? [];

              if (historyItems.length > 0) {
                return (
                  <div className="space-y-6 relative border-l-2 border-outline-variant/40 ml-3 pl-6">
                    {historyItems.map((event, idx) => (
                      <div key={event.historyId ?? idx} className="relative">
                        <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-blue-600 ring-4 ring-blue-100 flex items-center justify-center text-white text-[10px]">
                          <span className="material-symbols-outlined text-[12px]">check</span>
                        </div>
                        <div>
                          <p className="text-body-sm font-bold text-on-surface">
                            {(event.newStatus || "").replace(/_/g, " ")}
                          </p>
                          <p className="text-[11px] text-on-surface-variant/70 mt-0.5">
                            {formatDateTime(event.updatedAt)}
                          </p>
                          {event.remarks && (
                            <p className="text-body-sm text-on-surface-variant mt-1.5 p-3 rounded-lg bg-surface-container-low border border-outline-variant/30">
                              "{event.remarks}"
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              }

              return (
                <div className="space-y-6 relative border-l-2 border-outline-variant/40 ml-3 pl-6">
                  {/* Fallback mockup timeline events matching Reference Image 4 */}
                  <div className="relative">
                    <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-[12px]">check</span>
                    </div>
                    <div>
                      <p className="text-body-sm font-bold text-on-surface">Submitted</p>
                      <p className="text-[11px] text-on-surface-variant/70 mt-0.5">Jul 10, 2026 • 10:30 AM</p>
                      <p className="text-body-sm text-on-surface-variant mt-1">Complaint registered via Mobile App by John Doe.</p>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-[12px]">check</span>
                    </div>
                    <div>
                      <p className="text-body-sm font-bold text-on-surface">Acknowledged</p>
                      <p className="text-[11px] text-on-surface-variant/70 mt-0.5">Jul 11, 2026 • 09:15 AM</p>
                      <p className="text-body-sm text-on-surface-variant mt-1">System automated verification completed.</p>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-[12px]">check</span>
                    </div>
                    <div>
                      <p className="text-body-sm font-bold text-on-surface">Assigned to BBMP Roads</p>
                      <p className="text-[11px] text-on-surface-variant/70 mt-0.5">Jul 12, 2026 • 02:45 PM</p>
                      <p className="text-body-sm text-on-surface-variant mt-1">Forwarded to the Assistant Engineer, Ward 174.</p>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-blue-600 ring-4 ring-blue-100 text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-[12px]">sync</span>
                    </div>
                    <div>
                      <p className="text-body-sm font-bold text-blue-700">In Progress</p>
                      <p className="text-[11px] text-on-surface-variant/70 mt-0.5">Jul 14, 2026 • 11:00 AM</p>
                      <p className="text-body-sm text-on-surface-variant mt-1">Inspection team dispatched to site for survey.</p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* ── Right Column (30% - 3 cols) ─────────────────────────────── */}
        <div className="lg:col-span-3 space-y-6">
          {/* Assignment Details Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <h3 className="text-title-md font-bold text-on-surface">
              Assignment Details
            </h3>

            <div className="space-y-3.5">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  DEPARTMENT
                </p>
                <p className="text-body-sm font-bold text-on-surface mt-0.5">
                  BBMP Roads
                </p>
              </div>

              <div className="border-t border-outline-variant/30 pt-3">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  HANDLING OFFICER
                </p>
                <p className="text-body-sm font-bold text-on-surface mt-0.5">
                  Priya Menon
                </p>
              </div>

              <div className="border-t border-outline-variant/30 pt-3 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    PRIORITY
                  </p>
                  <span className="inline-block mt-1 text-[11px] font-bold text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-md">
                    &bull; HIGH
                  </span>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    SEVERITY
                  </p>
                  <p className="text-body-sm font-bold text-on-surface mt-0.5">
                    MODERATE
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleContactDepartment}
                className="w-full border-outline-variant/60 text-on-surface hover:bg-surface-container-low gap-2 rounded-xl h-10"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  contact_support
                </span>
                Contact Department
              </Button>
            </div>
          </div>

          {/* SLA & Timeline Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-4">
            <h3 className="text-title-md font-bold text-on-surface">
              SLA &amp; Timeline
            </h3>

            <p className="text-body-sm text-on-surface-variant">
              Expected resolution by <strong className="text-on-surface">Jul 25, 2026</strong>
            </p>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-2 rounded-full bg-outline-variant/30 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full w-[80%]" />
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-on-surface-variant">
                <span>80% Elapsed</span>
                <span className="text-blue-700 font-bold">11 days remaining</span>
              </div>
            </div>

            {/* SLA Callout Banner */}
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-blue-700 shrink-0 mt-0.5" aria-hidden="true">
                info
              </span>
              <p className="leading-snug">
                SLA is currently within healthy limits. Resolution expected on schedule.
              </p>
            </div>
          </div>

          {/* Actions Card */}
          <div className="bg-surface rounded-2xl border border-outline-variant/50 p-6 shadow-sm space-y-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled
              className="w-full opacity-50 cursor-not-allowed rounded-xl h-10"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                edit
              </span>
              Edit Complaint
            </Button>

            <button
              type="button"
              onClick={handleReportInaccurateUpdate}
              className="w-full py-2.5 px-3 text-body-sm font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                error
              </span>
              Report Inaccurate Update
            </button>
          </div>

          {/* Feedback Card */}
          <div className="bg-surface-container-low rounded-2xl border border-outline-variant/40 p-5 space-y-3 text-center">
            <p className="text-body-sm font-bold text-on-surface">Help us improve?</p>
            <p className="text-[12px] text-on-surface-variant">Are the updates helpful so far?</p>

            {feedbackGiven ? (
              <p className="text-body-sm font-bold text-emerald-700 pt-1">
                Thank you for your feedback!
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => handleFeedback("yes")}
                  className="bg-white hover:bg-surface-container font-semibold rounded-lg h-9"
                >
                  Yes
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => handleFeedback("no")}
                  className="bg-white hover:bg-surface-container font-semibold rounded-lg h-9"
                >
                  No
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
