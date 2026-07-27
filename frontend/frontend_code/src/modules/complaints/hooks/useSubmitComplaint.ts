import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createComplaint, reopenComplaint, updateComplaint } from "../api";
import type { UpdateComplaintRequest, ReopenComplaintRequest } from "../schemas";

/** Creates a complaint and refreshes all complaint-related cached data. */
export function useCreateComplaint() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createComplaint,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}

/** Updates a complaint and refreshes all complaint-related cached data. */
export function useUpdateComplaint() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      complaintId,
      request,
    }: {
      complaintId: number;
      request: UpdateComplaintRequest;
    }) => updateComplaint(complaintId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}

/** Reopens a complaint and refreshes all complaint-related cached data. */
export function useReopenComplaint() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      complaintId,
      request,
    }: {
      complaintId: number;
      request: ReopenComplaintRequest;
    }) => reopenComplaint(complaintId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
    },
  });
}
