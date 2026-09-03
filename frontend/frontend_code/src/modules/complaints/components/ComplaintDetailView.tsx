import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";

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
import { complaintsApi } from "../api";
import { useWards, useUpdateComplaintWard, useGenerateAiSummary } from "../hooks/useComplaints";
import { useDepartmentOptions } from "@/modules/departments/hooks/useDepartments";
import { LocationMap } from "./LocationMap";



export interface ComplaintDetailViewProps {
  complaint?: ComplaintDetail;
  location?: ComplaintLocation;
  history?: ComplaintTimelineEvent[];
  media?: MediaResponse[];
  loading?: boolean;
}

function getCategoryIcon(category?: string | null): string {
  if (!category) return "engineering";
  const cat = category.toLowerCase();
  if (cat.includes("road")) return "construction";
  if (cat.includes("water")) return "water_drop";
  if (cat.includes("waste") || cat.includes("garbage") || cat.includes("sanitation")) return "delete";
  if (cat.includes("electric") || cat.includes("light")) return "lightbulb";
  if (cat.includes("footpath") || cat.includes("pedestrian")) return "directions_walk";
  if (cat.includes("park") || cat.includes("tree")) return "park";
  if (cat.includes("traffic")) return "traffic";
  if (cat.includes("sewer") || cat.includes("drain")) return "plumbing";
  if (cat.includes("toilet") || cat.includes("hygiene") || cat.includes("washroom")) return "wc";
  if (cat.includes("animal") || cat.includes("pest") || cat.includes("mosquito")) return "pets";
  if (cat.includes("construction") || cat.includes("encroach") || cat.includes("banner")) return "domain_disabled";
  if (cat.includes("noise") || cat.includes("nuisance")) return "volume_up";
  return "engineering";
}

interface ReportInaccurateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (category: string, details: string) => Promise<void>;
  isSubmitting: boolean;
}

function ReportInaccurateModal({ isOpen, onClose, onSubmit, isSubmitting }: ReportInaccurateModalProps) {
  const [category, setCategory] = useState<string>("");
  const [details, setDetails] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCategory("");
      setDetails("");
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const categories = [
    "Complaint Details",
    "Complaint Status",
    "Location / GIS Information",
    "Assigned Department / Officer",
    "Work Order / Contractor",
    "SLA Information",
    "Timeline / Progress Update",
    "Other",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category.trim()) {
      setError("Please select the information category that appears incorrect.");
      return;
    }
    setError(null);
    await onSubmit(category.trim(), details.trim());
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-red-600 text-[22px]">flag</span>
              Report Inaccurate Information
            </h3>
            <p className="text-xs text-on-surface-variant mt-1 leading-snug">
              Tell us what information appears to be incorrect so the case can be reviewed.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-container-low transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-extrabold text-on-surface mb-1.5">
              Category of Inaccurate Item <span className="text-red-500">*</span>
            </label>
            <select
              value={category}
              disabled={isSubmitting}
              onChange={(e) => {
                setCategory(e.target.value);
                if (error) setError(null);
              }}
              className="w-full h-11 px-3.5 rounded-xl border border-outline-variant/60 bg-surface-container-low text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
            >
              <option value="">-- Select issue category --</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {error && <p className="text-[11px] font-bold text-red-600 mt-1">{error}</p>}
          </div>

          <div>
            <label className="block text-xs font-extrabold text-on-surface mb-1.5">
              Additional Details <span className="text-on-surface-variant font-normal">(Optional)</span>
            </label>
            <textarea
              rows={3}
              value={details}
              disabled={isSubmitting}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full p-3 rounded-xl border border-outline-variant/60 bg-surface-container-low text-xs font-medium text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline-variant/30">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl font-bold text-xs h-10 px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs h-10 px-5 flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Report"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface RequestReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reasonCategory: string, details: string) => Promise<void>;
  isSubmitting: boolean;
}

function RequestReviewModal({ isOpen, onClose, onSubmit, isSubmitting }: RequestReviewModalProps) {
  const [reasonCategory, setReasonCategory] = useState<string>("");
  const [details, setDetails] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setReasonCategory("");
      setDetails("");
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const reasons = [
    "Status is incorrect",
    "Progress update is incorrect",
    "Timeline is incorrect",
    "SLA information is incorrect",
    "Other",
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonCategory.trim()) {
      setError("Please select a reason for requesting a review.");
      return;
    }
    setError(null);
    await onSubmit(reasonCategory.trim(), details.trim());
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-amber-600 text-[22px]">rate_review</span>
              Request a Review
            </h3>
            <p className="text-xs text-on-surface-variant mt-1 leading-snug">
              Tell us what appears to need review.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-container-low transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-extrabold text-on-surface mb-1.5">
              Reason for Review <span className="text-red-500">*</span>
            </label>
            <select
              value={reasonCategory}
              disabled={isSubmitting}
              onChange={(e) => {
                setReasonCategory(e.target.value);
                if (error) setError(null);
              }}
              className="w-full h-11 px-3.5 rounded-xl border border-outline-variant/60 bg-surface-container-low text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60"
            >
              <option value="">-- Select reason --</option>
              {reasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            {error && <p className="text-[11px] font-bold text-red-600 mt-1">{error}</p>}
          </div>

          <div>
            <label className="block text-xs font-extrabold text-on-surface mb-1.5">
              Additional Details <span className="text-on-surface-variant font-normal">(Optional)</span>
            </label>
            <textarea
              rows={3}
              value={details}
              disabled={isSubmitting}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe what needs review..."
              className="w-full p-3 rounded-xl border border-outline-variant/60 bg-surface-container-low text-xs font-medium text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-60 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-outline-variant/30">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl font-bold text-xs h-10 px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs h-10 px-5 flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Review Request"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function formatRelativeTime(dateStr?: string | null): string {
  if (!dateStr) return "Just now";
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "Just now";
  if (diffHours === 1) return "1 hour ago";
  if (diffHours < 24) return `${diffHours} hours ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "1 day ago";
  return `${diffDays} days ago`;
}

interface UpdateWardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentWard: string;
  currentWardId?: number | null;
  identifier: string | number;
}

export function UpdateWardModal({ isOpen, onClose, currentWard, currentWardId, identifier }: UpdateWardModalProps) {
  const { data: wardsData, isLoading: isLoadingWards } = useWards();
  const updateWardMutation = useUpdateComplaintWard();
  const [selectedWardId, setSelectedWardId] = useState<number | "">(currentWardId || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (currentWardId) {
      setSelectedWardId(currentWardId);
    }
  }, [currentWardId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWardId || typeof selectedWardId !== "number") {
      setErrorMsg("Please select a valid municipal ward.");
      return;
    }
    setErrorMsg(null);

    try {
      await updateWardMutation.mutateAsync({ identifier, wardId: selectedWardId });
      toast.success("Municipal ward updated successfully.");
      onClose();
    } catch (err: any) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;
      if (status === 403) {
        setErrorMsg("You are not authorized to update this complaint's municipal ward.");
      } else if (status === 404 || status === 422) {
        setErrorMsg(detail || "Selected municipal ward was not found or is invalid.");
      } else {
        setErrorMsg(detail || "Unable to update the municipal ward. Please try again.");
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-surface dark:bg-slate-900 border border-outline-variant/60 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold">
              <span className="material-symbols-outlined text-[20px]">map</span>
            </div>
            <div>
              <h3 className="text-title-md font-extrabold text-on-surface">Update Municipal Ward</h3>
              <p className="text-xs text-on-surface-variant">Reassign municipal jurisdiction for this grievance</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-surface-container text-on-surface-variant/70">
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">CURRENT WARD</label>
            <div className="p-3 rounded-xl bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/40 text-body-sm font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-indigo-600 text-[18px]">location_city</span>
              {currentWard || "Unassigned"}
            </div>
          </div>

          <div>
            <label htmlFor="newWardSelect" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">NEW MUNICIPAL WARD <span className="text-error">*</span></label>
            {isLoadingWards ? (
              <div className="h-11 rounded-xl bg-surface-container-low animate-pulse flex items-center px-4 text-xs font-semibold text-on-surface-variant">Loading municipal wards...</div>
            ) : (
              <select
                id="newWardSelect"
                value={selectedWardId}
                onChange={(e) => setSelectedWardId(e.target.value ? Number(e.target.value) : "")}
                className="w-full h-11 px-3.5 bg-surface-container-low dark:bg-slate-800 border border-outline-variant/60 rounded-xl text-on-surface text-body-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40"
              >
                <option value="">Select municipal ward...</option>
                {wardsData?.map((w) => (
                  <option key={w.wardId} value={w.wardId}>
                    {w.wardName} ({w.wardCode})
                  </option>
                ))}
              </select>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/60 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-red-600">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" size="md" onClick={onClose} className="rounded-xl px-5 font-bold">Cancel</Button>
            <Button type="submit" variant="primary" size="md" isLoading={updateWardMutation.isPending} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-6 font-bold shadow-md">Update Ward</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ComplaintDetailView({
  complaint,
  location,
  history = [],
  media = [],
  loading = false,
}: ComplaintDetailViewProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const photos = media.filter(
    (m) => (m.mediaType?.toUpperCase() === "IMAGE" || m.mediaType?.toUpperCase() === "PHOTO") && (m.mediaId || m.mediaUrl)
  );

  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);
  const [copiedId, setCopiedId]             = useState(false);
  const [isExporting, setIsExporting]       = useState(false);
  const [isClosing, setIsClosing]           = useState(false);

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isUpdateWardOpen, setIsUpdateWardOpen] = useState(false);

  const [isFlagging, setIsFlagging]         = useState(false);
  const [isFlagged, setIsFlagged]           = useState(Boolean(complaint?.userFeedbackStatus?.hasFlagged));
  const [flagCategory, setFlagCategory]     = useState<string | null>(complaint?.userFeedbackStatus?.flagCategory || null);

  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [governanceFeedback, setGovernanceFeedback]   = useState<"ACCURATE" | "NEEDS_REVIEW" | null>(
    complaint?.userFeedbackStatus?.governanceFeedback || null
  );
  const [governanceReason, setGovernanceReason]       = useState<string | null>(
    complaint?.userFeedbackStatus?.governanceReason || null
  );

  const generateAiMutation = useGenerateAiSummary();

  const queryClient = useQueryClient();
  const { data: serverWards = [] } = useWards();

  const deptOptionsQuery = useDepartmentOptions();
  const [assignWardId, setAssignWardId]         = useState<number>(0);

  const [assignPriority, setAssignPriority]     = useState<string>("");
  const [assignDeptId, setAssignDeptId]         = useState<number>(0);
  const [assignProviderId, setAssignProviderId] = useState<number>(0);
  const [assignConfirmed, setAssignConfirmed]   = useState<boolean>(false);
  const [assignNotes, setAssignNotes]           = useState<string>("");
  const [isAssigning, setIsAssigning]           = useState<boolean>(false);
  const [isEscalating, setIsEscalating]         = useState<boolean>(false);

  const providersQuery = useQuery({
    queryKey: ["execution-providers", assignDeptId || complaint?.departmentId],
    queryFn: async () => {
      const deptId = assignDeptId || complaint?.departmentId;
      const res = await apiClient.get<Envelope<any[]>>(`/users/execution-providers${deptId ? `?departmentId=${deptId}` : ""}`);
      return res.data.data;
    },
    enabled: true,
  });


  useEffect(() => {
    if (complaint?.userFeedbackStatus) {
      setIsFlagged(Boolean(complaint.userFeedbackStatus.hasFlagged));
      setFlagCategory(complaint.userFeedbackStatus.flagCategory || null);
      setGovernanceFeedback(complaint.userFeedbackStatus.governanceFeedback || null);
      setGovernanceReason(complaint.userFeedbackStatus.governanceReason || null);
    } else {
      setIsFlagged(false);
      setFlagCategory(null);
      setGovernanceFeedback(null);
      setGovernanceReason(null);
    }
  }, [complaint?.complaintId, complaint?.docketNumber, complaint?.userFeedbackStatus]);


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
          onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
        >
          Return to Complaints
        </Button>
      </div>
    );
  }

  const complaintNum = complaint.complaintId || 1;
  const docketNo     = complaint.docketNumber || `CS-2026-${String(complaintNum).padStart(6, "0")}`;

  const descriptionText = complaint.description?.trim() || "No description provided.";

  const categoryName = complaint.category || "General Civic Issue";
  const categoryIcon = getCategoryIcon(complaint.category);

  const wardName =
    complaint.ward ||
    (typeof location === "object" && location?.ward) ||
    (typeof complaint.location === "object" && complaint.location?.ward) ||
    "Not assigned";

  const submittedOn = new Date(complaint.submissionDate || Date.now()).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const lastUpdated = formatRelativeTime(complaint.updatedAt || complaint.submissionDate);

  const priorityStr = (complaint.priority || "MEDIUM").toString().toUpperCase();
  const priorityTone =
    priorityStr === "CRITICAL"
      ? "red"
      : priorityStr === "HIGH"
      ? "orange"
      : priorityStr === "LOW"
      ? "slate"
      : "blue";

  const handleGenerateAiSummary = () => {
    const identifier = complaint?.docketNumber || complaint?.complaintId;
    if (!identifier) return;
    generateAiMutation.mutate(identifier, {
      onSuccess: () => toast.success("AI Case Summary generated successfully!"),
      onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to generate AI Case Summary."),
    });
  };


  const keywords = [
    complaint.category && `#${complaint.category.replace(/[^a-zA-Z0-9]/g, "")}`,
    complaint.issueType && `#${complaint.issueType.replace(/[^a-zA-Z0-9]/g, "")}`,
    wardName !== "Not assigned" && `#${wardName.replace(/[^a-zA-Z0-9]/g, "")}`,
    complaint.status && `#${complaint.status}`,
  ].filter(Boolean) as string[];

  const addressText =
    (typeof complaint.location === "object" ? complaint.location?.address : complaint.location) ||
    (typeof location === "object" ? location?.address : undefined) ||
    "Address not available";

  const landmarkText = complaint.landmark || (typeof location === "object" ? location?.landmark : undefined) || "Not provided";

  const rawLat = complaint.latitude ?? (typeof location === "object" ? location?.latitude : (typeof complaint.location === "object" ? complaint.location?.latitude : undefined));
  const rawLng = complaint.longitude ?? (typeof location === "object" ? location?.longitude : (typeof complaint.location === "object" ? complaint.location?.longitude : undefined));

  const numLat = rawLat !== undefined && rawLat !== null ? Number(rawLat) : null;
  const numLng = rawLng !== undefined && rawLng !== null ? Number(rawLng) : null;

  const hasValidCoords =
    numLat !== null &&
    numLng !== null &&
    !isNaN(numLat) &&
    !isNaN(numLng) &&
    numLat >= -90.0 &&
    numLat <= 90.0 &&
    numLng >= -180.0 &&
    numLng <= 180.0;

  const gpsStr = hasValidCoords ? `${numLat!.toFixed(4)}° N, ${numLng!.toFixed(4)}° E` : "GPS coordinates unavailable";
  const googleMapsUrl = hasValidCoords ? `https://www.google.com/maps/search/?api=1&query=${numLat},${numLng}` : null;

  const officerName = complaint.officerName || "Not assigned";

  const departmentName = complaint.departmentName || "Not assigned";


  const contractorName = complaint.contractorName || "Not assigned";
  const contractorPhone = complaint.contractorPhone;
  const hasContractorPhone = Boolean(contractorPhone);

  const workOrderNumber = complaint.workOrderNumber || "Not created";
  const hasAssignedProvider = Boolean(complaint.executionProviderId || (complaint.contractorName && complaint.contractorName !== "Not assigned"));

  const handleCopyProviderPhone = () => {
    if (!contractorPhone) return;
    navigator.clipboard.writeText(contractorPhone);
    toast.success("Execution provider number copied");
  };



  const isSlaAvailable = Boolean(complaint.slaDeadline);
  const slaHealth = isSlaAvailable ? (complaint.slaHealth || "ON_SCHEDULE") : "TARGET_PENDING";
  const slaDeadlineText = complaint.slaDeadline
    ? new Date(complaint.slaDeadline).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })
    : "SLA Target Pending";
  const slaElapsedPct = isSlaAvailable ? (complaint.slaElapsedPct ?? 0) : 0;
  const slaElapsedText = isSlaAvailable ? `${complaint.slaElapsedHours ?? 0}h elapsed` : "SLA Pending";
  const slaRemainingText = isSlaAvailable ? `${complaint.slaRemainingHours ?? 0}h remaining` : "Not scheduled";
  const isEscalated = Boolean(complaint.isEscalated);


  const slaCalloutText = !isSlaAvailable
    ? "SLA target deadline is pending assignment or policy mapping."
    : slaHealth === "COMPLETED" || slaHealth === "SLA_MET"
    ? "SLA requirement fulfilled. Resolution record closed."
    : slaHealth === "OVERDUE" || slaHealth === "SLA_BREACHED"
    ? isEscalated
      ? "SLA threshold exceeded. Case escalated to administrative officer."
      : "SLA threshold exceeded. Escalation required."
    : slaHealth === "NEAR_EXPIRATION" || slaHealth === "APPROACHING_SLA"
    ? "SLA approaching expiration window (<24 hours remaining)."
    : "SLA health is normal. Case progressing within target timeline.";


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
    const targetIdentifier = complaint.docketNumber || complaint.complaintId;
    if (!targetIdentifier) return;
    setIsExporting(true);
    toast.info("Generating Case Summary PDF Report...");
    try {
      const blob = await complaintsApi.exportComplaintPDF(targetIdentifier);
      if (!blob || !(blob instanceof Blob) || blob.size === 0) {
        throw new Error("Received empty or invalid PDF stream from server");
      }
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `CivicSaathi_${docketNo}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Case Summary PDF downloaded successfully!");
    } catch (err: any) {
      console.error("PDF Export Error Details:", err);
      const statusCode = err?.response?.status;
      const statusText = statusCode ? ` (HTTP ${statusCode})` : "";
      toast.error(`Failed to export PDF report${statusText}.`);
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




  const handleOpenReportModal = () => {
    if (isFlagged) {
      toast.info("You have already reported this complaint.");
      return;
    }
    setIsReportModalOpen(true);
  };

  const handleEscalateCase = async () => {
    const targetIdentifier = complaint?.docketNumber || complaint?.complaintId;
    if (!targetIdentifier || isEscalating) return;
    setIsEscalating(true);
    try {
      await complaintsApi.escalateComplaint(targetIdentifier);
      toast.success("SLA threshold exceeded. Case escalated to administrative officer.");
      queryClient.invalidateQueries({ queryKey: ["complaint"] });
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || err?.response?.data?.message || "Failed to escalate case.");
    } finally {
      setIsEscalating(false);
    }
  };

  const handleReportSubmit = async (category: string, details: string) => {
    const targetIdentifier = complaint?.docketNumber || complaint?.complaintId;
    if (!targetIdentifier || isFlagging) return;
    setIsFlagging(true);
    try {
      await complaintsApi.flagComplaint(targetIdentifier, { category, details });
      setIsFlagged(true);
      setFlagCategory(category);
      setIsReportModalOpen(false);
      toast.success("Information flagged for review.");
      queryClient.invalidateQueries({ queryKey: ["complaint"] });
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setIsFlagged(true);
        setIsReportModalOpen(false);
        toast.info("You have already reported this complaint.");
      } else if (err?.response?.status === 401 || err?.response?.status === 403) {
        toast.error("You must be logged in to submit a report.");
      } else {
        toast.error(err?.response?.data?.detail || "Unable to submit the report. Please try again.");
      }
    } finally {
      setIsFlagging(false);
    }
  };

  const handleGovernanceYes = async () => {
    const targetIdentifier = complaint?.docketNumber || complaint?.complaintId;
    if (!targetIdentifier || isSubmittingFeedback || governanceFeedback) return;
    setIsSubmittingFeedback(true);
    try {
      await complaintsApi.submitGovernanceFeedback(targetIdentifier, { isAccurate: true });
      setGovernanceFeedback("ACCURATE");
      toast.success("Thanks — your confirmation has been recorded.");
      queryClient.invalidateQueries({ queryKey: ["complaint"] });
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    } catch (err: any) {
      if (err?.response?.status === 409) {
        setGovernanceFeedback("ACCURATE");
        toast.info("You have already submitted feedback for this complaint.");
      } else if (err?.response?.status === 401 || err?.response?.status === 403) {
        toast.error("You must be logged in to submit feedback.");
      } else {
        toast.error(err?.response?.data?.detail || "Failed to submit feedback. Please try again.");
      }
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleGovernanceNoOpen = () => {
    if (governanceFeedback) {
      toast.info("You have already submitted feedback for this complaint.");
      return;
    }
    setIsReviewModalOpen(true);
  };

  const handleReviewSubmit = async (reasonCategory: string, details: string) => {
    const targetIdentifier = complaint?.docketNumber || complaint?.complaintId;
    if (!targetIdentifier || isSubmittingFeedback) return;
    setIsSubmittingFeedback(true);
    try {
      await complaintsApi.submitGovernanceFeedback(targetIdentifier, {
        isAccurate: false,
        reasonCategory,
        details,
      });
      setGovernanceFeedback("NEEDS_REVIEW");
      setGovernanceReason(reasonCategory);
      setIsReviewModalOpen(false);
      toast.success("Review request submitted.");
      queryClient.invalidateQueries({ queryKey: ["complaint"] });
      queryClient.invalidateQueries({ queryKey: ["complaints"] });

    } catch (err: any) {
      if (err?.response?.status === 409) {
        setGovernanceFeedback("NEEDS_REVIEW");
        setIsReviewModalOpen(false);
        toast.info("You have already submitted feedback for this complaint.");
      } else if (err?.response?.status === 401 || err?.response?.status === 403) {
        toast.error("You must be logged in to submit a review request.");
      } else {
        toast.error(err?.response?.data?.detail || "Failed to submit review request. Please try again.");
      }
    } finally {
      setIsSubmittingFeedback(false);
    }
  };


  const handleCopyCoords = () => {
    if (hasValidCoords) {
      const coordsStr = `${numLat}, ${numLng}`;
      navigator.clipboard.writeText(coordsStr);
      toast.success("GPS coordinates copied");
    } else {
      toast.info("Location coordinates not geotagged.");
    }
  };

  const handleAssignComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint?.complaintId) return;
    if (!assignWardId || !assignPriority || !assignDeptId || !assignConfirmed) {
      toast.error("Please select Ward, Priority, Department, and confirm verification.");
      return;
    }
    setIsAssigning(true);
    const toastId = toast.loading("Verifying and assigning complaint...");
    try {
      await complaintsApi.assignComplaint(complaint.complaintId, {
        wardId: assignWardId,
        priority: assignPriority,
        departmentId: assignDeptId,
        executionProviderId: assignProviderId || undefined,
        verificationConfirmed: assignConfirmed,
        notes: assignNotes || undefined,
      });

      toast.success("Complaint verified and assigned successfully!", { id: toastId });
      queryClient.invalidateQueries({ queryKey: ["complaint"] });
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to assign complaint. Please try again.", { id: toastId });
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── Top Header Toolbar ────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-outline-variant/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-on-surface-variant">
            <Link to={ROUTES.COMPLAINT_LIST} className="hover:text-primary transition-colors">
              Grievances
            </Link>
            <span>/</span>
            <span className="text-on-surface font-mono font-bold">{docketNo}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-on-surface flex items-center gap-2">
              {complaint.title || "Untitled Grievance"}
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

            <ComplaintStatusBadge status={complaint.status} hasProvider={hasAssignedProvider} />


            <Badge tone={priorityTone as any} className="text-xs font-bold px-2.5 py-0.5">
              {priorityStr} PRIORITY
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

          {user?.role === UserRole.DEPARTMENT_OFFICER && !hasAssignedProvider && (
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => navigate(`${ROUTES.CREATE_WORK_ORDER}?complaintId=${complaint.complaintId}`, { state: { complaintId: complaint.complaintId } })}
              className="h-10 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add_task</span>
              Create Work Order
            </Button>
          )}

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => navigate(`/track?docket=${encodeURIComponent(docketNo)}&from=complaint&complaint=${encodeURIComponent(docketNo)}`)}
            className="h-10 px-4 bg-surface-container-high border border-outline-variant/60 text-on-surface hover:bg-surface-container font-bold text-xs rounded-xl flex items-center gap-1.5"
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
                <span className="material-symbols-outlined text-blue-600 text-[18px]">{categoryIcon}</span>
                {categoryName}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">MUNICIPAL WARD</p>
                {(user?.role === UserRole.DEPARTMENT_OFFICER || user?.role === UserRole.GOVERNMENT_ANALYST || user?.role === UserRole.ADMIN) && (
                  <button
                    type="button"
                    onClick={() => setIsUpdateWardOpen(true)}
                    className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
                  >
                    <span className="material-symbols-outlined text-[12px]">edit</span>
                    Change
                  </button>
                )}
              </div>
              <p className="text-body-md font-extrabold text-on-surface mt-1 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-indigo-600 text-[18px]">map</span>
                {wardName}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">SUBMITTED ON</p>
              <p className="text-body-md font-bold text-on-surface mt-1">
                {submittedOn}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest">LAST UPDATED</p>
              <p className="text-body-md font-extrabold text-blue-600 mt-1 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                {lastUpdated}
              </p>
            </div>
          </div>

          {/* ── MANDATORY OFFICER VERIFICATION & ASSIGNMENT SECTION ───────── */}
          {user?.role !== UserRole.CITIZEN && complaint.status === ComplaintStatus.SUBMITTED ? (
            <div className="bg-amber-500/10 dark:bg-amber-950/40 rounded-3xl border-2 border-amber-500/60 p-6 shadow-lg space-y-5 animate-in fade-in zoom-in-95">
              <div className="flex items-start gap-3 pb-3 border-b border-amber-500/30">
                <div className="p-2 rounded-2xl bg-amber-500 text-white font-bold flex items-center justify-center shrink-0 shadow-md">
                  <span className="material-symbols-outlined text-2xl">assignment_late</span>
                </div>
                <div>
                  <h3 className="text-title-md font-black text-amber-900 dark:text-amber-200 tracking-tight">
                    OFFICER VERIFICATION & ASSIGNMENT — REQUIRED
                  </h3>
                  <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold mt-0.5">
                    This grievance is in <span className="font-extrabold underline">PENDING VERIFICATION</span> status. You MUST complete officer verification and assign Ward, Priority, and Department before operational dispatch or work order creation can proceed.
                  </p>
                </div>
              </div>

              <form onSubmit={handleAssignComplaintSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Ward Selection */}
                  <div>
                    <label className="block text-xs font-extrabold text-on-surface mb-1">
                      Municipal Ward <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={assignWardId}
                      onChange={(e) => setAssignWardId(Number(e.target.value))}
                      required
                      className="w-full h-11 px-3 bg-surface border border-outline-variant rounded-xl text-xs font-bold text-on-surface focus:ring-2 focus:ring-amber-500"
                    >
                      <option value={0}>Select Ward *</option>
                      {serverWards.map((w: any) => (
                        <option key={w.wardId} value={w.wardId}>
                          {w.wardName} ({w.wardCode || w.district})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Priority Selection */}
                  <div>
                    <label className="block text-xs font-extrabold text-on-surface mb-1">
                      Priority Level <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={assignPriority}
                      onChange={(e) => setAssignPriority(e.target.value)}
                      required
                      className="w-full h-11 px-3 bg-surface border border-outline-variant rounded-xl text-xs font-bold text-on-surface focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="">Select Priority *</option>
                      <option value="LOW">LOW</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="HIGH">HIGH</option>
                      <option value="CRITICAL">CRITICAL</option>
                    </select>
                  </div>

                  {/* Department Selection */}
                  <div>
                    <label className="block text-xs font-extrabold text-on-surface mb-1">
                      Assign Department <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={assignDeptId}
                      onChange={(e) => setAssignDeptId(Number(e.target.value))}
                      required
                      className="w-full h-11 px-3 bg-surface border border-outline-variant rounded-xl text-xs font-bold text-on-surface focus:ring-2 focus:ring-amber-500"
                    >
                      <option value={0}>Select Department *</option>
                      {deptOptionsQuery.data?.map((d: any) => (
                        <option key={d.departmentId} value={d.departmentId}>
                          {d.departmentName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Execution Provider Selection */}
                  <div>
                    <label className="block text-xs font-extrabold text-on-surface mb-1">
                      Execution Provider
                    </label>
                    <select
                      value={assignProviderId}
                      onChange={(e) => setAssignProviderId(Number(e.target.value))}
                      className="w-full h-11 px-3 bg-surface border border-outline-variant rounded-xl text-xs font-bold text-on-surface focus:ring-2 focus:ring-amber-500"
                    >
                      <option value={0}>Select Execution Provider</option>
                      {providersQuery.data?.map((p: any) => (
                        <option key={p.userId} value={p.userId}>
                          {p.organizationName || p.fullName} ({p.providerType === "MUNICIPAL_FIELD_TEAM" ? "Municipal Team" : (p.providerType || "Provider")})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>


                {/* Notes & Verification */}
                <div className="space-y-3 pt-2 border-t border-amber-500/20">
                  <div>
                    <label className="block text-xs font-extrabold text-on-surface mb-1">
                      Verification Notes / Instructions (Optional)
                    </label>
                    <textarea
                      value={assignNotes}
                      onChange={(e) => setAssignNotes(e.target.value)}
                      placeholder="Add officer verification remarks, field instructions, or triage notes..."
                      className="w-full h-20 p-3 bg-surface border border-outline-variant rounded-xl text-xs text-on-surface focus:ring-2 focus:ring-amber-500"
                    />
                  </div>

                  <label className="flex items-center gap-3 cursor-pointer bg-surface/80 p-3 rounded-xl border border-amber-500/40">
                    <input
                      type="checkbox"
                      checked={assignConfirmed}
                      onChange={(e) => setAssignConfirmed(e.target.checked)}
                      required
                      className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500"
                    />
                    <span className="text-xs font-extrabold text-on-surface">
                      I confirm that I have reviewed the submitted complaint details, validated the ward location, and authorized officer assignment.
                    </span>
                  </label>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={!assignWardId || !assignPriority || !assignDeptId || !assignConfirmed || isAssigning}
                  className="w-full h-11 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]">verified</span>
                  {isAssigning ? "Verifying & Assigning..." : "VERIFY & ASSIGN COMPLAINT"}
                </Button>
              </form>
            </div>
          ) : (
            <div className="bg-emerald-500/10 dark:bg-emerald-950/30 rounded-3xl border border-emerald-500/40 p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-black text-xs uppercase tracking-wider">
                <span className="material-symbols-outlined text-[18px]">verified</span>
                {hasAssignedProvider ? "OFFICER VERIFIED & EXECUTION PROVIDER ASSIGNED" : "OFFICER VERIFIED"}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
                <div><span className="text-on-surface-variant font-medium">Ward:</span> <span className="font-bold text-on-surface">{wardName}</span></div>
                <div><span className="text-on-surface-variant font-medium">Priority:</span> <span className="font-bold text-on-surface">{priorityStr}</span></div>
                <div><span className="text-on-surface-variant font-medium">Department:</span> <span className="font-bold text-on-surface">{departmentName}</span></div>
                <div><span className="text-on-surface-variant font-medium">Verification Status:</span> <span className="font-bold text-on-surface">{hasAssignedProvider ? "EXECUTION PROVIDER ASSIGNED" : "VERIFIED (AWAITING PROVIDER)"}</span></div>
              </div>
            </div>

          )}

          {/* AI Executive Summary Banner */}
          <div className="p-5 rounded-3xl bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-surface dark:from-blue-950/70 dark:via-indigo-950/40 dark:to-slate-900 border border-blue-200/80 dark:border-blue-800/70 space-y-3 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-200/40 dark:border-blue-800/40 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-blue-700 dark:text-blue-300">
                    CIVICSAATHI AI CASE SUMMARY
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.2 rounded ${
                    complaint?.aiSummary
                      ? complaint.aiVerified
                        ? "bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                        : "bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-800"
                      : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                  }`}>
                    {complaint?.aiSummary
                      ? complaint.aiVerified
                        ? "VERIFIED AI ANALYSIS"
                        : "AI SUMMARY"
                      : "AI UNAVAILABLE"}
                  </span>
                </div>
              </div>

              {!complaint?.aiSummary && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={generateAiMutation.isPending}
                  onClick={handleGenerateAiSummary}
                  className="bg-blue-600 hover:bg-blue-700 text-white border-none font-extrabold text-xs rounded-xl h-8 px-3.5 shrink-0 flex items-center gap-1.5 shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {generateAiMutation.isPending ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Analyzing Case...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
                      Generate AI Case Summary
                    </>
                  )}
                </Button>
              )}
            </div>

            {generateAiMutation.isPending ? (
              <div className="py-2 space-y-2 animate-pulse">
                <div className="h-4 bg-blue-200/60 dark:bg-blue-900/60 rounded-lg w-3/4" />
                <div className="h-4 bg-blue-200/40 dark:bg-blue-900/40 rounded-lg w-1/2" />
              </div>
            ) : generateAiMutation.isError ? (
              <div className="flex items-center justify-between gap-3 text-xs text-red-600 dark:text-red-400 font-bold bg-red-50 dark:bg-red-950/50 p-3 rounded-xl border border-red-200 dark:border-red-900">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  Failed to generate AI summary.
                </div>
                <button
                  type="button"
                  onClick={handleGenerateAiSummary}
                  className="underline hover:text-red-700 text-xs font-bold"
                >
                  Retry
                </button>
              </div>
            ) : complaint?.aiSummary ? (
              <p className="text-xs sm:text-body-sm text-on-surface leading-relaxed font-medium">
                {complaint.aiSummary}
              </p>
            ) : (
              <p className="text-xs sm:text-body-sm text-on-surface-variant/80 italic font-medium">
                No AI case summary recorded for this complaint yet. Click above to generate real-time AI case analysis.
              </p>
            )}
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
            {keywords.length > 0 && (
              <div className="pt-3 border-t border-outline-variant/30 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mr-1">
                  KEYWORDS:
                </span>
                {keywords.map((tag) => (
                  <span key={tag} className="px-2.5 py-1 rounded-lg bg-surface-container-low text-on-surface-variant text-xs font-mono font-bold border border-outline-variant/40 hover:text-primary transition-colors cursor-pointer">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Incident Location & GIS Mapping */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 sm:p-7 shadow-sm space-y-4 font-sans text-on-surface">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-title-md font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-red-500 text-[20px]">location_on</span>
                Incident Location &amp; GIS Mapping
              </h3>

              <div className="flex items-center gap-3 text-xs">
                {hasValidCoords && (
                  <button
                    type="button"
                    onClick={handleCopyCoords}
                    className="font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[14px]">content_copy</span>
                    Copy GPS
                  </button>
                )}
                {googleMapsUrl && (
                  <>
                    {hasValidCoords && <span>&bull;</span>}
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                      Open in Google Maps
                    </a>
                  </>
                )}
              </div>
            </div>

            {/* Location Data Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-surface-container-low border border-outline-variant/40 text-xs">
              <div>
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">ADDRESS</span>
                <span className="font-bold text-on-surface leading-tight block mt-0.5">
                  {addressText}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">LANDMARK</span>
                <span className="font-bold text-on-surface leading-tight block mt-0.5">
                  {landmarkText}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider block">GPS COORDINATES</span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400 block mt-0.5">
                  {gpsStr}
                </span>
              </div>
            </div>

            {/* Real Interactive Leaflet GIS Map */}
            {hasValidCoords ? (
              <LocationMap
                latitude={numLat}
                longitude={numLng}
                address={addressText}
                title="Incident Location Map"
                badgeText={wardName !== "Not assigned" ? wardName : undefined}
                heightClass="h-72 sm:h-80"
                zoom={15}
                isLoading={loading}
              />
            ) : (
              <div className="relative w-full h-48 rounded-2xl bg-surface-container-low border border-outline-variant/50 p-6 flex flex-col items-center justify-center text-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[28px]">location_off</span>
                </div>
                <p className="text-body-sm font-extrabold text-on-surface">Location not geotagged</p>
                <p className="text-[11px] text-on-surface-variant max-w-xs">
                  This complaint does not contain valid GPS latitude and longitude coordinates.
                </p>
              </div>
            )}
          </div>

          {/* Photo Evidence Gallery */}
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
                {history?.length || 1} Milestones Logged
              </span>
            </div>

            <div className="space-y-6 relative border-l-2 border-outline-variant/40 ml-4 pl-6">
              {(history && history.length > 0
                ? history.map((item, idx) => {
                    const rawActor = item.actorName || item.actorRole || (item as any).updatedBy || (item as any).actor;
                    const formattedActor =
                      typeof rawActor === "string" && rawActor.trim() && !/^\d+$/.test(rawActor.trim())
                        ? rawActor.trim()
                        : "Municipal Officer";
                    const statusTitle = item.newStatus
                      ? `Status: ${String(item.newStatus).replace("_", " ")}`
                      : "Status Updated";
                    const transitionRemarks =
                      item.remarks && item.remarks.trim()
                        ? item.remarks.trim()
                        : item.oldStatus
                        ? `Status transitioned from ${String(item.oldStatus).replace("_", " ")} to ${String(
                            item.newStatus || "UPDATED"
                          ).replace("_", " ")}.`
                        : `Status set to ${String(item.newStatus || "UPDATED").replace("_", " ")}.`;

                    return {
                      title: statusTitle,
                      actor: formattedActor,
                      time: item.updatedAt ? new Date(item.updatedAt).toLocaleString() : "Recently",
                      status: idx === 0 ? "IN_PROGRESS" : "COMPLETED",
                      remarks: transitionRemarks,
                    };
                  })
                : [
                    {
                      title: "Grievance Registered",
                      actor: "Citizen",
                      time: submittedOn,
                      status: "COMPLETED",
                      remarks: `Complaint ticket #${docketNo} registered in system.`,
                    },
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
        </div>

        {/* ── Right Column (30% - 3 cols): Assignment & SLA Sidebar ───── */}
        <div className="lg:col-span-3 space-y-6 sticky top-20">

          {/* ASSIGNED EXECUTION PROVIDER Card */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-5">
            <h3 className="text-title-md font-extrabold text-on-surface pb-2 border-b border-outline-variant/40 flex items-center justify-between">
              <span>ASSIGNED EXECUTION PROVIDER</span>
              {complaint.contractorName ? (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                  Assigned
                </span>
              ) : (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-50 text-amber-700">
                  Not Assigned
                </span>
              )}
            </h3>

            <div className="space-y-4">
              {complaint.contractorName ? (
                <div className="bg-surface-container-low p-3.5 rounded-2xl border border-outline-variant/30 space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white font-black flex items-center justify-center text-sm shadow-sm shrink-0">
                      <span className="material-symbols-outlined text-[22px]">engineering</span>
                    </div>
                    <div>
                      <p className="text-body-md font-extrabold text-on-surface leading-tight">{contractorName}</p>
                      <p className="text-[12px] text-on-surface-variant font-medium">
                        {complaint.providerType === "MUNICIPAL_FIELD_TEAM" ? "Municipal Field Team" : (complaint.providerType || "Execution Provider")} • {departmentName}
                      </p>
                    </div>
                  </div>

                  {contractorPhone && (
                    <div className="flex items-center justify-between text-xs pt-2 border-t border-outline-variant/20">
                      <span className="text-on-surface-variant font-extrabold uppercase text-[10px] tracking-wider">PROVIDER CONTACT</span>
                      <span className="font-bold text-on-surface font-mono text-[11px]">{contractorPhone}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-300 space-y-1">
                  <p className="text-xs font-extrabold flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[18px]">warning</span>
                    Execution Provider Not Assigned
                  </p>
                  <p className="text-[11px] font-medium leading-normal">
                    ⚠️ Execution provider assignment required before work-order dispatch.
                  </p>
                </div>
              )}

              {/* Verified Officer / Responsibility Section */}
              <div className="border-t border-outline-variant/30 pt-3 space-y-2.5 text-xs">
                <div className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1">
                  Officer Responsibility & Audit
                </div>

                <div className="flex justify-between">
                  <span className="text-on-surface-variant font-medium">VERIFIED BY</span>
                  <span className="font-bold text-on-surface">{officerName}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-on-surface-variant font-medium">DEPARTMENT</span>
                  <span className="font-bold text-on-surface">{departmentName}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-on-surface-variant font-medium">COMPLAINT WARD</span>
                  <span className="font-bold text-on-surface">{wardName}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-on-surface-variant font-medium">WORK ORDER</span>
                  <span className="font-mono font-bold text-primary">{workOrderNumber}</span>
                </div>
              </div>



              <Button
                type="button"
                variant="outline"
                size="md"
                disabled={!hasContractorPhone}
                onClick={handleCopyProviderPhone}
                className="w-full border-outline-variant/60 text-on-surface hover:bg-surface-container-low font-bold text-xs rounded-xl h-10 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">content_copy</span>
                {hasContractorPhone ? "Copy Execution Provider Number" : "Contact number unavailable"}
              </Button>

            </div>
          </div>

          {/* SLA Resolution Progress Widget */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-title-md font-extrabold text-on-surface">SLA Resolution Timer</h3>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                slaHealth === "COMPLETED"
                  ? "bg-emerald-100 text-emerald-800"
                  : slaHealth === "OVERDUE"
                  ? "bg-red-100 text-red-800"
                  : slaHealth === "NEAR_EXPIRATION"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-blue-100 text-blue-800"
              }`}>
                {slaHealth.replace("_", " ")}
              </span>
            </div>

            <p className="text-body-sm text-on-surface-variant">
              Expected Target: <strong className="text-on-surface">{slaDeadlineText}</strong>
            </p>

            {/* SLA Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-2.5 rounded-full bg-outline-variant/30 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    slaHealth === "OVERDUE" ? "bg-red-600" : slaHealth === "NEAR_EXPIRATION" ? "bg-amber-600" : "bg-blue-600"
                  }`}
                  style={{ width: `${slaElapsedPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-bold text-on-surface-variant">
                <span>{slaElapsedText} ({slaElapsedPct}%)</span>
                <span className="text-blue-700 dark:text-blue-400 font-extrabold">{slaRemainingText}</span>
              </div>
            </div>

            {/* SLA Callout Banner */}
            <div className={`p-4 rounded-2xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              slaHealth === "OVERDUE" || slaHealth === "SLA_BREACHED"
                ? isEscalated
                  ? "bg-emerald-950/60 border-emerald-800/60 text-emerald-200"
                  : "bg-amber-950/60 border-amber-800/60 text-amber-200"
                : "bg-emerald-50/80 dark:bg-emerald-950/60 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200"
            }`}>
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">
                  {slaHealth === "OVERDUE" || slaHealth === "SLA_BREACHED"
                    ? (isEscalated ? "verified" : "warning")
                    : "check_circle"}
                </span>
                <p className="leading-snug font-bold">
                  {slaCalloutText}
                </p>
              </div>

              {(slaHealth === "OVERDUE" || slaHealth === "SLA_BREACHED") && !isEscalated && (
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={isEscalating}
                  onClick={handleEscalateCase}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl h-8 px-3 shrink-0 flex items-center gap-1 shadow-xs"
                >
                  {isEscalating ? (
                    <>
                      <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Escalating...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[16px]">priority_high</span>
                      Escalate Case
                    </>
                  )}
                </Button>
              )}
            </div>

          </div>

          {/* Case Actions */}
          <div className="bg-surface rounded-3xl border border-outline-variant/60 p-6 shadow-sm space-y-3">
            <button
              type="button"
              disabled={isFlagged}
              onClick={handleOpenReportModal}
              className={`w-full py-2.5 px-3 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 border ${
                isFlagged
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700 cursor-not-allowed"
                  : "text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 border-red-200/60"
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">
                {isFlagged ? "check_circle" : "flag"}
              </span>
              {isFlagged ? (flagCategory ? `Reported (${flagCategory})` : "Report Submitted") : "Flag Inaccurate Information"}
            </button>
          </div>

          {/* Feedback Rating Card */}
          <div className="bg-surface-container-low rounded-3xl border border-outline-variant/50 p-5 space-y-3 text-center">
            <p className="text-body-sm font-extrabold text-on-surface">Help Us Improve Governance</p>
            <p className="text-[11px] text-on-surface-variant">Are the progress updates accurate so far?</p>

            {governanceFeedback === "ACCURATE" ? (
              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200 text-xs text-center space-y-1">
                <p className="font-extrabold flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-emerald-600">check_circle</span>
                  Feedback Recorded (Accurate)
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                  Thanks for confirming. Your feedback has been recorded.
                </p>
              </div>
            ) : governanceFeedback === "NEEDS_REVIEW" ? (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-800/40 text-amber-900 dark:text-amber-200 text-xs text-center space-y-1">
                <p className="font-extrabold flex items-center justify-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-amber-600">rate_review</span>
                  Review Requested {governanceReason ? `(${governanceReason})` : ""}
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                  Review request submitted. Thank you for helping improve case accuracy.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={isSubmittingFeedback}
                  onClick={handleGovernanceYes}
                  className="bg-surface hover:bg-surface-container font-bold rounded-xl h-9 text-xs disabled:opacity-50 flex items-center justify-center gap-1"
                >
                  {isSubmittingFeedback ? (
                    <span className="w-3.5 h-3.5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Yes, Accurate"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={isSubmittingFeedback}
                  onClick={handleGovernanceNoOpen}
                  className="bg-surface hover:bg-surface-container font-bold rounded-xl h-9 text-xs disabled:opacity-50"
                >
                  No, Needs Review
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Modals */}
      <ReportInaccurateModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSubmit={handleReportSubmit}
        isSubmitting={isFlagging}
      />

      <RequestReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        onSubmit={handleReviewSubmit}
        isSubmitting={isSubmittingFeedback}
      />

      <UpdateWardModal
        isOpen={isUpdateWardOpen}
        onClose={() => setIsUpdateWardOpen(false)}
        currentWard={wardName}
        currentWardId={complaint.wardId || (typeof location === "object" ? location?.wardId : undefined)}
        identifier={docketNo}
      />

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
