import { http, HttpResponse } from "msw";
import { NotificationType } from "@/types/enums";
import type { NotificationSummary } from "@/modules/notifications/types";
import { mockNotifications } from "../data/notifications.data";

/* -------------------------------------------------------------------------
 * Feature‑specific endpoints (new UI)
 * ----------------------------------------------------------------------- */
// GET /api/v1/notifications – static list used by the new profile UI
http.get("/api/v1/notifications", () => {
  return HttpResponse.json({
    data: [
      {
        notificationId: 1,
        userId: 1,
        type: NotificationType.COMPLAINT_SUBMITTED,
        title: "Complaint Submitted",
        message: "Your complaint regarding potholes has been submitted.",
        isRead: false,
        relatedEntityId: 101,
        createdAt: new Date().toISOString(),
      },
      {
        notificationId: 2,
        userId: 1,
        type: NotificationType.COMPLAINT_ASSIGNED,
        title: "Complaint Assigned",
        message: "Your complaint has been assigned to an officer.",
        isRead: true,
        relatedEntityId: 101,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    meta: {
      page: 1,
      pageSize: 20,
      totalItems: 2,
      totalPages: 1,
    },
  });
});

// GET /api/v1/notifications/unread-count – simple unread counter
http.get("/api/v1/notifications/unread-count", () => {
  // Derive count from the shared mock data for realism
  const unreadCount = mockNotifications.filter((n) => !n.isRead).length;
  return HttpResponse.json({ data: { count: unreadCount } });
});

// PATCH /api/v1/notifications/:id/read – mark a single notification as read
http.patch("/api/v1/notifications/:id/read", () => {
  return HttpResponse.json({ data: null });
});

// POST /api/v1/notifications/mark-all-read – mark every notification as read
http.post("/api/v1/notifications/mark-all-read", () => {
  return HttpResponse.json({ data: null });
});

/* -------------------------------------------------------------------------
 * Existing dev handlers (generic API used throughout the app)
 * ----------------------------------------------------------------------- */
export const notificationsHandlers = [
  // 1️⃣ Summary endpoint – counts and breakdown by type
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

  // 2️⃣ Paginated list with optional filters
  http.get("*/notifications", ({ request }) => {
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

  // 3️⃣ Mark all as read (PATCH)
  http.patch("*/notifications/read-all", () => {
    mockNotifications.forEach((n) => (n.isRead = true));
    return new HttpResponse(null, { status: 204 });
  }),

  // 4️⃣ Mark a single notification as read (PATCH)
  http.patch("*/notifications/:id/read", ({ params }) => {
    const notification = mockNotifications.find(
      (n) => n.notificationId === Number(params.id)
    );
    if (notification) notification.isRead = true;
    return new HttpResponse(null, { status: 204 });
  }),
];