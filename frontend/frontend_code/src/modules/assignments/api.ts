import { apiClient } from "@/lib/api-client";
import type { Assignment, CreateAssignmentRequest, AssignmentFilterParams } from "./types";

export const assignmentsApi = {
  getAssignments: (params?: AssignmentFilterParams) =>
    apiClient.get<Assignment[]>("/assignments", { params }).then((res) => res.data),

  getAssignmentById: (id: number) =>
    apiClient.get<Assignment>(`/assignments/${id}`).then((res) => res.data),

  createAssignment: (body: CreateAssignmentRequest) =>
    apiClient.post<Assignment>("/assignments", body).then((res) => res.data),
};
