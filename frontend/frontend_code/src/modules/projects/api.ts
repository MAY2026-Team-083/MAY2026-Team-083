import { apiClient } from "@/lib/api-client";
import type { Envelope, ListEnvelope } from "@/types/api";
import type { Project, CreateProjectRequest, ProjectFilterParams } from "./types";

export const projectsApi = {
  getProjects: (params?: ProjectFilterParams) =>
    apiClient.get<ListEnvelope<Project>>("/projects", { params }).then((res) => res.data.data),

  getProjectSummary: () =>
    apiClient.get<Envelope<Record<string, any>>>("/projects/summary").then((res) => res.data.data),

  getProjectById: (id: number) =>
    apiClient.get<Envelope<Project>>(`/projects/${id}`).then((res) => res.data.data),

  createProject: (body: CreateProjectRequest) =>
    apiClient.post<Envelope<Project>>("/projects", body).then((res) => res.data.data),
};
