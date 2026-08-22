import { useQuery } from "@tanstack/react-query";
import { complaintsApi, type ListComplaintsParams } from "../api";

/** Filterable list of complaints — used by ComplaintListPage and dashboard recent-complaint tables. */
export function useRecentComplaints(params: ListComplaintsParams = { limit: 5 }) {
  return useQuery({
    queryKey: ["complaints", "recent", params],
    queryFn:  () => complaintsApi.list(params),
  });
}

export function useComplaintDashboardSummary(coords?: { latitude?: number; longitude?: number }) {
  return useQuery({
    queryKey: ["complaints", "dashboard-summary", coords?.latitude, coords?.longitude],
    queryFn:  () => complaintsApi.dashboardSummary(coords?.latitude, coords?.longitude),
  });
}

export function useOfficerDashboardSummary() {
  return useQuery({
    queryKey: ["complaints", "officer-dashboard-summary"],
    queryFn:  complaintsApi.officerDashboardSummary,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: complaintsApi.getCategories,
    staleTime: 24 * 60 * 60 * 1000,
  });
}
