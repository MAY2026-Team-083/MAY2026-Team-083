import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "../api";
import type { NotificationFilters } from "../types";

export function useNotificationSummary() {
  return useQuery({
    queryKey: ["notifications", "summary"],
    queryFn:  notificationsApi.summary,
  });
}

export function useNotificationList(filters: NotificationFilters) {
  return useQuery({
    queryKey: ["notifications", "list", filters],
    queryFn:  () => notificationsApi.list(filters),
  });
}

function useInvalidateNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
}

export function useMarkNotificationRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess:  invalidate,
  });
}

export function useMarkAllNotificationsRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess:  invalidate,
  });
}
