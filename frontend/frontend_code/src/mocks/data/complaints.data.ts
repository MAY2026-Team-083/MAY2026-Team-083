import { ComplaintStatus, Priority } from "@/types/enums";
import type { ComplaintDashboardSummary, ComplaintListItem, OfficerDashboardSummary } from "@/modules/complaints/types";

export const mockComplaints: ComplaintListItem[] = [
  { complaintId: 1, docketNumber: "CS-2026-4421", category: "Pot-hole repair",    location: "MG Road, near Landmark Mall", ward: "Ward 4",  status: ComplaintStatus.IN_PROGRESS,  priority: Priority.HIGH,     updatedAt: "2026-07-21T10:15:00Z" },
  { complaintId: 2, docketNumber: "CS-2026-4390", category: "Broken Streetlight", location: "Ward 12, Sector 4",           ward: "Ward 12", status: ComplaintStatus.RESOLVED,     priority: Priority.MEDIUM,   updatedAt: "2026-07-20T09:00:00Z" },
  { complaintId: 3, docketNumber: "CS-2026-4402", category: "Water leakage",      location: "Ward 4, Green Avenue",        ward: "Ward 4",  status: ComplaintStatus.IN_PROGRESS,  priority: Priority.HIGH,     updatedAt: "2026-07-21T21:00:00Z" },
  { complaintId: 4, docketNumber: "CS-2026-4431", category: "Garbage Pileup",     location: "MG Road, Central Market",     ward: "Ward 4",  status: ComplaintStatus.SUBMITTED,    priority: Priority.MEDIUM,   updatedAt: "2026-07-22T10:00:00Z" },
  { complaintId: 5, docketNumber: "CS-2026-4291", category: "Sewage Leak",        location: "Sector 42 Market",            ward: "Ward 42", status: ComplaintStatus.ACKNOWLEDGED, priority: Priority.CRITICAL, updatedAt: "2026-07-22T08:30:00Z" },
  { complaintId: 6, docketNumber: "CS-2026-3820", category: "Street Light Outage",location: "12th Cross",                  ward: "Ward 12", status: ComplaintStatus.CONFIRMED,    priority: Priority.HIGH,     updatedAt: "2026-07-21T18:45:00Z" },
  { complaintId: 7, docketNumber: "CS-2026-4102", category: "Illegal Dumping",    location: "Green Park",                  ward: "Ward 9",  status: ComplaintStatus.ASSIGNED,     priority: Priority.HIGH,     updatedAt: "2026-07-21T14:20:00Z" },
  { complaintId: 8, docketNumber: "CS-2026-3990", category: "Water leakage",      location: "Sector 14, Main Gate",        ward: "Ward 14", status: ComplaintStatus.VERIFIED,     priority: Priority.LOW,      updatedAt: "2026-07-19T11:00:00Z" },
];

export const mockComplaintSummary: ComplaintDashboardSummary = {
  total:             12,
  resolved:          8,
  inProgress:        3,
  pending:           1,
  newThisMonth:      2,
  resolutionRatePct: 80,
  avgResolutionDays: 3,
};

export const mockOfficerSummary: OfficerDashboardSummary = {
  pendingComplaints: 142,
  pendingTrend:      "+12% vs last week",
  overdueSla:        28,
  avgResolutionDays: 3.2,
  deptWorkloadPct:   87,
};
