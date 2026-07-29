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

  http.get("*/complaints/:id/history", ({ params }) => {
    const complaintId = Number(params.id);
    return HttpResponse.json([
      {
        historyId: 1,
        complaintId,
        oldStatus: null,
        newStatus: "SUBMITTED",
        changedBy: 1,
        remarks: "Complaint submitted via portal.",
        updatedAt: "2026-07-20T10:00:00Z",
      },
      {
        historyId: 2,
        complaintId,
        oldStatus: "SUBMITTED",
        newStatus: "ACKNOWLEDGED",
        changedBy: 2,
        remarks: "Automated verification complete.",
        updatedAt: "2026-07-20T11:30:00Z",
      },
      {
        historyId: 3,
        complaintId,
        oldStatus: "ACKNOWLEDGED",
        newStatus: "IN_PROGRESS",
        changedBy: 3,
        remarks: "Assigned field team dispatched.",
        updatedAt: "2026-07-21T09:15:00Z",
      },
    ]);
  }),

  http.get("*/complaints/:id", ({ params }) => {
    const complaintId = Number(params.id);
    const complaint = mockComplaints.find((c) => c.complaintId === complaintId) || {
      complaintId,
      docketNumber: `CS-2026-${String(complaintId).padStart(6, "0")}`,
      category: "Roads & Potholes",
      description: "Large pothole causing traffic slowdown and safety hazard near main junction.",
      location: "MG Road, Sector 4, Ward 4",
      ward: "Ward 4",
      status: "IN_PROGRESS",
      priority: "HIGH",
      updatedAt: "2026-07-21T10:15:00Z",
    };
    return HttpResponse.json(complaint);
  }),
];
