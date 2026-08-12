import type { PriorityLevel, SeverityLevel, AssignmentRole } from "@/types/enums";

export interface Assignment {
  assignmentId: number;
  complaintId: number;
  departmentId: number;
  role: AssignmentRole;
  priority: PriorityLevel;
  severity: SeverityLevel;
  assignedBy?: number | null;
  assignedDate: string;
  completionDeadline?: string | null;
}

export interface CreateAssignmentRequest {
  departmentId: number;
  role: AssignmentRole;
  priority: PriorityLevel;
  severity: SeverityLevel;
  completionDeadline?: string | null;
}

export interface UpdateAssignmentRequest {
  departmentId?: number;
  priority?: PriorityLevel;
  severity?: SeverityLevel;
  completionDeadline?: string | null;
}
