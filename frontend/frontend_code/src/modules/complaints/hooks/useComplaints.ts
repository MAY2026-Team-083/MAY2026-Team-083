import { useQuery } from "@tanstack/react-query";
import { getComplaints } from "../api";
import type { ComplaintFilter } from "../types";

/** Fetches and caches the complaint list for the supplied filters. */
export function useComplaints(filters: ComplaintFilter) {
  return useQuery({
    queryKey: ["complaints", filters] as const,
    queryFn: () => getComplaints(filters),
  });
}
