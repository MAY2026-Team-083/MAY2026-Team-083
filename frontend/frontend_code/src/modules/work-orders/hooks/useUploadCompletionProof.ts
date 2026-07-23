import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadCompletionProof } from "../api";

export const useUploadCompletionProof = (workOrderId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (formData: FormData) => uploadCompletionProof(workOrderId, formData),
    onSuccess: () => {
      // Invalidate the specific work order and the list
      queryClient.invalidateQueries({ queryKey: ["work-order", workOrderId] });
      queryClient.invalidateQueries({ queryKey: ["work-orders"] });
    },
  });
};
