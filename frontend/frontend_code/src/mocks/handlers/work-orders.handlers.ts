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
];
