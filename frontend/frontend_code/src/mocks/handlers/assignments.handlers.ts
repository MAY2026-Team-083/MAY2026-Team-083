import { http, HttpResponse } from "msw";
import { Priority, Severity } from "@/types/enums";
import type { Assignment } from "@/modules/assignments/types";

const mockAssignments: Assignment[] = [
  {
    assignmentId: 101,
    complaintId: 1,
    departmentId: 1,
    assignedBy: 2,
    priority: Priority.HIGH,
    severity: Severity.CRITICAL,
    assignedDate: "2026-07-20T10:00:00Z",
    deadline: "2026-07-25T18:00:00Z",
    departmentName: "Water Supply & Sewerage",
    officerName: "Ramesh Kumar",
  },
  {
    assignmentId: 102,
    complaintId: 2,
    departmentId: 2,
    assignedBy: 3,
    priority: Priority.MEDIUM,
    severity: Severity.MODERATE,
    assignedDate: "2026-07-21T11:30:00Z",
    deadline: "2026-07-28T18:00:00Z",
    departmentName: "Solid Waste Management",
    officerName: "Meera Iyer",
  },
];

export const assignmentsHandlers = [
  http.get("/api/v1/assignments", () => {
    return HttpResponse.json(mockAssignments);
  }),

  http.get("/api/v1/assignments/:id", ({ params }) => {
    const id = Number(params.id);
    const item = mockAssignments.find((a) => a.assignmentId === id) || mockAssignments[0];
    return HttpResponse.json(item);
  }),

  http.post("/api/v1/assignments", async ({ request }) => {
    const body = (await request.json()) as Partial<Assignment>;
    const newAssignment: Assignment = {
      assignmentId: mockAssignments.length + 101,
      complaintId: body.complaintId || 1,
      departmentId: body.departmentId || 1,
      assignedBy: body.assignedBy || 2,
      priority: body.priority || Priority.HIGH,
      severity: body.severity || Severity.MAJOR,
      assignedDate: new Date().toISOString(),
      deadline: body.deadline || new Date(Date.now() + 86400000 * 3).toISOString(),
      departmentName: "Public Works & Roads",
      officerName: "Asha Rao",
    };
    mockAssignments.push(newAssignment);
    return HttpResponse.json(newAssignment, { status: 201 });
  }),
];
