import { http, HttpResponse } from "msw";
import { NotificationType } from "@/types/enums";
import type { NotificationSummary } from "@/modules/notifications/types";
import { mockNotifications } from "../data/notifications.data";

export const notificationsHandlers = [
  // ── Unread count ─────────────────────────────────────────────────────────────
  http.get("*/api/v1/notifications/unread-count", () => {
    const unreadCount = mockNotifications.filter((n) => !n.isRead).length;
    return HttpResponse.json({ data: { count: unreadCount } });
  }),

  // ── Summary endpoint ─────────────────────────────────────────────────────────
  http.get("*/api/v1/notifications/summary", () => {
    const byType = mockNotifications.reduce((acc, n) => {
      acc[n.eventType] = (acc[n.eventType] ?? 0) + 1;
      return acc;
    }, {} as Partial<Record<NotificationType, number>>);

    const summary: NotificationSummary = {
      unreadCount: mockNotifications.filter((n) => !n.isRead).length,
      byType,
    };
    return HttpResponse.json(summary);
  }),

  // ── Paginated list with optional filters ─────────────────────────────────────
  http.get("*/api/v1/notifications", ({ request }) => {
    const url = new URL(request.url);
    const isRead = url.searchParams.get("isRead");
    const eventType = url.searchParams.get("eventType");
    const page = Number(url.searchParams.get("page") ?? 1);
    const pageSize = Number(url.searchParams.get("pageSize") ?? 20);

    let filtered = mockNotifications;
    if (isRead !== null) filtered = filtered.filter((n) => String(n.isRead) === isRead);
    if (eventType) filtered = filtered.filter((n) => n.eventType === eventType);
    filtered = [...filtered].sort((a, b) => b.sentAt.localeCompare(a.sentAt));

    const totalItems = filtered.length;
    const start = (page - 1) * pageSize;
    const data = filtered.slice(start, start + pageSize);

    return HttpResponse.json({
      data,
      meta: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
      },
    });
  }),

  // ── Mark all as read ────────────────────────────────────────────────────────
  http.patch("*/api/v1/notifications/read-all", () => {
    mockNotifications.forEach((n) => (n.isRead = true));
    return HttpResponse.json({ data: null });
  }),
  http.post("*/api/v1/notifications/mark-all-read", () => {
    mockNotifications.forEach((n) => (n.isRead = true));
    return HttpResponse.json({ data: null });
  }),

  // ── Mark a single notification as read ──────────────────────────────────────
  http.patch("*/api/v1/notifications/:id/read", ({ params }) => {
    const notification = mockNotifications.find(
      (n) => n.notificationId === Number(params.id)
    );
    if (notification) notification.isRead = true;
    return HttpResponse.json({ data: null });
  }),

  // ── Delete a single notification ───────────────────────────────────────────
  http.delete("*/api/v1/notifications/:id", ({ params }) => {
    const id = Number(params.id);
    const idx = mockNotifications.findIndex((n) => n.notificationId === id);
    if (idx !== -1) mockNotifications.splice(idx, 1);
    return HttpResponse.json({ data: null });
  }),
];