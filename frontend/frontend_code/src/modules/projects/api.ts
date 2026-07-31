import { apiClient } from "@/lib/api-client";
import type { Project, CreateProjectRequest, ProjectFilterParams } from "./types";

export const projectsApi = {
  getProjects: (params?: ProjectFilterParams) =>
    apiClient.get<Project[]>("/projects", { params }).then((res) => res.data),

  getProjectById: (id: number) =>
    apiClient.get<Project>(`/projects/${id}`).then((res) => res.data),

  createProject: (body: CreateProjectRequest) =>
    apiClient.post<Project>("/projects", body).then((res) => res.data),
};
