import { useQuery } from "@tanstack/react-query";
import { getComplaintById, getComplaintHistory } from "../api";

/** Fetches a complaint and its status history when a valid identifier is supplied. */
export function useComplaintDetail(complaintId: number) {
  const enabled = complaintId > 0;

  const complaint = useQuery({
    queryKey: ["complaints", complaintId] as const,
    queryFn: () => getComplaintById(complaintId),
    enabled,
  });

  const history = useQuery({
    queryKey: ["complaints", complaintId, "history"] as const,
    queryFn: () => getComplaintHistory(complaintId),
    enabled,
  });

  return { complaint, history };
}
