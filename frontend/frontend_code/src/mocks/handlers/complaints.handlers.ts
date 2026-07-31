import { http, HttpResponse } from "msw";
import { mockComplaints, mockComplaintSummary, mockOfficerSummary } from "../data/complaints.data";

export const complaintsHandlers = [
  http.get("*/complaints/dashboard-summary", () => HttpResponse.json(mockComplaintSummary)),
  http.get("*/complaints/officer-dashboard-summary", () => HttpResponse.json(mockOfficerSummary)),

  http.get("*/api/v1/complaints/dashboard-summary", () => HttpResponse.json(mockComplaintSummary)),
  http.get("*/api/v1/complaints/officer-dashboard-summary", () => HttpResponse.json(mockOfficerSummary)),

  // Full filterable list handler for both GET /complaints and GET /api/v1/complaints
  http.get("*/complaints", ({ request }) => {
    const url      = new URL(request.url);
    const status   = url.searchParams.get("status");
    const priority = url.searchParams.get("priority");
    const search   = url.searchParams.get("search")?.toLowerCase().trim();
    const ward     = url.searchParams.get("ward");
    const limit    = Number(url.searchParams.get("limit")) || undefined;
    const page     = Number(url.searchParams.get("page")) || 1;
    const pageSize = Number(url.searchParams.get("pageSize")) || limit || 10;

    let filtered = [...mockComplaints];

    if (status && status !== "ALL") {
      filtered = filtered.filter((c) => c.status === status);
    }
    if (priority && priority !== "ALL") {
      const wanted = priority.split(",");
      filtered = filtered.filter((c) => wanted.includes(c.priority));
    }
    if (ward && ward !== "ALL") {
      filtered = filtered.filter((c) => c.ward?.toLowerCase().includes(ward.toLowerCase()));
    }
    if (search) {
      filtered = filtered.filter(
        (c) =>
          c.docketNumber?.toLowerCase().includes(search) ||
          c.category?.toLowerCase().includes(search) ||
          c.location?.toLowerCase().includes(search)
      );
    }

    filtered.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const start = (page - 1) * pageSize;
    const paginated = filtered.slice(start, start + pageSize);

    return HttpResponse.json({
      data: paginated,
      meta: {
        page,
        pageSize,
        totalItems,
        totalPages,
      },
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
