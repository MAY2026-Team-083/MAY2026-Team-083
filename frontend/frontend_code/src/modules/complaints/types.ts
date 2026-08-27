import type { ComplaintStatus, PriorityLevel, EvidenceType, EvidenceRole } from "@/types/enums";
export type { ComplaintStatus, EvidenceType, EvidenceRole };

/** Row shape returned by GET /complaints — used by dashboard recent-complaint tables. */
export interface ComplaintListItem {
  complaintId: number;
  docketNumber: string;
  parentTicketNumber?: string | null;
  citizenId?: number;
  categoryId?: number | null;
  issueTypeId?: number | null;
  title?: string | null;
  description?: string | null;
  status: ComplaintStatus;
  submissionDate: string;
  resolutionDate?: string | null;
  category?: string;
  issueType?: string;
  location?: string;
  ward?: string;
  priority?: PriorityLevel;
  updatedAt?: string;
}

/** GET /complaints/dashboard-summary — powers the Overview KPI row on the citizen dashboard. */
export interface ComplaintDashboardSummary {
  total:             number;
  resolved:          number;
  inProgress:        number;
  pending:           number;
  submitted?:        number;
  overdue?:          number;
  critical?:         number;
  newThisMonth:      number;
  resolutionRatePct: number;
  avgResolutionDays: number;
}


/** GET /complaints/officer-dashboard-summary — powers the Overview KPI row on the officer "Department Overview" dashboard. */
export interface OfficerDashboardSummary {
  activeComplaints?: number;
  pendingComplaints: number;
  totalComplaints?:  number;
  pendingTrend:      string;
  overdueSla:        number;
  avgResolutionDays: number | null;
  deptWorkloadPct:   number | null;
}


export interface DailyComplaintVolumeItem {
  date:  string;
  day:   string;
  count: number;
  submitted?: number;
}

/** Detailed representation of a complaint entity – mirrors backend ComplaintResponse schema. */
export interface ComplaintResponse {
  complaintId: number;
  docketNumber: string;
  parentTicketNumber?: string | null;
  citizenId: number;
  categoryId?: number | null;
  issueTypeId?: number | null;
  title?: string | null;
  description?: string | null;
  status: ComplaintStatus;
  submissionDate: string;
  resolutionDate?: string | null;
  category?: string;
  issueType?: string;
  location?: string | ComplaintLocation;
  landmark?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  district?: string | null;
  wardId?: number | null;
  ward?: string | null;
  priority?: PriorityLevel | string | null;
  updatedAt?: string | null;
  reinforcementCount?: number;
  departmentName?: string | null;
  departmentPhone?: string | null;
  departmentId?: number | null;
  officerName?: string | null;
  officerEmployeeId?: string | null;
  officerDesignation?: string | null;
  officerWard?: string | null;
  contractorName?: string | null;
  contractorPhone?: string | null;
  executionProviderId?: number | null;
  providerType?: string | null;

  assignmentId?: number | null;
  workOrderNumber?: string | null;


  workOrderStatus?: string | null;
  slaTargetHours?: number | null;
  slaDeadline?: string | null;
  slaElapsedHours?: number | null;
  slaRemainingHours?: number | null;
  slaElapsedPct?: number | null;
  slaHealth?: string | null;
  isEscalated?: boolean;
  escalatedAt?: string | null;
  aiSummary?: string | null;

  aiVerified?: boolean;
  userFeedbackStatus?: UserFeedbackStatus | null;
}

export interface UserFeedbackStatus {
  hasFlagged: boolean;
  flagCategory?: string | null;
  governanceFeedback?: "ACCURATE" | "NEEDS_REVIEW" | null;
  governanceReason?: string | null;
}

export interface ComplaintDetail extends ComplaintResponse {
  aiRecommendedCategory?: number | null;
  aiCategoryConfidence?: number | null;
  createdAt?: string;
}

export interface IssueTypeResponse {
  issueTypeId: number;
  categoryId: number;
  issueName: string;
  description?: string | null;
  isActive: boolean;
  displayOrder: number;
}

/** History record for a complaint's status changes – mirrors backend ComplaintStatusHistoryItem schema. */
export interface ComplaintTimelineEvent {
  historyId: number;
  oldStatus?: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  remarks?: string | null;
  updatedBy: number;
  actorName?: string | null;
  actorRole?: string | null;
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
  /** Optional ward id */
  wardId?: number | null;
  /** Optional ward name */
  ward?: string | null;
  /** Optional district name */
  district?: string | null;
  /** Optional landmark string */
  landmark?: string | null;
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

export interface EvidenceAnalysisItem {
  index: number;
  isRelevant: boolean;
  confidence: number;
  reason: string;
}

export interface ClassificationAnalysis {
  matchesSelectedCategory?: boolean | null;
  matchesSelectedIssueType?: boolean | null;
  recommendedCategoryId?: number | null;
  recommendedCategoryName?: string | null;
  recommendedIssueTypeId?: number | null;
  recommendedIssueName?: string | null;
  confidence?: number | null;
  reason: string;
}

export interface TextSuggestion {
  available: boolean;
  suggestion?: string | null;
  reason?: string | null;
}

export interface ComplaintAnalysisResponse {
  isAiAvailable: boolean;
  modelUsed?: string | null;
  usedFallback?: boolean;
  evidence: EvidenceAnalysisItem[];
  classification: ClassificationAnalysis;
  titleSuggestion: TextSuggestion;
  descriptionSuggestion: TextSuggestion;
}

export interface CandidateDuplicateItem {
  complaintId: number;
  docketNumber: string;
  distanceMeters: number;
  categoryMatch: boolean;
  issueTypeMatch: boolean;
  similarityScore?: number | null;
  status: string;
  confidence: "HIGH" | "POSSIBLE" | "LOW";
  recommendation: "REINFORCE" | "REPORT_SEPARATELY";
  reason: string;
  title?: string | null;
  description?: string | null;
  submissionDate?: string | null;
  reinforcementCount?: number;
}

export interface ComplaintDuplicateCheckResponse {
  hasPotentialDuplicates: boolean;
  isAiAvailable: boolean;
  modelUsed?: string | null;
  usedFallback?: boolean;
  candidates: CandidateDuplicateItem[];
}

export interface ComplaintReinforceResponse {
  reinforcementId: number;
  parentComplaintId: number;
  docketNumber: string;
  message: string;
  totalReinforcements: number;
}
