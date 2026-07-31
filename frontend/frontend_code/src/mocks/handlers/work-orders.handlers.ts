import { http, HttpResponse } from "msw";
import { mockWorkOrderSummary, workOrdersData } from "../data/work-orders.data";
import { WorkStatus } from "@/types/enums";
import type { WorkOrder } from "@/modules/work-orders/types";
import type { CreateWorkOrderPayload, VerifyWorkOrderPayload } from "@/modules/work-orders/schemas";

export const workOrdersHandlers = [
  /* -----------------------------------------------------------------------
     Work‑Order list – supports search, filter, sort, pagination
  ----------------------------------------------------------------------- */
  http.get("/api/v1/work-orders", ({ request }) => {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.toLowerCase();
    const status = url.searchParams.get("status");
    const priority = url.searchParams.get("priority");
    const departmentId = url.searchParams.get("departmentId");
    const sortBy = url.searchParams.get("sortBy") || "deadline";
    const sortOrder = url.searchParams.get("sortOrder") || "asc";
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const pageSize = parseInt(url.searchParams.get("pageSize") || "10", 10);

    let filtered = [...workOrdersData];

    if (search) {
      filtered = filtered.filter(
        (wo) =>
          wo.id.toLowerCase().includes(search) ||
          wo.complaintTitle.toLowerCase().includes(search)
      );
    }
    if (status) filtered = filtered.filter((wo) => wo.status === status);
    if (priority) filtered = filtered.filter((wo) => wo.priority === priority);
    if (departmentId) filtered = filtered.filter((wo) => wo.departmentId === departmentId);

    // Sort
    filtered.sort((a, b) => {
      const valA = new Date(a[sortBy as keyof typeof a] as string).getTime();
      const valB = new Date(b[sortBy as keyof typeof b] as string).getTime();
      return sortOrder === "asc" ? valA - valB : valB - valA;
    });

    // Pagination
    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const paginated = filtered.slice(start, end);

    return HttpResponse.json({
      data: paginated,
      meta: { page, pageSize, totalItems, totalPages },
    });
  }),

  /* -----------------------------------------------------------------------
     Get a single work order by ID
  ----------------------------------------------------------------------- */
  http.get("/api/v1/work-orders/:id", ({ params }) => {
    const { id } = params;
    const workOrder = workOrdersData.find((wo) => wo.id === id);
    if (!workOrder) return new HttpResponse(null, { status: 404 });
    return HttpResponse.json({ data: workOrder });
  }),

  /* -----------------------------------------------------------------------
     Create a new work order (basic validation)
  ----------------------------------------------------------------------- */
  http.post("/api/v1/work-orders", async ({ request }) => {
    const body = (await request.json()) as CreateWorkOrderPayload;

    if (!body.complaintId || !body.departmentId || !body.executionProviderId) {
      return HttpResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "Missing required fields",
          },
        },
        { status: 400 }
      );
    }

    const newWorkOrder: WorkOrder = {
      id: `WO-100${workOrdersData.length + 1}`,
      orderNumber: `WO-100${workOrdersData.length + 1}`,
      complaintId: body.complaintId,
      complaintTitle: "Title Mocked from Complaint ID",
      category: "General",
      description: body.instructions,
      departmentId: body.departmentId,
      departmentName: "Mock Department",
      executionProviderId: body.executionProviderId,
      workerName: "Mock Worker",
      priority: body.priority,
      status: WorkStatus.PENDING,
      deadline: body.deadline,
      scheduledDate: body.scheduledDate,
      updatedAt: new Date().toISOString(),
      timeline: [
        {
          status: WorkStatus.PENDING,
          updatedAt: new Date().toISOString(),
          updatedBy: "System",
          comment: "Work order created.",
        },
      ],
    };

    workOrdersData.push(newWorkOrder);
    return HttpResponse.json({ data: newWorkOrder }, { status: 201 });
  }),

  /* -----------------------------------------------------------------------
     Upload completion proof – marks order as COMPLETED
  ----------------------------------------------------------------------- */
  http.post("/api/v1/work-orders/:id/completion-proof", async ({ params }) => {
    const { id } = params;
    const workOrder = workOrdersData.find((wo) => wo.id === id);
    if (!workOrder) return new HttpResponse(null, { status: 404 });

    if (!workOrder.evidence) workOrder.evidence = { beforeImages: [], afterImages: [] };
    workOrder.evidence.afterImages.push(
      "https://placehold.co/600x400?text=Completion+Proof"
    );

    workOrder.status = WorkStatus.COMPLETED;
    if (!workOrder.timeline) workOrder.timeline = [];
    workOrder.timeline.push({
      status: WorkStatus.COMPLETED,
      updatedAt: new Date().toISOString(),
      updatedBy: workOrder.workerName || "Worker",
      comment: "Completion proof uploaded. Work order marked as completed.",
    });
    workOrder.updatedAt = new Date().toISOString();

    return HttpResponse.json({ data: workOrder }, { status: 200 });
  }),

  /* -----------------------------------------------------------------------
     Verify / approve / reject a work order
  ----------------------------------------------------------------------- */
  http.patch("/api/v1/work-orders/:id/verify", async ({ params, request }) => {
    const { id } = params;
    const body = (await request.json()) as VerifyWorkOrderPayload;

    const workOrder = workOrdersData.find((wo) => wo.id === id);
    if (!workOrder) return new HttpResponse(null, { status: 404 });
    if (!body.action) {
      return HttpResponse.json(
        {
          error: { code: "VALIDATION_ERROR", message: "Missing action" },
        },
        { status: 400 }
      );
    }

    let newStatus: WorkStatus;
    let comment = body.remarks || "";

    switch (body.action) {
      case "APPROVE":
        newStatus = WorkStatus.COMPLETED;
        comment = comment || "Work order verified and approved by officer.";
        break;
      case "RETURN_FOR_CORRECTION":
        newStatus = WorkStatus.IN_PROGRESS;
        comment = `Returned for correction: ${comment}`;
        break;
      case "REJECT":
        newStatus = WorkStatus.CANCELLED;
        comment = `Rejected: ${comment}`;
        break;
      default:
        return HttpResponse.json(
          {
            error: { code: "INVALID_ACTION", message: "Invalid action type" },
          },
          { status: 400 }
        );
    }

    workOrder.status = newStatus;
    if (!workOrder.timeline) workOrder.timeline = [];
    workOrder.timeline.push({
      status: newStatus,
      updatedAt: new Date().toISOString(),
      updatedBy: workOrder.officerName || "Officer",
      comment,
    });
    workOrder.updatedAt = new Date().toISOString();

    return HttpResponse.json({ data: workOrder }, { status: 200 });
  }),

  /* -----------------------------------------------------------------------
     Timeline endpoint – returns the status‑history array
  ----------------------------------------------------------------------- */
  http.get("/api/v1/work-orders/:id/timeline", ({ params }) => {
    const { id } = params;
    const workOrder = workOrdersData.find((wo) => wo.id === id);
    if (!workOrder) return new HttpResponse(null, { status: 404 });
    const timeline = workOrder.timeline || [];
    return HttpResponse.json({ data: timeline }, { status: 200 });
  }),

  /* -----------------------------------------------------------------------
     Dashboard summary – keep the simple mock that Dev already provided
  ----------------------------------------------------------------------- */
  http.get("*/work-orders/dashboard-summary", () =>
    HttpResponse.json(mockWorkOrderSummary)
  ),
];