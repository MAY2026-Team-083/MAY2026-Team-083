import { useQuery } from "@tanstack/react-query";
import { getComplaintById, getComplaintByDocket, getComplaintHistory } from "../api";

/** Unified hook that fetches a complaint by numeric ID or docket string with strict query-key isolation. */
export function useComplaintByIdentifier(identifier: string | number, options?: { enableLivePolling?: boolean }) {
  const clean = String(identifier ?? "").trim();
  const enabled = Boolean(clean) && clean !== "0";
  const enableLivePolling = options?.enableLivePolling ?? false;

  const complaint = useQuery({
    queryKey: ["complaints", "detail", clean] as const,
    queryFn: () => {
      if (/^\d+$/.test(clean)) {
        return getComplaintById(parseInt(clean, 10));
      }
      return getComplaintByDocket(clean);
    },
    enabled,
    retry: false,
    refetchInterval: enableLivePolling ? 15000 : false,
    refetchIntervalInBackground: false,
  });

  const complaintId = complaint.data?.complaintId;

  const history = useQuery({
    queryKey: ["complaints", "detail", clean, "history", complaintId] as const,
    queryFn: () => getComplaintHistory(complaintId!),
    enabled: Boolean(complaintId),
    retry: false,
  });

  return { complaint, history };
}

/** Legacy wrapper for numeric IDs */
export function useComplaintDetail(complaintId: number) {
  return useComplaintByIdentifier(complaintId);
}

/** Legacy wrapper for docket numbers */
export function useComplaintByDocket(docketNumber: string, options?: { enableLivePolling?: boolean }) {
  return useComplaintByIdentifier(docketNumber, options);
}
