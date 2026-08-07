import type { Priority, Severity, AssignmentRole } from "@/types/enums";

export interface Assignment {
  assignmentId: number;
  complaintId: number;
  departmentId: number;
  role: AssignmentRole;
  priority: Priority;
  severity: Severity;
  assignedBy?: number | null;
  assignedDate: string;
  completionDeadline?: string | null;
}

export interface CreateAssignmentRequest {
  departmentId: number;
  role: AssignmentRole;
  priority: Priority;
  severity: Severity;
  completionDeadline?: string | null;
}

export interface UpdateAssignmentRequest {
  departmentId?: number;
  priority?: Priority;
  severity?: Severity;
  completionDeadline?: string | null;
}
