import type { PaginationParams } from "@/types/api";
import type { PriorityLevel, WorkStatus } from "@/types/enums";

/**
 * Row returned by GET /work-orders.
 * Used in tables and dashboard summaries.
 */
export interface WorkOrderListItem {
  workOrderId: number;
  assignmentId?: number;
  executionProviderId?: number | null;
  workOrderBatchId?: number | null;
  workStatus?: WorkStatus;
  scheduledDate?: string | null;
  completionDeadline?: string | null;
  instructions?: string | null;
  completedAt?: string | null;
  docketNumber?: string | null;
  title?: string | null;
  category?: string | null;
  description?: string | null;
  location?: string | null;
  complaintId?: number | null;
  priority?: string | null;
  providerName?: string | null;
}

/**
 * Completion evidence.
 */
export interface WorkOrderEvidence {
  beforeImages?: string[];
  afterImages?: string[];
}

/**
 * Timeline/status history entry.
 */
export interface StatusUpdate {
  status?: WorkStatus;
  updatedAt?: string;
  updatedBy?: string;
  comment?: string;
}

/**
 * Full work order API response schema (mirrors backend WorkOrderResponse).
 */
export interface WorkOrderResponse {
  workOrderId: number;
  assignmentId: number;
  executionProviderId?: number | null;
  workOrderBatchId?: number | null;
  workStatus: WorkStatus;
  scheduledDate?: string | null;
  completionDeadline?: string | null;
  instructions?: string | null;
  completedAt?: string | null;
  docketNumber?: string | null;
  title?: string | null;
  category?: string | null;
  description?: string | null;
  location?: string | null;
  complaintId?: number | null;
  priority?: string | null;
  providerName?: string | null;
}

export interface WorkOrder extends WorkOrderResponse {
  id?: string;
  orderNumber?: string;
  complaintTitle?: string;
  status?: WorkStatus;
  departmentId?: string;
  departmentName?: string;
  workerName?: string;
  officerName?: string;
  deadline?: string;
  evidence?: WorkOrderEvidence;
  timeline?: StatusUpdate[];
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Query parameters for listing work orders.
 */
export interface WorkOrderFilterParams extends PaginationParams {
  limit?: number;
  search?: string;
  status?: WorkStatus;
  workStatus?: WorkStatus;
  priority?: PriorityLevel;
  executionProviderId?: number;
  overdue?: boolean;
  slaStatus?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}


export interface WorkOrderDashboardSummary {
  assigned: number;
  dueToday: number;
  overdue: number;
  completedThisWeek: number;
  totalAll: number;
  avgDispatchDays?: number | null;
  efficiencyPct: number;
  onTrackPct: number;
  queueCounts: Record<string, number>;
}

export interface OperationalTemplate {
  templateId: string;
  templateCode?: string;
  title: string;
  shortDescription?: string;
  categoryId?: number;
  categoryName?: string;
  issueTypeId?: number;
  issueTypeName?: string;
  departmentId?: number;
  departmentName?: string;
  workType?: string;
  executionDurationHours: number;
  directives: string;
  iconName?: string;
  icon?: string;
}