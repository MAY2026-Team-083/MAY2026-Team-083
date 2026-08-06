import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { escalationsApi } from "../api";
import type { CreateSLAPolicyRequest } from "../types";

export function useEscalationKpiSummary() {
  return useQuery({
    queryKey: ["escalations", "kpi-summary"],
    queryFn: () => escalationsApi.kpiSummary(),
  });
}

export function useSlaPolicies(params?: { page?: number; pageSize?: number; categoryId?: number }) {
  return useQuery({
    queryKey: ["escalations", "sla-policies", params],
    queryFn: () => escalationsApi.getSlaPolicies(params),
  });
}

export function useCreateSlaPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateSLAPolicyRequest) => escalationsApi.createSlaPolicy(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["escalations", "sla-policies"] });
    },
  });
}

export function useDeleteSlaPolicy() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string | number) => escalationsApi.deleteSlaPolicy(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["escalations", "sla-policies"] });
    },
  });
}
