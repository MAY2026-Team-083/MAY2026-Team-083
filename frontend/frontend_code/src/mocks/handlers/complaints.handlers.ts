import { http, HttpResponse } from "msw";
import { mockComplaints, mockComplaintSummary, mockOfficerSummary } from "../data/complaints.data";

export const complaintsHandlers = [
  http.get("*/complaints/dashboard-summary", () => HttpResponse.json(mockComplaintSummary)),
  http.get("*/complaints/officer-dashboard-summary", () => HttpResponse.json(mockOfficerSummary)),

  http.get("*/complaints", ({ request }) => {
    const url      = new URL(request.url);
    const priority = url.searchParams.get("priority");
    const limit    = Number(url.searchParams.get("limit")) || undefined;

    let data = [...mockComplaints];
    if (priority) {
      const wanted = priority.split(",");
      data = data.filter((c) => wanted.includes(c.priority));
    }
    data.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    if (limit) data = data.slice(0, limit);

    return HttpResponse.json({
      data,
      meta: { page: 1, pageSize: limit ?? data.length, totalItems: mockComplaints.length, totalPages: 1 },
    });
  }),
];
