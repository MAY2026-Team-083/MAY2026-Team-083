import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { createComplaint, reopenComplaint, updateComplaint } from "../api";

function invalidateComplaintQueries() {
  return queryClient.invalidateQueries({ queryKey: ["complaints"] });
}

/** Creates a complaint and refreshes all complaint-related cached data. */
export function useCreateComplaint() {
  return useMutation({
    mutationFn: createComplaint,
    onSuccess: invalidateComplaintQueries,
  });
}

/** Updates a complaint and refreshes all complaint-related cached data. */
export function useUpdateComplaint() {
  return useMutation({
    mutationFn: (variables: Parameters<typeof updateComplaint>) => updateComplaint(...variables),
    onSuccess: invalidateComplaintQueries,
  });
}

/** Reopens a complaint and refreshes all complaint-related cached data. */
export function useReopenComplaint() {
  return useMutation({
    mutationFn: (variables: Parameters<typeof reopenComplaint>) => reopenComplaint(...variables),
    onSuccess: invalidateComplaintQueries,
  });
}
