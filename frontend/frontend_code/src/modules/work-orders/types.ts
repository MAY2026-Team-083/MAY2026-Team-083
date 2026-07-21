import { Priority, WorkStatus } from "@/types/enums";
import { PaginationParams } from "@/types/api";

export interface WorkOrder {
  id: string;
  complaintId: string;
  complaintTitle: string;
  category: string;
  departmentId: string;
  departmentName: string;
  executionProviderId: string;
  workerName: string;
  priority: Priority;
  status: WorkStatus;
  deadline: string;
  lastUpdated: string;
}

export interface WorkOrderFilterParams extends PaginationParams {
  search?: string;
  status?: WorkStatus;
  priority?: Priority;
  departmentId?: string;
  sortBy?: "deadline" | "lastUpdated";
  sortOrder?: "asc" | "desc";
}
