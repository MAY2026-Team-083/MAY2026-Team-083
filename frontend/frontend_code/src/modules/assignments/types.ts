import type { Priority, Severity } from "@/types/enums";

/**
 * Representation of the `assignments` table per authoritative ERD.
 */
export interface Assignment {
  assignmentId: number;
  complaintId: number;
  departmentId: number;
  assignedBy?: number | null;
  priority: Priority;
  severity: Severity;
  assignedDate: string;
  deadline?: string | null;
  departmentName?: string;
  officerName?: string;
}

export interface CreateAssignmentRequest {
  complaintId: number;
  departmentId: number;
  assignedBy?: number;
  priority: Priority;
  severity: Severity;
  deadline?: string;
}

export interface AssignmentFilterParams {
  complaintId?: number;
  departmentId?: number;
  page?: number;
  pageSize?: number;
}
