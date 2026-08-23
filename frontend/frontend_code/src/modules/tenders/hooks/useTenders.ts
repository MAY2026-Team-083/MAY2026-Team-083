import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { tendersApi } from "../api";
import type { CreateTenderRequest, TenderFilterParams } from "../types";

export function useTenders(params?: TenderFilterParams) {
  return useQuery({
    queryKey: ["tenders", params],
    queryFn: () => tendersApi.getTenders(params),
  });
}

export function useTenderDashboardSummary() {
  return useQuery({
    queryKey: ["tenders", "summary"],
    queryFn: tendersApi.getTenderSummary,
  });
}


export function useTenderDetail(id: number) {
  return useQuery({
    queryKey: ["tenders", id],
    queryFn: () => tendersApi.getTenderById(id),
    enabled: !!id,
  });
}

export function useCreateTender() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTenderRequest) => tendersApi.createTender(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tenders"] });
    },
  });
}
