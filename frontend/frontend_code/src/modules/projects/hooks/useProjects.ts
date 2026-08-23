import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../api";
import type { CreateProjectRequest, ProjectFilterParams } from "../types";

export function useProjects(params?: ProjectFilterParams) {
  return useQuery({
    queryKey: ["projects", params],
    queryFn: () => projectsApi.getProjects(params),
  });
}

export function useProjectDashboardSummary() {
  return useQuery({
    queryKey: ["projects", "summary"],
    queryFn: projectsApi.getProjectSummary,
  });
}


export function useProjectDetail(id: number) {
  return useQuery({
    queryKey: ["projects", id],
    queryFn: () => projectsApi.getProjectById(id),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateProjectRequest) => projectsApi.createProject(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}
