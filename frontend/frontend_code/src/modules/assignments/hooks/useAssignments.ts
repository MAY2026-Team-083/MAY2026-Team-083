import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { assignmentsApi } from "../api";
import type { CreateAssignmentRequest, AssignmentFilterParams } from "../types";

export function useAssignments(params?: AssignmentFilterParams) {
  return useQuery({
    queryKey: ["assignments", params],
    queryFn: () => assignmentsApi.getAssignments(params),
  });
}

export function useAssignmentDetail(id: number) {
  return useQuery({
    queryKey: ["assignments", id],
    queryFn: () => assignmentsApi.getAssignmentById(id),
    enabled: !!id,
  });
}

export function useCreateAssignment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateAssignmentRequest) => assignmentsApi.createAssignment(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
      void queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}
