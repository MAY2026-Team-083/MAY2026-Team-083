/* -------------------------------------------------------------------------
 * Notifications hooks – merged version
 *
 * The feature branch introduces newer, more expressive hooks and a
 * refetch interval for unread count.  The dev branch still provides
 * summary/list hooks used elsewhere.  We expose **both** sets for
 * backwards compatibility.
 * ----------------------------------------------------------------------- */
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

/* API imports – we can safely use both the wrapper object and the new
   async helpers because the merged `api.ts` now exports both. */
import { notificationsApi } from "../api"; // old object
import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} from "../api";
import type { NotificationFilter, NotificationFilters } from "../types";

/* -------------------------------------------------------------------------
 * Backward‑compatible helpers (dev branch)
 * ----------------------------------------------------------------------- */
export function useNotificationSummary() {
  return useQuery({
    queryKey: ["notifications", "summary"],
    queryFn: notificationsApi.summary,
  });
}

export function useNotificationList(filters: NotificationFilters) {
  return useQuery({
    queryKey: ["notifications", "list", filters],
    queryFn: () => notificationsApi.list(filters),
  });
}

/* -------------------------------------------------------------------------
 * New feature‑branch hooks
 * ----------------------------------------------------------------------- */
export function useNotifications(filters: NotificationFilter) {
  return useQuery({
    queryKey: ["notifications", filters],
    queryFn: () => getNotifications(filters),
  });
}

/** Unread‑count hook – auto‑refetches every 30 s. */
export function useUnreadNotificationCount(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: getUnreadCount,
    refetchInterval: 30_000, // 30 seconds
    enabled: options?.enabled ?? true,
  });
}

/* -------------------------------------------------------------------------
 * Shared invalidation helper – used by mutation hooks.
 * ----------------------------------------------------------------------- */
function useInvalidateNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ["notifications"] });
}

/* -------------------------------------------------------------------------
 * Mutations – both old‑style and new‑style wrappers.
 * ----------------------------------------------------------------------- */
export function useMarkNotificationRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess: invalidate,
  });
}

export function useMarkAllNotificationsRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: invalidate,
  });
}

/* New‑style mutation hooks (feature branch) */
export function useMarkNotificationAsRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: markAsRead,
    onSuccess: invalidate,
  });
}

export function useMarkAllNotificationsAsRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: markAllAsRead,
    onSuccess: invalidate,
  });
}