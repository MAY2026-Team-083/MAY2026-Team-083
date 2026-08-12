import { useMutation, useQueryClient } from "@tanstack/react-query";
import { workOrdersApi } from "../api";
import { VerifyWorkOrderPayload } from "../schemas";

export const useVerifyWorkOrder = (workOrderId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VerifyWorkOrderPayload) => {
      if (payload.action === "RETURN_FOR_CORRECTION" || payload.action === "REJECT") {
        return workOrdersApi.returnWorkOrder(workOrderId, {
          remarks: payload.remarks || "Returned for correction",
        });
      }
      return workOrdersApi.verify(workOrderId, { remarks: payload.remarks });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["work-order", workOrderId] });
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
};
