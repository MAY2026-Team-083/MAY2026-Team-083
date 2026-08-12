import type { ComplaintStatus, PriorityLevel, EvidenceType, EvidenceRole } from "@/types/enums";
export type { ComplaintStatus, EvidenceType, EvidenceRole };

/** Row shape returned by GET /complaints — used by dashboard recent-complaint tables. */
export interface ComplaintListItem {
  complaintId:  number;
  docketNumber: string;
  category:     string;
  location:     string;
  ward:         string;
  status:       ComplaintStatus;
  priority:     PriorityLevel;
  updatedAt:    string;
}

/** GET /complaints/dashboard-summary — powers the Overview KPI row on the citizen dashboard. */
export interface ComplaintDashboardSummary {
  total:             number;
  resolved:          number;
  inProgress:        number;
  pending:           number;
  newThisMonth:      number;
  resolutionRatePct: number;
  avgResolutionDays: number;
}

/** GET /complaints/officer-dashboard-summary — powers the Overview KPI row on the officer "Department Overview" dashboard. */
export interface OfficerDashboardSummary {
  pendingComplaints: number;
  pendingTrend:      string;
  overdueSla:        number;
  avgResolutionDays: number;
  deptWorkloadPct:   number;
}

/** Detailed representation of a complaint entity – mirrors the `complaints` table. */
export interface ComplaintDetail {
  /** Primary key */
  complaintId: number;
  /** Human‑readable docket/ ticket number */
  docketNumber: string;
  /** Parent ticket number if this complaint was created from another ticket */
  parentTicketNumber?: string | null;
  /** Identifier of the citizen who filed the complaint */
  citizenId: number;
  /** Category identifier – required per DB schema */
  categoryId: number;
  /** AI‑recommended category (INT column) */
  aiRecommendedCategory?: number | null;
  /** Confidence score for the AI recommendation */
  aiCategoryConfidence?: number | null;
  /** Title of the complaint */
  title: string;
  /** Full description */
  description: string;
  /** Current status */
  status: ComplaintStatus;
  /** When the complaint was submitted */
  submissionDate: string;
  /** When the complaint was resolved (nullable) */
  resolutionDate?: string | null;
  /** Record creation timestamp */
  createdAt: string;
}

/** History record for a complaint's status changes – mirrors `complaint_status_history`. */
export interface ComplaintTimelineEvent {
  /** Primary key of the history record */
  historyId: number;
  /** Foreign key to the complaint */
  complaintId: number;
  /** Status before the change (nullable) */
  oldStatus?: ComplaintStatus | null;
  /** Status after the change */
  newStatus: ComplaintStatus;
  /** Optional remarks supplied when changing status */
  remarks?: string | null;
  /** Identifier of the user who performed the update */
  updatedBy: number;
  /** Timestamp of the update */
  updatedAt: string;
}

/** Location information attached to a complaint – mirrors `complaint_locations`. */
export interface ComplaintLocation {
  /** Primary key */
  locationId: number;
  /** Foreign key to the complaint */
  complaintId: number;
  /** Latitude coordinate */
  latitude: number;
  /** Longitude coordinate */
  longitude: number;
  /** Optional address string */
  address?: string | null;
  /** Optional ward name */
  ward?: string | null;
  /** Optional district name */
  district?: string | null;
  /** GPS captured flag */
  isGpsCaptured?: boolean;
}

/** Evidence attached to a complaint – mirrors `evidence` table.
 *  The enums `EvidenceType` and `EvidenceRole` are not present in the codebase yet;
 *  they are kept as `string` for now with a TODO to replace them when the enums become available.
 */
export interface ComplaintEvidence {
  /** Primary key of the evidence record */
  evidenceId: number;
  /** Foreign key to the complaint */
  complaintId: number;
  /** Optional work order identifier */
  workOrderId?: number | null;
  evidenceType: EvidenceType;
  /** Role of the evidence (e.g., CITIZEN_SUBMISSION, OFFICER_INSPECTION) */
  evidenceRole: EvidenceRole;
  /** URL to the media file, if applicable */
  mediaUrl?: string | null;
  /** Text content of the evidence (e.g., comment), if applicable */
  textContent?: string | null;
  /** User who uploaded the evidence */
  uploadedBy: number;
  /** Timestamp of upload */
  uploadedAt: string;
}

export interface Complaint extends ComplaintDetail {
  priority: PriorityLevel;

  category: string;

  location?: ComplaintLocation;

  evidence?: ComplaintEvidence[];

  timeline?: ComplaintTimelineEvent[];

  departmentName?: string;

  officerName?: string;

  updatedAt?: string;
}

export interface ComplaintFilterParams {
  page?: number;
  pageSize?: number;

  search?: string;

  status?: ComplaintStatus;

  priority?: PriorityLevel;

  categoryId?: number;

  ward?: string;

  sortBy?: string;

  sortOrder?: "asc" | "desc";
}

export interface CreateComplaintRequest {
  title: string;

  description: string;

  categoryId: number;

  latitude: number;

  longitude: number;

  address?: string;

  priority?: PriorityLevel;
}

export interface UpdateComplaintRequest {
  title?: string;

  description?: string;

  categoryId?: number;

  status?: ComplaintStatus;

  priority?: PriorityLevel;
}

/** Officer complaint list row — richer than ComplaintListItem, includes officer, GPS, overdue flag. */
export interface ComplaintRowItem {
  id: number;
  docket: string;
  citizen: string;
  citizenPhone: string;
  category: string;
  priority: PriorityLevel;
  department: string;
  ward: string;
  status: ComplaintStatus;
  submitted: string;
  updatedAt: string;
  isOverdue: boolean;
  officer: string;
  description: string;
  location: string;
  gps: string;
}
