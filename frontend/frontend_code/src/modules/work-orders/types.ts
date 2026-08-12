import type { PaginationParams } from "@/types/api";
import type { PriorityLevel, WorkStatus } from "@/types/enums";

/**
 * Row returned by GET /work-orders.
 * Used in tables and dashboard summaries.
 */
export interface WorkOrderListItem {
  workOrderId: number;
  orderNumber: string;
  title: string;
  location: string;
  priority: PriorityLevel;
  status: WorkStatus;
  deadline: string;
  assignedTo?: string;
}

/**
 * Dashboard KPI response.
 */
export interface WorkOrderDashboardSummary {
  assigned: number;
  dueToday: number;
  overdue: number;
  completedThisWeek: number;
  efficiencyPct: number;
}

/**
 * Geographic location attached to a work order.
 */
export interface WorkOrderLocation {
  address: string;
  lat: number;
  lng: number;
}

/**
 * Completion evidence.
 */
export interface WorkOrderEvidence {
  beforeImages: string[];
  afterImages: string[];
}

/**
 * Timeline/status history entry.
 */
export interface StatusUpdate {
  status: WorkStatus;
  updatedAt: string;
  updatedBy: string;
  comment?: string;
}

/**
 * Full work order.
 */
export interface WorkOrder {
  id: string;

  // Human-readable work order number
  orderNumber: string;

  complaintId: number | string;

  complaintTitle: string;

  // Optional if backend doesn't expose it separately
  title?: string;

  category: string;

  description?: string;

  priority: PriorityLevel;

  status: WorkStatus;

  departmentId?: string;

  departmentName: string;

  executionProviderId?: string;

  workerName: string;

  officerName?: string;

  scheduledDate?: string;

  deadline: string;

  location?: WorkOrderLocation;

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
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}