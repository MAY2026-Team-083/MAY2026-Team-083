import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWorkOrder } from "../api";
import { CreateWorkOrderPayload } from "../schemas";

export const useCreateWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateWorkOrderPayload) => createWorkOrder(payload),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
};
