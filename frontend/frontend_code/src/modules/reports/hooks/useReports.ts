import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { ReportItem } from "@/types/reports";
import { PaginatedResponse } from "@/types/api";

export const useReports = (page = 1) => {
  return useQuery({
    queryKey: ["reports", page],
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<ReportItem>>(`/reports?page=${page}`);
      return data;
    },
  });
};
