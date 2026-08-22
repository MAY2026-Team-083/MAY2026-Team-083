import { useQuery } from "@tanstack/react-query";
import { getComplaintById, getComplaintByDocket, getComplaintHistory } from "../api";

/** Fetches a complaint and its status history when a valid identifier is supplied. */
export function useComplaintDetail(complaintId: number) {
  const enabled = complaintId > 0;

  const complaint = useQuery({
    queryKey: ["complaints", complaintId] as const,
    queryFn: () => getComplaintById(complaintId),
    enabled,
    retry: false,
  });

  const history = useQuery({
    queryKey: ["complaints", complaintId, "history"] as const,
    queryFn: () => getComplaintHistory(complaintId),
    enabled,
    retry: false,
  });

  return { complaint, history };
}

/** Fetches a complaint by docket number and its status history with live polling option. */
export function useComplaintByDocket(docketNumber: string, options?: { enableLivePolling?: boolean }) {
  const clean = docketNumber.trim();
  const enabled = Boolean(clean);
  const enableLivePolling = options?.enableLivePolling ?? true;

  const complaint = useQuery({
    queryKey: ["complaints", "by-docket", clean] as const,
    queryFn: () => getComplaintByDocket(clean),
    enabled,
    retry: false,
    refetchInterval: enableLivePolling ? 15000 : false,
    refetchIntervalInBackground: false,
  });

  const complaintId = complaint.data?.complaintId;

  const history = useQuery({
    queryKey: ["complaints", complaintId, "history"] as const,
    queryFn: () => getComplaintHistory(complaintId!),
    enabled: Boolean(complaintId),
    retry: false,
    refetchInterval: enableLivePolling && Boolean(complaintId) ? 15000 : false,
    refetchIntervalInBackground: false,
  });

  return { complaint, history };
}
