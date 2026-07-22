import { useMutation, useQueryClient } from "@tanstack/react-query";
import { verifyWorkOrder } from "../api";
import { VerifyWorkOrderPayload } from "../schemas";

export const useVerifyWorkOrder = (workOrderId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VerifyWorkOrderPayload) => verifyWorkOrder(workOrderId, payload),
    onSuccess: () => {
      // Invalidate the specific work order and the list
      queryClient.invalidateQueries({ queryKey: ["work-order", workOrderId] });
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
};
