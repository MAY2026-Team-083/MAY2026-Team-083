import { http, HttpResponse } from "msw";
import { workOrdersData } from "../data/work-orders.data";

export const workOrdersHandlers = [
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
    if (status) {
      filtered = filtered.filter((wo) => wo.status === status);
    }
    if (priority) {
      filtered = filtered.filter((wo) => wo.priority === priority);
    }
    if (departmentId) {
      filtered = filtered.filter((wo) => wo.departmentId === departmentId);
    }

    filtered.sort((a, b) => {
      const valA = new Date(a[sortBy as keyof typeof a] as string).getTime();
      const valB = new Date(b[sortBy as keyof typeof b] as string).getTime();
      
      if (sortOrder === "asc") return valA - valB;
      return valB - valA;
    });

    const totalItems = filtered.length;
    const totalPages = Math.ceil(totalItems / pageSize);
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const paginated = filtered.slice(start, end);

    return HttpResponse.json({
      data: paginated,
      meta: {
        page,
        pageSize,
        totalItems,
        totalPages,
      }
    });
  }),
  
  http.get("/api/v1/work-orders/:id", ({ params }) => {
    const { id } = params;
    const workOrder = workOrdersData.find((wo) => wo.id === id);
    
    if (!workOrder) {
      return new HttpResponse(null, { status: 404 });
    }
    
    return HttpResponse.json({ data: workOrder });
  }),

  http.post("/api/v1/work-orders", async ({ request }) => {
    const body = await request.json() as import("../../../modules/work-orders/schemas").CreateWorkOrderPayload;
    
    // Simulate server side validation
    if (!body.complaintId || !body.departmentId || !body.executionProviderId) {
      return HttpResponse.json({ error: { code: "VALIDATION_ERROR", message: "Missing required fields" } }, { status: 400 });
    }

    const newWorkOrder: import("../../../modules/work-orders/types").WorkOrder = {
      id: `WO-100${workOrdersData.length + 1}`,
      complaintId: body.complaintId,
      complaintTitle: "Title Mocked from Complaint ID",
      category: "General",
      description: body.instructions,
      departmentId: body.departmentId,
      departmentName: "Mock Department",
      executionProviderId: body.executionProviderId,
      workerName: "Mock Worker",
      priority: body.priority,
      status: "PENDING" as import("../../../types/enums").WorkStatus,
      deadline: body.deadline,
      scheduledDate: body.scheduledDate,
      lastUpdated: new Date().toISOString(),
      statusHistory: [
        {
          status: "PENDING" as import("../../../types/enums").WorkStatus,
          updatedAt: new Date().toISOString(),
          updatedBy: "System",
          comment: "Work order created.",
        }
      ]
    };

    workOrdersData.push(newWorkOrder);

    return HttpResponse.json({ data: newWorkOrder }, { status: 201 });
  }),

  http.post("/api/v1/work-orders/:id/completion-proof", async ({ params }) => {
    const { id } = params;
    const workOrder = workOrdersData.find((wo) => wo.id === id);
    
    if (!workOrder) {
      return new HttpResponse(null, { status: 404 });
    }

    // Since we can't really read FormData files fully in MSW without complex polyfills easily, 
    // we'll just mock the result of a successful upload.
    
    // In a real app we'd upload to S3, get URLs, and add to evidence
    if (!workOrder.evidence) {
      workOrder.evidence = { beforeImages: [], afterImages: [] };
    }
    
    workOrder.evidence.afterImages.push("https://placehold.co/600x400?text=Completion+Proof");
    
    // Update status to COMPLETED
    workOrder.status = "COMPLETED" as import("../../../types/enums").WorkStatus;
    
    // Add to history
    if (!workOrder.statusHistory) {
      workOrder.statusHistory = [];
    }
    
    workOrder.statusHistory.push({
      status: "COMPLETED" as import("../../../types/enums").WorkStatus,
      updatedAt: new Date().toISOString(),
      updatedBy: workOrder.workerName || "Worker",
      comment: "Completion proof uploaded. Work order marked as completed.",
    });
    
    workOrder.lastUpdated = new Date().toISOString();

    return HttpResponse.json({ data: workOrder }, { status: 200 });
  }),

  http.patch("/api/v1/work-orders/:id/verify", async ({ params, request }) => {
    const { id } = params;
    const body = await request.json() as import("../../../modules/work-orders/schemas").VerifyWorkOrderPayload;
    
    const workOrder = workOrdersData.find((wo) => wo.id === id);
    if (!workOrder) {
      return new HttpResponse(null, { status: 404 });
    }

    if (!body.action) {
      return HttpResponse.json({ error: { code: "VALIDATION_ERROR", message: "Missing action" } }, { status: 400 });
    }

    let newStatus: import("../../../types/enums").WorkStatus;
    let comment = body.remarks || "";

    switch (body.action) {
      case "APPROVE":
        newStatus = "CLOSED" as import("../../../types/enums").WorkStatus;
        comment = comment || "Work order verified and approved by officer.";
        break;
      case "RETURN_FOR_CORRECTION":
        newStatus = "IN_PROGRESS" as import("../../../types/enums").WorkStatus;
        comment = `Returned for correction: ${comment}`;
        break;
      case "REJECT":
        newStatus = "CANCELLED" as import("../../../types/enums").WorkStatus;
        comment = `Rejected: ${comment}`;
        break;
      default:
        return HttpResponse.json({ error: { code: "INVALID_ACTION", message: "Invalid action type" } }, { status: 400 });
    }

    workOrder.status = newStatus;
    
    if (!workOrder.statusHistory) {
      workOrder.statusHistory = [];
    }
    
    workOrder.statusHistory.push({
      status: newStatus,
      updatedAt: new Date().toISOString(),
      updatedBy: workOrder.officerName || "Officer",
      comment: comment,
    });
    
    workOrder.lastUpdated = new Date().toISOString();

    return HttpResponse.json({ data: workOrder }, { status: 200 });
  }),

  http.get("/api/v1/work-orders/:id/timeline", ({ params }) => {
    const { id } = params;
    const workOrder = workOrdersData.find((wo) => wo.id === id);

    if (!workOrder) {
      return new HttpResponse(null, { status: 404 });
    }

    const timeline = workOrder.statusHistory || [];
    return HttpResponse.json({ data: timeline }, { status: 200 });
  }),
];
