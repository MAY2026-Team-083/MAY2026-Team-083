import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { departmentsApi } from "../api";
import type { DepartmentCreateRequest } from "../types";

export interface DepartmentPayload {
  name: string;
  code: string;
  jurisdiction?: string;
  head?: string;
  color?: string;
}

export function useDepartments() {
  return useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const res = await departmentsApi.list();
      return res.data;
    },
  });
}

export function useDepartmentOptions() {
  return useQuery({
    queryKey: ["departments", "options"],
    queryFn: () => departmentsApi.options(),
  });
}

export function useDepartmentDetail(id: number | string) {
  return useQuery({
    queryKey: ["departments", id],
    queryFn: () => departmentsApi.getById(id),
    enabled: Boolean(id),
  });
}


export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: DepartmentCreateRequest) => departmentsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
  });
}
