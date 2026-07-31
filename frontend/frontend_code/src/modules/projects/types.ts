import type { ProjectStatus } from "@/types/enums";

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
  status: ProjectStatus;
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
  status?: ProjectStatus;
  departmentId?: number;
  page?: number;
  pageSize?: number;
}
