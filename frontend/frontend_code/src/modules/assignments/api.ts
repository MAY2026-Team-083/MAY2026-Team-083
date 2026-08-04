import { apiClient } from "@/lib/api-client";
import type { Envelope } from "@/types/api";
import type { Assignment, CreateAssignmentRequest, UpdateAssignmentRequest } from "./types";

export const assignmentsApi = {
  getAssignmentsForComplaint: (complaintId: number) =>
    apiClient.get<Envelope<Assignment[]>>(`/complaints/${complaintId}/assignments`).then((res) => res.data.data),

  createAssignment: (complaintId: number, body: CreateAssignmentRequest) =>
    apiClient.post<Envelope<Assignment>>(`/complaints/${complaintId}/assignments`, body).then((res) => res.data.data),

  updateAssignment: (assignmentId: number, body: UpdateAssignmentRequest) =>
    apiClient.patch<Envelope<Assignment>>(`/assignments/${assignmentId}`, body).then((res) => res.data.data),

  deleteAssignment: (assignmentId: number) =>
    apiClient.delete(`/assignments/${assignmentId}`).then((res) => res.data),
};
