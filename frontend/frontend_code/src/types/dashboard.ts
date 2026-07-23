export interface DashboardStats {
  totalComplaints?: number;
  resolvedComplaints?: number;
  pendingComplaints?: number;
  pendingVerification?: number;
  activeWorkOrders?: number;
  completedTasks?: number;
  overallSatisfaction?: number;
}

export interface RecentActivity {
  id: string;
  title: string;
  date: string;
  status: string;
  type?: string;
}
