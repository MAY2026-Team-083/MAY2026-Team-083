import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createWorkOrder, CreateWorkOrderPayload } from "../api";

export const useCreateWorkOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { assignmentId: number; payload: CreateWorkOrderPayload }) => {
      return createWorkOrder(data.assignmentId, data.payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
};
