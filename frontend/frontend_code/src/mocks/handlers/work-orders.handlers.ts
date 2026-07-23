import { http, HttpResponse } from "msw";
import { mockWorkOrders, mockWorkOrderSummary } from "../data/work-orders.data";

export const workOrdersHandlers = [
  http.get("*/work-orders/dashboard-summary", () => HttpResponse.json(mockWorkOrderSummary)),

  http.get("*/work-orders", ({ request }) => {
    const url   = new URL(request.url);
    const limit = Number(url.searchParams.get("limit")) || undefined;

    let data = [...mockWorkOrders].sort((a, b) => (a.deadline < b.deadline ? -1 : 1));
    if (limit) data = data.slice(0, limit);

    return HttpResponse.json({
      data,
      meta: { page: 1, pageSize: limit ?? data.length, totalItems: mockWorkOrders.length, totalPages: 1 },
    });
  }),
];
