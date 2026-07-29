import { http, HttpResponse } from "msw";
import { TenderStatus } from "@/types/enums";
import type { Tender } from "@/modules/tenders/types";

const mockTenders: Tender[] = [
  {
    tenderId: 501,
    createdBy: 1,
    createdByName: "Harish Bhatia",
    title: "Zone West Smart Grid LED Retrofit Tender",
    status: TenderStatus.PUBLISHED,
    publishDate: "2026-07-01T09:00:00Z",
    closingDate: "2026-08-15T17:00:00Z",
    budgetAmount: 4500000,
    departmentName: "Public Works & Roads",
    createdAt: "2026-06-28T14:00:00Z",
  },
  {
    tenderId: 502,
    createdBy: 2,
    createdByName: "Ramesh Kumar",
    title: "Central Ward Automated Pipeline Desalination Tender",
    status: TenderStatus.EVALUATING,
    publishDate: "2026-06-15T09:00:00Z",
    closingDate: "2026-07-25T17:00:00Z",
    budgetAmount: 7200000,
    departmentName: "Water Supply & Sewerage",
    createdAt: "2026-06-10T10:00:00Z",
  },
  {
    tenderId: 503,
    createdBy: 1,
    createdByName: "Meera Iyer",
    title: "Municipal Waste Collection Fleet Maintenance Tender",
    status: TenderStatus.AWARDED,
    publishDate: "2026-05-10T09:00:00Z",
    closingDate: "2026-06-20T17:00:00Z",
    budgetAmount: 3100000,
    departmentName: "Solid Waste Management",
    createdAt: "2026-05-01T11:00:00Z",
  },
];

export const tendersHandlers = [
  http.get("/api/v1/tenders", () => {
    return HttpResponse.json(mockTenders);
  }),

  http.get("/api/v1/tenders/:id", ({ params }) => {
    const id = Number(params.id);
    const item = mockTenders.find((t) => t.tenderId === id) || mockTenders[0];
    return HttpResponse.json(item);
  }),

  http.post("/api/v1/tenders", async ({ request }) => {
    const body = (await request.json()) as Partial<Tender>;
    const newTender: Tender = {
      tenderId: mockTenders.length + 501,
      createdBy: body.createdBy || 1,
      createdByName: "Analyst Admin",
      title: body.title || "New Municipal Infrastructure Tender",
      status: TenderStatus.DRAFT,
      publishDate: body.publishDate || new Date().toISOString(),
      closingDate: body.closingDate || new Date(Date.now() + 86400000 * 30).toISOString(),
      budgetAmount: body.budgetAmount || 2500000,
      departmentName: "Public Works & Roads",
      createdAt: new Date().toISOString(),
    };
    mockTenders.push(newTender);
    return HttpResponse.json(newTender, { status: 201 });
  }),
];
