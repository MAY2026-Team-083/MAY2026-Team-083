import { Priority, WorkStatus } from "@/types/enums";
import type { WorkOrderDashboardSummary, WorkOrderListItem } from "@/modules/work-orders/types";

export const mockWorkOrders: WorkOrderListItem[] = [
  { workOrderId: 1, orderNumber: "CS-8821", title: "Central Park Maintenance", location: "Sector 14, Main Gate",  priority: Priority.CRITICAL, status: WorkStatus.IN_PROGRESS, deadline: "2026-07-22T16:00:00Z", assignedTo: "Contractor J. Doe" },
  { workOrderId: 2, orderNumber: "CS-9012", title: "Drainage Repair (Monsoon Prep)", location: "MG Road Intersection", priority: Priority.HIGH,     status: WorkStatus.SCHEDULED,   deadline: "2026-07-23T16:00:00Z", assignedTo: "Eng. Patel" },
  { workOrderId: 3, orderNumber: "CS-7742", title: "Street Light Fix (Safety Initiative)", location: "Old Town Heights", priority: Priority.MEDIUM,   status: WorkStatus.SCHEDULED,   deadline: "2026-10-24T16:00:00Z", assignedTo: "R. Sharma" },
  { workOrderId: 4, orderNumber: "CS-6650", title: "Pot-hole repair on MG Road", location: "MG Road, near Landmark Mall", priority: Priority.HIGH, status: WorkStatus.IN_PROGRESS, deadline: "2026-07-24T16:00:00Z", assignedTo: "Contractor J. Doe" },
  { workOrderId: 5, orderNumber: "CS-6410", title: "Sewage line inspection", location: "Sector 42 Market", priority: Priority.CRITICAL, status: WorkStatus.PENDING, deadline: "2026-07-22T20:00:00Z", assignedTo: "Eng. Patel" },
];

export const mockWorkOrderSummary: WorkOrderDashboardSummary = {
  assigned:          12,
  dueToday:          4,
  overdue:           1,
  completedThisWeek: 28,
  efficiencyPct:     84,
};
