import { Priority, WorkStatus } from "@/types/enums";
import { PaginationParams } from "@/types/api";

export interface WorkOrder {
  id: string;
  complaintId: string;
  complaintTitle: string;
  category: string;
  description?: string;
  departmentId: string;
  departmentName: string;
  executionProviderId: string;
  workerName: string;
  officerName?: string;
  priority: Priority;
  status: WorkStatus;
  deadline: string;
  scheduledDate?: string;
  lastUpdated: string;
  location?: {
    address: string;
    lat: number;
    lng: number;
  };
  evidence?: {
    beforeImages: string[];
    afterImages: string[];
  };
  statusHistory?: StatusUpdate[];
}

export interface StatusUpdate {
  status: WorkStatus;
  updatedAt: string;
  updatedBy: string;
  comment?: string;
}

export interface WorkOrderFilterParams extends PaginationParams {
  search?: string;
  status?: WorkStatus;
  priority?: Priority;
  departmentId?: string;
  sortBy?: "deadline" | "lastUpdated";
  sortOrder?: "asc" | "desc";
}
