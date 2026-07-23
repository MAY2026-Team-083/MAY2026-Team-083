import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { AnalyticsData } from "@/types/analytics";

export const useAnalytics = () => {
  return useQuery({
    queryKey: ["analytics"],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: AnalyticsData }>("/analytics");
      return data.data;
    },
  });
};
