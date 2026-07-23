import { http, HttpResponse } from "msw";
import { NotificationType } from "@/types/enums";

export const notificationsHandlers = [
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
        }
      ],
      meta: {
        page: 1,
        pageSize: 20,
        totalItems: 2,
        totalPages: 1
      }
    });
  }),

  http.get("/api/v1/notifications/unread-count", () => {
    return HttpResponse.json({
      data: { count: 1 }
    });
  }),

  http.patch("/api/v1/notifications/:id/read", () => {
    return HttpResponse.json({ data: null });
  }),

  http.post("/api/v1/notifications/mark-all-read", () => {
    return HttpResponse.json({ data: null });
  }),
];
