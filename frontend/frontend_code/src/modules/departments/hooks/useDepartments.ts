import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { mockDepartments } from "../data";

export interface DepartmentPayload {
  name: string;
  code: string;
  jurisdiction: string;
  head: string;
  color: string;
}

export function useDepartments() {
  return useQuery({
    queryKey: ["departments"],
    queryFn: async () => mockDepartments,
  });
}

export function useDepartmentDetail(id: number) {
  return useQuery({
    queryKey: ["departments", id],
    queryFn: async () => mockDepartments.find((d: any) => d.id === id) || mockDepartments[0],
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: DepartmentPayload) => {
      const newDept = {
        id: String(mockDepartments.length + 1),
        name: payload.name,
        category: "General",
        head: payload.head || "Unassigned",
        officers: 1,
        activeCases: 0,
        resolvedRate: "100%",
        slaCompliance: "100%",
        status: "Active" as const,
      };
      mockDepartments.push(newDept as any);
      return newDept;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
  });
}
