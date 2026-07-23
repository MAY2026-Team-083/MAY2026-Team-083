import { useQuery } from "@tanstack/react-query";
import { getWorkOrderTimeline } from "../api";

export const useWorkOrderTimeline = (workOrderId: string) => {
  return useQuery({
    queryKey: ["work-order-timeline", workOrderId],
    queryFn: () => getWorkOrderTimeline(workOrderId),
    enabled: !!workOrderId,
  });
};
