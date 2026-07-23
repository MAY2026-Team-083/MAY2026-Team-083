import { useQuery } from "@tanstack/react-query";
import { complaintsApi, type ListComplaintsParams } from "../api";

/** Recent complaints for dashboard tables — full filterable list lives in the Complaints List branch. */
export function useRecentComplaints(params: ListComplaintsParams = { limit: 5 }) {
  return useQuery({
    queryKey: ["complaints", "recent", params],
    queryFn:  () => complaintsApi.list(params),
  });
}

export function useComplaintDashboardSummary() {
  return useQuery({
    queryKey: ["complaints", "dashboard-summary"],
    queryFn:  complaintsApi.dashboardSummary,
  });
}

export function useOfficerDashboardSummary() {
  return useQuery({
    queryKey: ["complaints", "officer-dashboard-summary"],
    queryFn:  complaintsApi.officerDashboardSummary,
  });
}
