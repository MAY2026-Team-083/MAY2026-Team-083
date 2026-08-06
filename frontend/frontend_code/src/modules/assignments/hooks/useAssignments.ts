import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { assignmentsApi } from "../api";
import type { CreateAssignmentRequest, UpdateAssignmentRequest } from "../types";

export function useAssignmentsForComplaint(complaintId: number) {
  return useQuery({
    queryKey: ["assignments", "complaint", complaintId],
    queryFn: () => assignmentsApi.getAssignmentsForComplaint(complaintId),
    enabled: !!complaintId,
  });
}

export function useCreateAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ complaintId, body }: { complaintId: number; body: CreateAssignmentRequest }) =>
      assignmentsApi.createAssignment(complaintId, body),
    onSuccess: (_, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["assignments", "complaint", variables.complaintId] });
      void queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}

export function useUpdateAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ assignmentId, body }: { assignmentId: number; body: UpdateAssignmentRequest }) =>
      assignmentsApi.updateAssignment(assignmentId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
      void queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}
