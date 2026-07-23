import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { DashboardStats, RecentActivity } from "@/types/dashboard";

export const useDashboardStats = () => {
  return useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: DashboardStats }>("/dashboard/stats");
      return data.data;
    },
  });
};

export const useRecentActivity = () => {
  return useQuery({
    queryKey: ["dashboard", "activity"],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: RecentActivity[] }>("/dashboard/activity");
      return data.data;
    },
  });
};
