
export enum TenderUiStatus {
  DRAFT = "DRAFT",
  PUBLISHED = "PUBLISHED",
  CLOSED = "CLOSED",
  AWARDED = "AWARDED",
  CANCELLED = "CANCELLED",
  EVALUATING = "EVALUATING",
}

/**
 * Representation of the `tenders` table per authoritative ERD.
 */
export interface Tender {
  tenderId: number;
  createdBy: number;
  createdByName?: string;
  title: string;
  status: TenderUiStatus;
  publishDate?: string | null;
  closingDate?: string | null;
  budgetAmount?: number;
  departmentName?: string;
  createdAt?: string;
}

export interface CreateTenderRequest {
  title: string;
  departmentId?: number;
  budgetAmount?: number;
  publishDate?: string;
  closingDate?: string;
}

export interface TenderFilterParams {
  search?: string;
  status?: TenderUiStatus;
  page?: number;
  pageSize?: number;
}
