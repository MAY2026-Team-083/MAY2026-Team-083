
export enum ProjectUiStatus {
  NOT_STARTED = "NOT_STARTED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED   = "COMPLETED",
  ON_HOLD     = "ON_HOLD",
  CANCELLED   = "CANCELLED",
  PLANNED     = "PLANNED",
}

/**
 * Representation of the `projects` table per authoritative ERD.
 */
export interface Project {
  projectId: number;
  tenderId: number;
  tenderTitle?: string;
  executionTeamId?: number | null;
  teamName?: string;
  departmentId?: number | null;
  departmentName?: string;
  projectName: string;
  status: ProjectUiStatus;
  progressPercentage: number;
  startDate?: string;
  targetCompletionDate?: string;
  createdAt?: string;
}

export interface CreateProjectRequest {
  tenderId: number;
  projectName: string;
  departmentId?: number;
  executionTeamId?: number;
  targetCompletionDate?: string;
}

export interface ProjectFilterParams {
  search?: string;
  status?: ProjectUiStatus;
  departmentId?: number;
  page?: number;
  pageSize?: number;
}
