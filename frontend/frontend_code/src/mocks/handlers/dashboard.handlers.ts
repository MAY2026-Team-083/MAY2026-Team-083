import { http, HttpResponse } from "msw";

export const dashboardHandlers = [
  http.get("*/api/v1/dashboard/stats", () => {
    // In a real scenario, this would rely on the JWT role in headers.
    // For mock purposes, we can simulate role-based responses using query params or a static response.
    // Assuming the frontend will handle which dashboard to show based on its own user context.
    return HttpResponse.json({
      data: {
        totalComplaints: 120,
        resolvedComplaints: 85,
        pendingComplaints: 35,
        pendingVerification: 12,
        activeWorkOrders: 5,
        completedTasks: 42,
        overallSatisfaction: 4.2
      }
    });
  }),
  
  http.get("*/api/v1/dashboard/activity", () => {
    return HttpResponse.json({
      data: [
        { id: "1", title: "Pothole repaired in Ward A", date: "2026-07-22T10:00:00Z", status: "RESOLVED", type: "COMPLAINT" },
        { id: "2", title: "Garbage collection delayed", date: "2026-07-22T14:30:00Z", status: "PENDING", type: "COMPLAINT" },
        { id: "3", title: "New street light installation", date: "2026-07-21T09:15:00Z", status: "IN_PROGRESS", type: "WORK_ORDER" },
        { id: "4", title: "Water leakage verification", date: "2026-07-20T16:45:00Z", status: "VERIFIED", type: "COMPLAINT" },
      ]
    });
  })
];
