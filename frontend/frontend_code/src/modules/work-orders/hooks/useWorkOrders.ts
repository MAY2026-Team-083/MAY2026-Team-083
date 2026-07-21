import { useQuery } from "@tanstack/react-query";
import { getWorkOrders } from "../api";
import { WorkOrderFilterParams } from "../types";

export const useWorkOrders = (params: WorkOrderFilterParams) => {
  return useQuery({
    queryKey: ["work-orders", params],
    queryFn: () => getWorkOrders(params),
    placeholderData: (prev) => prev,
  });
};
