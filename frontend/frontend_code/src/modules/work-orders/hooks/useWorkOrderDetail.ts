import { useQuery } from "@tanstack/react-query";
import { getWorkOrderById } from "../api";

export const useWorkOrderDetail = (id: string) => {
  return useQuery({
    queryKey: ["work-order", id],
    queryFn: () => getWorkOrderById(id),
    enabled: !!id,
  });
};
