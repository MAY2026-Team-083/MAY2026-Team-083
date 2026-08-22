import type { ComplaintStatus, PriorityLevel, EvidenceType, EvidenceRole } from "@/types/enums";
export type { ComplaintStatus, EvidenceType, EvidenceRole };

/** Row shape returned by GET /complaints — used by dashboard recent-complaint tables. */
export interface ComplaintListItem {
  complaintId: number;
  docketNumber: string;
  parentTicketNumber?: string | null;
  citizenId?: number;
  categoryId?: number | null;
  title?: string | null;
  description?: string | null;
  status: ComplaintStatus;
  submissionDate: string;
  resolutionDate?: string | null;
  category?: string;
  location?: string;
  ward?: string;
  priority?: PriorityLevel;
  updatedAt?: string;
}

export interface WeatherSummary {
  temperature: number;
  unit: string;
  condition: string;
  icon: string;
  weatherCode: number;
  observedAt?: string | null;
  source: string;
}

export interface LocationSummary {
  city: string;
  state: string;
  ward?: string | null;
  latitude?: number | null;
  longitude?: number | null;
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
  activeInArea?:     number;
  location?:         LocationSummary;
  weather?:          WeatherSummary | null;
}

/** GET /complaints/officer-dashboard-summary — powers the Overview KPI row on the officer "Department Overview" dashboard. */
export interface OfficerDashboardSummary {
  pendingComplaints: number;
  pendingTrend:      string;
  overdueSla:        number;
  avgResolutionDays: number;
  deptWorkloadPct:   number;
}

/** Detailed representation of a complaint entity – mirrors backend ComplaintResponse schema. */
export interface ComplaintResponse {
  complaintId: number;
  docketNumber: string;
  parentTicketNumber?: string | null;
  citizenId: number;
  categoryId?: number | null;
  title?: string | null;
  description?: string | null;
  status: ComplaintStatus;
  submissionDate: string;
  resolutionDate?: string | null;
}

export interface ComplaintDetail extends ComplaintResponse {
  aiRecommendedCategory?: number | null;
  aiCategoryConfidence?: number | null;
  createdAt?: string;
  category?: string;
  location?: string | ComplaintLocation;
  ward?: string;
  priority?: PriorityLevel;
  updatedAt?: string;
}

/** History record for a complaint's status changes – mirrors backend ComplaintStatusHistoryItem schema. */
export interface ComplaintTimelineEvent {
  historyId: number;
  oldStatus?: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  remarks?: string | null;
  updatedBy: number;
  updatedAt: string;
}

export interface ComplaintTimelineEventUI extends ComplaintTimelineEvent {
  complaintId?: number;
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

export interface ComplaintLocationInput {
  latitude: number;
  longitude: number;
  address?: string;
  ward?: string;
  district?: string;
  landmark?: string;
  isGpsCaptured: boolean;
}

export interface CreateComplaintRequest {
  title: string;
  description: string;
  categoryId?: number | null;
  location: ComplaintLocationInput;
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
