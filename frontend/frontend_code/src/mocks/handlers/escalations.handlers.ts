import { http, HttpResponse } from "msw";
import { mockEscalationKpiSummary } from "../data/escalations.data";
import type { SLAPolicy } from "@/modules/escalations/types";

const mockSlaPolicies: SLAPolicy[] = [
  { id: "sla-1", category: "Roads & Potholes",  thresholdDays: 15, recurrenceCount: 3, recurrenceWindowDays: 180, createdBy: "Analyst Admin", department: "Public Works" },
  { id: "sla-2", category: "Water Supply",      thresholdDays: 7,  recurrenceCount: 2, recurrenceWindowDays: 90,  createdBy: "Analyst Admin", department: "Water Supply" },
  { id: "sla-3", category: "Electricity",       thresholdDays: 5,  recurrenceCount: 3, recurrenceWindowDays: 120, createdBy: "Analyst Admin", department: "Public Works" },
  { id: "sla-4", category: "Sanitation",        thresholdDays: 10, recurrenceCount: 4, recurrenceWindowDays: 180, createdBy: "Analyst Admin", department: "Solid Waste" },
  { id: "sla-5", category: "Street Lighting",   thresholdDays: 7,  recurrenceCount: 3, recurrenceWindowDays: 90,  createdBy: "Analyst Admin", department: "Public Works" },
];

export const escalationsHandlers = [
  http.get("*/escalations/kpi-summary", () => HttpResponse.json(mockEscalationKpiSummary)),

  http.get("*/escalations/sla-policies", () => HttpResponse.json(mockSlaPolicies)),

  http.post("*/escalations/sla-policies", async ({ request }) => {
    const body = (await request.json()) as Partial<SLAPolicy>;
    const newPolicy: SLAPolicy = {
      id: `sla-${mockSlaPolicies.length + 1}`,
      category: body.category || "General Services",
      thresholdDays: body.thresholdDays || 7,
      recurrenceCount: body.recurrenceCount || 3,
      recurrenceWindowDays: body.recurrenceWindowDays || 90,
      createdBy: "Analyst Admin",
      department: body.department || "Public Works",
    };
    mockSlaPolicies.push(newPolicy);
    return HttpResponse.json(newPolicy, { status: 201 });
  }),

  http.delete("*/escalations/sla-policies/:id", ({ params }) => {
    const id = params.id as string;
    const idx = mockSlaPolicies.findIndex((p) => p.id === id);
    if (idx !== -1) mockSlaPolicies.splice(idx, 1);
    return HttpResponse.json({ success: true });
  }),
];
