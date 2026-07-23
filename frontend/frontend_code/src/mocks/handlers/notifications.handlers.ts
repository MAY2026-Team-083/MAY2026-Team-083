import { http, HttpResponse } from "msw";
import { NotificationType } from "@/types/enums";
import type { NotificationSummary } from "@/modules/notifications/types";
import { mockNotifications } from "../data/notifications.data";

export const notificationsHandlers = [
  http.get("*/notifications/summary", () => {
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

  http.get("*/notifications", ({ request }) => {
    const url = new URL(request.url);
    const isRead    = url.searchParams.get("isRead");
    const eventType = url.searchParams.get("eventType");
    const page      = Number(url.searchParams.get("page") ?? 1);
    const pageSize  = Number(url.searchParams.get("pageSize") ?? 20);

    let filtered = mockNotifications;
    if (isRead !== null) filtered = filtered.filter((n) => String(n.isRead) === isRead);
    if (eventType)        filtered = filtered.filter((n) => n.eventType === eventType);
    filtered = [...filtered].sort((a, b) => b.sentAt.localeCompare(a.sentAt));

    const totalItems = filtered.length;
    const start = (page - 1) * pageSize;
    const data  = filtered.slice(start, start + pageSize);

    return HttpResponse.json({ data, meta: { page, pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / pageSize)) } });
  }),

  http.patch("*/notifications/read-all", () => {
    mockNotifications.forEach((n) => { n.isRead = true; });
    return new HttpResponse(null, { status: 204 });
  }),

  http.patch("*/notifications/:id/read", ({ params }) => {
    const notification = mockNotifications.find((n) => n.notificationId === Number(params.id));
    if (notification) notification.isRead = true;
    return new HttpResponse(null, { status: 204 });
  }),
];
