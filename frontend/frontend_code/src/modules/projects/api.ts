import type { Project, CreateProjectRequest, ProjectFilterParams } from "./types";

export const projectsApi = {
  getProjects: (_params?: ProjectFilterParams) =>
    Promise.resolve<Project[]>([]),

  getProjectById: (_id: number) =>
    Promise.resolve<any>(null),

  createProject: (_body: CreateProjectRequest) =>
    Promise.reject(new Error("Service Unavailable: Project creation backend is not implemented.")),
};
