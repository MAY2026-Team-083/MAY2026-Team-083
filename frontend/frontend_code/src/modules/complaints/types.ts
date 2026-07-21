import type { ComplaintStatus, Priority, Severity, AssignmentRole } from "@/types/enums";
import type { PaginationParams } from "@/types/api";

export type { ComplaintStatus, Priority, Severity, AssignmentRole };

export type ISODateString = string;
export type MediaType = "IMAGE" | "VIDEO";

export type EvidenceRole =
  | "SUBMISSION"
  | "BEFORE_RESOLUTION"
  | "AFTER_RESOLUTION"
  | "PROGRESS_PROOF"
  | "COMMENT";

export interface ComplaintCategory {
  readonly categoryId: number;
  readonly categoryName: string;
  readonly description?: string;
}

export interface ComplaintDetail {
  readonly complaintId: number;
  readonly docketNumber: string;
  readonly title: string;
  readonly description: string;
  readonly status: ComplaintStatus;
  readonly categoryId: number | null;
  readonly citizenId: number;
  readonly parentTicketNumber: string | null;
  readonly submissionDate: ISODateString;
  readonly resolutionDate: ISODateString | null;
}

export type ComplaintSummary = Omit<ComplaintDetail, "description" | "parentTicketNumber">;

export interface ComplaintLocation {
  readonly locationId: number;
  readonly complaintId: number;
  readonly latitude: number;
  readonly longitude: number;
  readonly address: string | null;
  readonly ward: string | null;
  readonly district: string | null;
  readonly landmark?: string | null;
  readonly isGpsCaptured: boolean;
}

export interface ComplaintAttachment {
  readonly mediaId: number;
  readonly complaintId: number;
  readonly mediaUrl: string;
  readonly mediaType: MediaType;
  readonly uploadedAt: ISODateString;
  readonly uploadedBy: number;
}

export interface ComplaintTimelineEvent {
  readonly historyId: number;
  readonly oldStatus: ComplaintStatus | null;
  readonly newStatus: ComplaintStatus;
  readonly remarks: string | null;
  readonly updatedBy: number;
  readonly updatedAt: ISODateString;
}

export interface ComplaintComment {
  readonly commentId: number;
  readonly complaintId: number;
  readonly textContent: string;
  readonly evidenceRole: EvidenceRole;
  readonly uploadedBy: number;
  readonly uploadedAt: ISODateString;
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
  categoryId?: number | null;
}

export interface ReopenComplaintRequest {
  remarks?: string;
}

export type ComplaintSortField = "submissionDate" | "status" | "docketNumber";
export type SortDirection = "asc" | "desc";

export interface ComplaintSort {
  field: ComplaintSortField;
  direction: SortDirection;
}

export interface ComplaintFilter extends PaginationParams {
  status?: ComplaintStatus;
  categoryId?: number;
  ward?: string;
  citizenId?: number;
  departmentId?: number;
  dateFrom?: ISODateString;
  dateTo?: ISODateString;
}
