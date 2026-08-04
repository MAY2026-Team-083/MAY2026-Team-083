import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWorkOrder } from "../api";
import { CreateWorkOrderPayload } from "../schemas";

export const useCreateWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { assignmentId: number; payload: CreateWorkOrderPayload } | (CreateWorkOrderPayload & { assignmentId?: number })) => {
      const assignmentId = "assignmentId" in data && typeof data.assignmentId === "number" ? data.assignmentId : (data as any).assignmentId || 1;
      const payload = "payload" in data && data.payload ? data.payload : data;
      return createWorkOrder(assignmentId, payload as any);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
};
