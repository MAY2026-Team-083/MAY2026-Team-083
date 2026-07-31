/* -------------------------------------------------------------------------
   Common enums / types
-------------------------------------------------------------------------- */
import { Priority, WorkStatus } from "@/types/enums";
import type {
  WorkOrderDashboardSummary,
  WorkOrderListItem,
} from "@/modules/work-orders/types";
import { WorkOrder } from "@/modules/work-orders/types";

/* -------------------------------------------------------------------------
   DEV‑baseline data – used by the dashboard widgets
-------------------------------------------------------------------------- */
export const mockWorkOrders: WorkOrderListItem[] = [
  {
    workOrderId: 1,
    orderNumber: "CS-8821",
    title: "Central Park Maintenance",
    location: "Sector 14, Main Gate",
    priority: Priority.CRITICAL,
    status: WorkStatus.IN_PROGRESS,
    deadline: "2026-07-22T16:00:00Z",
    assignedTo: "Contractor J. Doe",
  },
  {
    workOrderId: 2,
    orderNumber: "CS-9012",
    title: "Drainage Repair (Monsoon Prep)",
    location: "MG Road Intersection",
    priority: Priority.HIGH,
    status: WorkStatus.SCHEDULED,
    deadline: "2026-07-23T16:00:00Z",
    assignedTo: "Eng. Patel",
  },
  {
    workOrderId: 3,
    orderNumber: "CS-7742",
    title: "Street Light Fix (Safety Initiative)",
    location: "Old Town Heights",
    priority: Priority.MEDIUM,
    status: WorkStatus.SCHEDULED,
    deadline: "2026-10-24T16:00:00Z",
    assignedTo: "R. Sharma",
  },
  {
    workOrderId: 4,
    orderNumber: "CS-6650",
    title: "Pot-hole repair on MG Road",
    location: "MG Road, near Landmark Mall",
    priority: Priority.HIGH,
    status: WorkStatus.IN_PROGRESS,
    deadline: "2026-07-24T16:00:00Z",
    assignedTo: "Contractor J. Doe",
  },
  {
    workOrderId: 5,
    orderNumber: "CS-6410",
    title: "Sewage line inspection",
    location: "Sector 42 Market",
    priority: Priority.CRITICAL,
    status: WorkStatus.PENDING,
    deadline: "2026-07-22T20:00:00Z",
    assignedTo: "Eng. Patel",
  },
];

export const mockWorkOrderSummary: WorkOrderDashboardSummary = {
  assigned: 12,
  dueToday: 4,
  overdue: 1,
  completedThisWeek: 28,
  efficiencyPct: 84,
};

/* -------------------------------------------------------------------------
   FEATURE‑branch rich mock data – used by the full Work‑Order API handlers
-------------------------------------------------------------------------- */
export const workOrdersData: WorkOrder[] = [
  {
    id: "WO-1001",
    orderNumber: "WO-1001",
    complaintId: "COMP-2023-001",
    complaintTitle: "Pothole on Main St",
    category: "Roads",
    description:
      "Large pothole in the middle of the road causing traffic issues.",
    departmentId: "DEPT-01",
    departmentName: "Public Works",
    executionProviderId: "EP-01",
    workerName: "John Doe",
    officerName: "Officer Barbrady",
    priority: Priority.HIGH,
    status: WorkStatus.IN_PROGRESS,
    deadline: new Date(Date.now() + 86400000 * 2).toISOString(),
    scheduledDate: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    location: {
      address: "123 Main St, Springfield",
      lat: 40.7128,
      lng: -74.006,
    },
    evidence: {
      beforeImages: ["https://placehold.co/600x400?text=Pothole"],
      afterImages: [],
    },
    timeline: [
      {
        status: WorkStatus.PENDING,
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
        updatedBy: "Officer Barbrady",
        comment: "Work order created.",
      },
      {
        status: WorkStatus.IN_PROGRESS,
        updatedAt: new Date().toISOString(),
        updatedBy: "John Doe",
        comment: "Started work on site.",
      },
    ],
  },
  {
    id: "WO-1002",
    orderNumber: "WO-1002",
    complaintId: "COMP-2023-005",
    complaintTitle: "Broken street light",
    category: "Electrical",
    description: "Street light is flickering and completely off at night.",
    departmentId: "DEPT-02",
    departmentName: "Electrical Dept",
    executionProviderId: "EP-02",
    workerName: "Jane Smith",
    officerName: "Officer Wiggum",
    priority: Priority.MEDIUM,
    status: WorkStatus.PENDING,
    deadline: new Date(Date.now() + 86400000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
    location: {
      address: "456 Elm St, Springfield",
      lat: 40.7138,
      lng: -74.007,
    },
    evidence: {
      beforeImages: ["https://placehold.co/600x400?text=Broken+Light"],
      afterImages: [],
    },
    timeline: [
      {
        status: WorkStatus.PENDING,
        updatedAt: new Date(Date.now() - 86400000).toISOString(),
        updatedBy: "Officer Wiggum",
        comment: "Work order created.",
      },
    ],
  },
  {
    id: "WO-1003",
    orderNumber: "WO-1003",
    complaintId: "COMP-2023-010",
    complaintTitle: "Water leak near park",
    category: "Water Supply",
    description:
      "Significant water pooling near the central park entrance.",
    departmentId: "DEPT-03",
    departmentName: "Water Works",
    executionProviderId: "EP-03",
    workerName: "Michael Johnson",
    officerName: "Officer Dibble",
    priority: Priority.CRITICAL,
    status: WorkStatus.SCHEDULED,
    deadline: new Date(Date.now() + 86400000 * 1).toISOString(),
    scheduledDate: new Date(Date.now() + 3600000).toISOString(),
    updatedAt: new Date().toISOString(),
    location: {
      address: "Central Park Entrance, Springfield",
      lat: 40.7812,
      lng: -73.9665,
    },
    evidence: {
      beforeImages: ["https://placehold.co/600x400?text=Water+Leak"],
      afterImages: [],
    },
    timeline: [
      {
        status: WorkStatus.PENDING,
        updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        updatedBy: "Officer Dibble",
        comment: "Initial assessment pending.",
      },
      {
        status: WorkStatus.SCHEDULED,
        updatedAt: new Date().toISOString(),
        updatedBy: "Michael Johnson",
        comment: "Team scheduled for immediate dispatch.",
      },
    ],
  },
  {
    id: "WO-1004",
    orderNumber: "WO-1004",
    complaintId: "COMP-2023-015",
    complaintTitle: "Garbage pileup",
    category: "Sanitation",
    description:
      "Missed garbage collection for 3 days in residential area.",
    departmentId: "DEPT-04",
    departmentName: "Waste Management",
    executionProviderId: "EP-04",
    workerName: "Sarah Connor",
    officerName: "Officer Gordon",
    priority: Priority.LOW,
    status: WorkStatus.COMPLETED,
    deadline: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    location: {
      address: "789 Pine Rd, Springfield",
      lat: 40.758,
      lng: -73.9855,
    },
    evidence: {
      beforeImages: ["https://placehold.co/600x400?text=Garbage+Pileup"],
      afterImages: ["https://placehold.co/600x400?text=Clean+Street"],
    },
    timeline: [
      {
        status: WorkStatus.PENDING,
        updatedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        updatedBy: "Officer Gordon",
        comment: "Reported missed pickup.",
      },
      {
        status: WorkStatus.IN_PROGRESS,
        updatedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
        updatedBy: "Sarah Connor",
        comment: "Truck dispatched.",
      },
      {
        status: WorkStatus.COMPLETED,
        updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
        updatedBy: "Sarah Connor",
        comment: "Garbage collected and area cleaned.",
      },
    ],
  },
];