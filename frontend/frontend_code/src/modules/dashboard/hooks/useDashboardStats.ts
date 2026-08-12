import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/types/enums";
import { DashboardStats, RecentActivity } from "@/types/dashboard";
import { Envelope, PaginatedResponse } from "@/types/api";

interface BackendComplaintSummary {
  total: number;
  resolved: number;
  inProgress: number;
  pending: number;
  newThisMonth: number;
  resolutionRatePct: number;
  avgResolutionDays: number | null;
}

interface BackendOfficerSummary {
  pendingComplaints: number;
  pendingTrend: string;
  overdueSla: number;
  avgResolutionDays: number | null;
  deptWorkloadPct: number;
}

interface BackendComplaintResponse {
  complaintId: number;
  docketNumber: string;
  parentTicketNumber?: string | null;
  citizenId: number;
  categoryId?: number | null;
  title?: string | null;
  description?: string | null;
  status: string;
  submissionDate: string;
  resolutionDate?: string | null;
}

interface BackendWorkOrderResponse {
  workOrderId: number;
  assignmentId: number;
  executionProviderId: number | null;
  workOrderBatchId: number | null;
  workStatus: string;
  scheduledDate: string | null;
  completionDeadline: string | null;
  instructions: string | null;
  completedAt: string | null;
}

export const useDashboardStats = () => {
  const { user } = useAuth();
  const role = user?.role;

  return useQuery({
    queryKey: ["dashboard", "stats", role],
    queryFn: async () => {
      if (!role) return {};

      if (role === UserRole.CITIZEN) {
        const { data } = await apiClient.get<Envelope<BackendComplaintSummary>>("/complaints/dashboard-summary");
        const summary = data.data;
        return {
          totalComplaints: summary.total,
          resolvedComplaints: summary.resolved,
          pendingComplaints: summary.pending,
        } as DashboardStats;
      }

      if (role === UserRole.DEPARTMENT_OFFICER || role === UserRole.GOVERNMENT_ANALYST) {
        const { data } = await apiClient.get<Envelope<BackendOfficerSummary>>("/complaints/officer-dashboard-summary");
        const summary = data.data;
        return {
          totalComplaints: summary.pendingComplaints,
        } as DashboardStats;
      }

      // Execution Provider has no backend dashboard summary endpoint
      return {};
    },
    enabled: !!role,
  });
};

export const useRecentActivity = () => {
  const { user } = useAuth();
  const role = user?.role;

  return useQuery({
    queryKey: ["dashboard", "activity", role],
    queryFn: async () => {
      if (!role) return [];

      if (role === UserRole.CITIZEN) {
        const { data } = await apiClient.get<PaginatedResponse<BackendComplaintResponse>>("/complaints/my", {
          params: { pageSize: 5 },
        });
        const items = data.data || [];
        return items.map((c) => ({
          id: c.docketNumber || String(c.complaintId),
          title: c.title || "Complaint",
          date: c.submissionDate,
          status: c.status,
        })) as RecentActivity[];
      }

      if (role === UserRole.DEPARTMENT_OFFICER || role === UserRole.GOVERNMENT_ANALYST) {
        const { data } = await apiClient.get<PaginatedResponse<BackendComplaintResponse>>("/complaints", {
          params: { pageSize: 5 },
        });
        const items = data.data || [];
        return items.map((c) => ({
          id: c.docketNumber || String(c.complaintId),
          title: c.title || "Complaint",
          date: c.submissionDate,
          status: c.status,
        })) as RecentActivity[];
      }

      if (role === UserRole.EXECUTION_PROVIDER) {
        const { data } = await apiClient.get<PaginatedResponse<BackendWorkOrderResponse>>("/work-orders", {
          params: { pageSize: 5 },
        });
        const items = data.data || [];
        return items.map((wo) => ({
          id: String(wo.workOrderId),
          title: wo.instructions || "Work Order Task",
          date: wo.completionDeadline || "",
          status: wo.workStatus,
          type: "WORK_ORDER",
        })) as RecentActivity[];
      }

      return [];
    },
    enabled: !!role,
  });
};
