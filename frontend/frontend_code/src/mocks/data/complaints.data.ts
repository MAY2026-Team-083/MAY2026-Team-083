import { ComplaintStatus, Priority } from "@/types/enums";
import type { ComplaintDashboardSummary, ComplaintListItem, OfficerDashboardSummary } from "@/modules/complaints/types";

export const mockComplaints: ComplaintListItem[] = [
  { complaintId: 1,  docketNumber: "CS-2026-4421", category: "Pot-hole repair",    location: "MG Road, near Landmark Mall", ward: "Ward 4",  status: ComplaintStatus.IN_PROGRESS,  priority: Priority.HIGH,     updatedAt: "2026-07-21T10:15:00Z" },
  { complaintId: 2,  docketNumber: "CS-2026-4390", category: "Broken Streetlight", location: "Ward 12, Sector 4",           ward: "Ward 12", status: ComplaintStatus.RESOLVED,     priority: Priority.MEDIUM,   updatedAt: "2026-07-20T09:00:00Z" },
  { complaintId: 3,  docketNumber: "CS-2026-4402", category: "Water leakage",      location: "Ward 4, Green Avenue",        ward: "Ward 4",  status: ComplaintStatus.IN_PROGRESS,  priority: Priority.HIGH,     updatedAt: "2026-07-21T21:00:00Z" },
  { complaintId: 4,  docketNumber: "CS-2026-4431", category: "Garbage Pileup",     location: "MG Road, Central Market",     ward: "Ward 4",  status: ComplaintStatus.SUBMITTED,    priority: Priority.MEDIUM,   updatedAt: "2026-07-22T10:00:00Z" },
  { complaintId: 5,  docketNumber: "CS-2026-4291", category: "Sewage Overflow",    location: "Sector 42 Market",            ward: "Ward 42", status: ComplaintStatus.ACKNOWLEDGED, priority: Priority.CRITICAL, updatedAt: "2026-07-22T08:30:00Z" },
  { complaintId: 6,  docketNumber: "CS-2026-3820", category: "Street Light Outage",location: "12th Cross, Indiranagar",    ward: "Ward 12", status: ComplaintStatus.CONFIRMED,    priority: Priority.HIGH,     updatedAt: "2026-07-21T18:45:00Z" },
  { complaintId: 7,  docketNumber: "CS-2026-4102", category: "Illegal Dumping",    location: "Green Park Layout",           ward: "Ward 9",  status: ComplaintStatus.ASSIGNED,     priority: Priority.HIGH,     updatedAt: "2026-07-21T14:20:00Z" },
  { complaintId: 8,  docketNumber: "CS-2026-3990", category: "Water Pipe Burst",   location: "Sector 14, Main Gate",        ward: "Ward 14", status: ComplaintStatus.VERIFIED,     priority: Priority.LOW,      updatedAt: "2026-07-19T11:00:00Z" },
  { complaintId: 9,  docketNumber: "CS-2026-4501", category: "Pothole repair",     location: "100 Feet Road, Koramangala",  ward: "Ward 18", status: ComplaintStatus.ASSIGNED,           priority: Priority.CRITICAL, updatedAt: "2026-07-22T16:00:00Z" },
  { complaintId: 10, docketNumber: "CS-2026-4502", category: "Tree Branch Falling",location: "Cubbon Road Junction",       ward: "Ward 2",  status: ComplaintStatus.IN_PROGRESS,  priority: Priority.HIGH,     updatedAt: "2026-07-22T15:30:00Z" },
  { complaintId: 11, docketNumber: "CS-2026-4503", category: "Open Manhole Danger",location: "27th Main, HSR Layout",       ward: "Ward 24", status: ComplaintStatus.ACKNOWLEDGED, priority: Priority.CRITICAL, updatedAt: "2026-07-22T14:15:00Z" },
  { complaintId: 12, docketNumber: "CS-2026-4504", category: "Storm Water Overflow",location: "Silk Board Underpass",     ward: "Ward 18", status: ComplaintStatus.IN_PROGRESS,  priority: Priority.CRITICAL, updatedAt: "2026-07-22T13:45:00Z" },
  { complaintId: 13, docketNumber: "CS-2026-4505", category: "Traffic Signal Failure",location: "Dairy Circle Flyover",    ward: "Ward 15", status: ComplaintStatus.RESOLVED,     priority: Priority.HIGH,     updatedAt: "2026-07-22T12:00:00Z" },
  { complaintId: 14, docketNumber: "CS-2026-4506", category: "Stray Dog Nuisance", location: "BTM 2nd Stage 8th Main",     ward: "Ward 22", status: ComplaintStatus.SUBMITTED,    priority: Priority.LOW,      updatedAt: "2026-07-22T11:20:00Z" },
  { complaintId: 15, docketNumber: "CS-2026-4507", category: "Encroachment Footpath",location: "Commercial Street",       ward: "Ward 1",  status: ComplaintStatus.ASSIGNED,     priority: Priority.MEDIUM,   updatedAt: "2026-07-22T10:50:00Z" },
  { complaintId: 16, docketNumber: "CS-2026-4508", category: "Broken Dustbin",     location: "Jayanagar 4th Block",        ward: "Ward 30", status: ComplaintStatus.CLOSED,       priority: Priority.LOW,      updatedAt: "2026-07-21T17:10:00Z" },
  { complaintId: 17, docketNumber: "CS-2026-4509", category: "Low Water Pressure", location: "Whitefield Inner Circle",     ward: "Ward 50", status: ComplaintStatus.IN_PROGRESS,  priority: Priority.MEDIUM,   updatedAt: "2026-07-21T16:25:00Z" },
  { complaintId: 18, docketNumber: "CS-2026-4510", category: "Streetlight Flicker",location: "Electronic City Phase 1",   ward: "Ward 52", status: ComplaintStatus.RESOLVED,     priority: Priority.LOW,      updatedAt: "2026-07-21T15:00:00Z" },
  { complaintId: 19, docketNumber: "CS-2026-4511", category: "Illegal Debris Dump",location: "Outer Ring Road Marathahalli",ward: "Ward 45", status: ComplaintStatus.VERIFIED,     priority: Priority.HIGH,     updatedAt: "2026-07-21T13:40:00Z" },
  { complaintId: 20, docketNumber: "CS-2026-4512", category: "Park Bench Broken",  location: "Lalbagh Botanical West Gate",ward: "Ward 28", status: ComplaintStatus.CLOSED,       priority: Priority.LOW,      updatedAt: "2026-07-20T18:00:00Z" },
];

export const mockComplaintSummary: ComplaintDashboardSummary = {
  total:             1240,
  resolved:          985,
  inProgress:        185,
  pending:           70,
  newThisMonth:      142,
  resolutionRatePct: 94.2,
  avgResolutionDays: 2.8,
};

export const mockOfficerSummary: OfficerDashboardSummary = {
  pendingComplaints: 142,
  pendingTrend:      "-8% vs last week",
  overdueSla:        18,
  avgResolutionDays: 2.8,
  deptWorkloadPct:   82,
};
