import { http, HttpResponse } from "msw";
import { TenderStatus } from "@/types/enums";
import type { Tender } from "@/modules/tenders/types";

export interface TenderBid {
  bidId: number;
  tenderId: number;
  vendorId: number;
  vendorName: string;
  companyRegNo: string;
  gstNumber: string;
  bidAmount: number;
  timelineDays: number;
  technicalScore: number;
  financialScore: number;
  status: "SUBMITTED" | "UNDER_REVIEW" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
  submittedAt: string;
  proposalSummary: string;
}

const mockTenders: Tender[] = [
  {
    tenderId: 501,
    createdBy: 1,
    createdByName: "Harish Bhatia",
    title: "Zone West Smart Grid LED Retrofit & Solar Streetlight Tender",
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
    title: "Central Ward Automated Water Pipeline & Desalination Tender",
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
    title: "Municipal Waste Collection Fleet Maintenance & Electric EV Conversion",
    status: TenderStatus.AWARDED,
    publishDate: "2026-05-10T09:00:00Z",
    closingDate: "2026-06-20T17:00:00Z",
    budgetAmount: 3100000,
    departmentName: "Solid Waste Management",
    createdAt: "2026-05-01T11:00:00Z",
  },
  {
    tenderId: 504,
    createdBy: 3,
    createdByName: "Srinivas Rao",
    title: "MG Road Arterial Flyover Concrete Resurfacing & Structural Audit",
    status: TenderStatus.PUBLISHED,
    publishDate: "2026-07-10T10:00:00Z",
    closingDate: "2026-08-28T17:00:00Z",
    budgetAmount: 12500000,
    departmentName: "Public Works & Roads",
    createdAt: "2026-07-05T09:30:00Z",
  },
  {
    tenderId: 505,
    createdBy: 4,
    createdByName: "Ananya Deshmukh",
    title: "Koramangala Storm Water Drain Rehabilitation Phase 3",
    status: TenderStatus.EVALUATING,
    publishDate: "2026-06-01T09:00:00Z",
    closingDate: "2026-07-15T17:00:00Z",
    budgetAmount: 8900000,
    departmentName: "Storm Water Drains",
    createdAt: "2026-05-25T11:00:00Z",
  },
  {
    tenderId: 506,
    createdBy: 2,
    createdByName: "Ramesh Kumar",
    title: "Smart Traffic Monitoring & AI Signal System Installation",
    status: TenderStatus.DRAFT,
    publishDate: "2026-08-01T09:00:00Z",
    closingDate: "2026-09-15T17:00:00Z",
    budgetAmount: 6400000,
    departmentName: "Traffic & Transport",
    createdAt: "2026-07-18T16:00:00Z",
  },
  {
    tenderId: 507,
    createdBy: 5,
    createdByName: "Kavitha Nair",
    title: "Cubbon Park Botanical Landscaping & Automated Irrigation Network",
    status: TenderStatus.AWARDED,
    publishDate: "2026-04-12T09:00:00Z",
    closingDate: "2026-05-25T17:00:00Z",
    budgetAmount: 2800000,
    departmentName: "Horticulture & Parks",
    createdAt: "2026-04-01T10:00:00Z",
  },
];

const mockBids: Record<number, TenderBid[]> = {
  501: [
    {
      bidId: 1001,
      tenderId: 501,
      vendorId: 101,
      vendorName: "Apex InfraTech Solutions",
      companyRegNo: "KA-BLR-2021-9941",
      gstNumber: "29AAAAA0000A1Z5",
      bidAmount: 4200000,
      timelineDays: 45,
      technicalScore: 92,
      financialScore: 88,
      status: "SUBMITTED",
      submittedAt: "2026-07-15T11:30:00Z",
      proposalSummary: "Full LED upgrade with IoT smart controllers and 3-year maintenance SLA.",
    },
    {
      bidId: 1002,
      tenderId: 501,
      vendorId: 102,
      vendorName: "GreenGrid Power Corp",
      companyRegNo: "KA-BLR-2019-3312",
      gstNumber: "29BBBBB1111B2Z6",
      bidAmount: 4400000,
      timelineDays: 40,
      technicalScore: 95,
      financialScore: 82,
      status: "SUBMITTED",
      submittedAt: "2026-07-18T14:20:00Z",
      proposalSummary: "High-efficiency solar hybrid streetlights with remote power telemetry.",
    },
  ],
  502: [
    {
      bidId: 1003,
      tenderId: 502,
      vendorId: 103,
      vendorName: "HydroFlow Municipal Systems",
      companyRegNo: "KA-BLR-2018-7721",
      gstNumber: "29CCCCC2222C3Z7",
      bidAmount: 6950000,
      timelineDays: 60,
      technicalScore: 94,
      financialScore: 90,
      status: "UNDER_REVIEW",
      submittedAt: "2026-07-10T09:15:00Z",
      proposalSummary: "Ductile iron pipeline replacement with inline leak sensors.",
    },
  ],
  503: [
    {
      bidId: 1004,
      tenderId: 503,
      vendorId: 104,
      vendorName: "CleanCity Logistics Ltd",
      companyRegNo: "KA-BLR-2020-5514",
      gstNumber: "29DDDDD3333D4Z8",
      bidAmount: 2980000,
      timelineDays: 30,
      technicalScore: 96,
      financialScore: 95,
      status: "ACCEPTED",
      submittedAt: "2026-05-28T16:00:00Z",
      proposalSummary: "Electric tipper conversion and GPS route telemetry integration.",
    },
  ],
};

export const tendersHandlers = [
  // ── Get Tenders ─────────────────────────────────────────────────────────────
  http.get("*/api/v1/tenders", ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    let list = mockTenders;
    if (status) {
      list = list.filter((t) => t.status === status);
    }
    return HttpResponse.json(list);
  }),

  // ── Get Tender by ID ────────────────────────────────────────────────────────
  http.get("*/api/v1/tenders/:id", ({ params }) => {
    const id = Number(params.id);
    const item = mockTenders.find((t) => t.tenderId === id) || mockTenders[0];
    return HttpResponse.json(item);
  }),

  // ── Create Tender ───────────────────────────────────────────────────────────
  http.post("*/api/v1/tenders", async ({ request }) => {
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
      departmentName: body.departmentName || "Public Works & Roads",
      createdAt: new Date().toISOString(),
    };
    mockTenders.push(newTender);
    return HttpResponse.json(newTender, { status: 201 });
  }),

  // ── Get Bids for Tender ─────────────────────────────────────────────────────
  http.get("*/api/v1/tenders/:id/bids", ({ params }) => {
    const tenderId = Number(params.id);
    const bids = mockBids[tenderId] || [];
    return HttpResponse.json(bids);
  }),

  // ── Submit Bid for Tender ───────────────────────────────────────────────────
  http.post("*/api/v1/tenders/:id/bids", async ({ params, request }) => {
    const tenderId = Number(params.id);
    const body = (await request.json()) as Partial<TenderBid>;

    const newBid: TenderBid = {
      bidId: Math.floor(Math.random() * 9000) + 1000,
      tenderId,
      vendorId: body.vendorId || 101,
      vendorName: body.vendorName || "Registered Vendor Partner",
      companyRegNo: body.companyRegNo || "REG-2026-X10",
      gstNumber: body.gstNumber || "29GST123456789",
      bidAmount: body.bidAmount || 1000000,
      timelineDays: body.timelineDays || 30,
      technicalScore: 88,
      financialScore: 90,
      status: "SUBMITTED",
      submittedAt: new Date().toISOString(),
      proposalSummary: body.proposalSummary || "Standard municipal project bid proposal.",
    };

    if (!mockBids[tenderId]) mockBids[tenderId] = [];
    mockBids[tenderId].push(newBid);

    return HttpResponse.json(newBid, { status: 201 });
  }),

  // ── Withdraw / Delete Bid ───────────────────────────────────────────────────
  http.delete("*/api/v1/tenders/:id/bids/:bidId", ({ params }) => {
    const tenderId = Number(params.id);
    const bidId = Number(params.bidId);
    if (mockBids[tenderId]) {
      mockBids[tenderId] = mockBids[tenderId].filter((b) => b.bidId !== bidId);
    }
    return HttpResponse.json({ success: true });
  }),
];
