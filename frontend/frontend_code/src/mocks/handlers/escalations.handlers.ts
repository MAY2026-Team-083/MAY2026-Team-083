import { http, HttpResponse } from "msw";
import { mockEscalationKpiSummary } from "../data/escalations.data";
import type { SLAPolicy } from "@/modules/escalations/types";

export interface EscalationItem {
  escalationId: number;
  complaintId: number;
  docketNumber: string;
  category: string;
  department: string;
  ward: string;
  priority: string;
  reason: "SLA_BREACH" | "RECURRING_ISSUES" | "MANUAL_OVERRIDE" | "HIGH_PUBLIC_SATISFACTION_RISK";
  level: "L1_DEPARTMENT" | "L2_COMMISSIONER" | "L3_STATE_GOVERNMENT";
  status: "ACTIVE" | "ACKNOWLEDGED" | "INVESTIGATING" | "RESOLVED";
  daysOverdue: number;
  escalatedAt: string;
  assignedOfficer: string;
}

const mockEscalationItems: EscalationItem[] = [
  {
    escalationId: 901,
    complaintId: 5,
    docketNumber: "CS-2026-4291",
    category: "Sewage Leak",
    department: "Water Supply & Sewerage",
    ward: "Ward 42",
    priority: "CRITICAL",
    reason: "SLA_BREACH",
    level: "L2_COMMISSIONER",
    status: "ACTIVE",
    daysOverdue: 6,
    escalatedAt: "2026-07-22T08:30:00Z",
    assignedOfficer: "Chief Engineer Suresh Kumar",
  },
  {
    escalationId: 902,
    complaintId: 1,
    docketNumber: "CS-2026-4421",
    category: "Pot-hole repair",
    department: "Public Works & Roads",
    ward: "Ward 4",
    priority: "HIGH",
    reason: "RECURRING_ISSUES",
    level: "L1_DEPARTMENT",
    status: "INVESTIGATING",
    daysOverdue: 3,
    escalatedAt: "2026-07-21T10:15:00Z",
    assignedOfficer: "Senior Inspector Ramesh V",
  },
  {
    escalationId: 903,
    complaintId: 7,
    docketNumber: "CS-2026-4102",
    category: "Illegal Dumping",
    department: "Solid Waste Management",
    ward: "Ward 9",
    priority: "HIGH",
    reason: "SLA_BREACH",
    level: "L1_DEPARTMENT",
    status: "ACTIVE",
    daysOverdue: 4,
    escalatedAt: "2026-07-21T14:20:00Z",
    assignedOfficer: "Zone Supervisor Priya Sharma",
  },
  {
    escalationId: 904,
    complaintId: 12,
    docketNumber: "CS-2026-4550",
    category: "Storm Water Overflow",
    department: "Storm Water Drains",
    ward: "Ward 18",
    priority: "CRITICAL",
    reason: "HIGH_PUBLIC_SATISFACTION_RISK",
    level: "L2_COMMISSIONER",
    status: "ACKNOWLEDGED",
    daysOverdue: 5,
    escalatedAt: "2026-07-20T17:00:00Z",
    assignedOfficer: "Executive Director Anand V",
  },
];

const mockSlaPolicies: SLAPolicy[] = [
  { id: "sla-1", category: "Roads & Potholes",  thresholdDays: 15, recurrenceCount: 3, recurrenceWindowDays: 180, createdBy: "Analyst Admin", department: "Public Works" },
  { id: "sla-2", category: "Water Supply",      thresholdDays: 7,  recurrenceCount: 2, recurrenceWindowDays: 90,  createdBy: "Analyst Admin", department: "Water Supply" },
  { id: "sla-3", category: "Electricity",       thresholdDays: 5,  recurrenceCount: 3, recurrenceWindowDays: 120, createdBy: "Analyst Admin", department: "Public Works" },
  { id: "sla-4", category: "Sanitation",        thresholdDays: 10, recurrenceCount: 4, recurrenceWindowDays: 180, createdBy: "Analyst Admin", department: "Solid Waste" },
  { id: "sla-5", category: "Street Lighting",   thresholdDays: 7,  recurrenceCount: 3, recurrenceWindowDays: 90,  createdBy: "Analyst Admin", department: "Public Works" },
];

export const escalationsHandlers = [
  http.get("*/api/v1/escalations/list", () => HttpResponse.json(mockEscalationItems)),
  http.get("*/api/v1/escalations/kpi-summary", () => HttpResponse.json(mockEscalationKpiSummary)),
  http.get("*/api/v1/escalations/sla-policies", () => HttpResponse.json(mockSlaPolicies)),

  // Backward compat paths
  http.get("*/escalations/kpi-summary", () => HttpResponse.json(mockEscalationKpiSummary)),
  http.get("*/escalations/sla-policies", () => HttpResponse.json(mockSlaPolicies)),

  http.post("*/api/v1/escalations/sla-policies", async ({ request }) => {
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

  http.delete("*/api/v1/escalations/sla-policies/:id", ({ params }) => {
    const id = params.id as string;
    const idx = mockSlaPolicies.findIndex((p) => p.id === id);
    if (idx !== -1) mockSlaPolicies.splice(idx, 1);
    return HttpResponse.json({ success: true });
  }),
];
