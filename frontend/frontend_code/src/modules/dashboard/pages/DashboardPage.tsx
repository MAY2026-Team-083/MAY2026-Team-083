import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/types/enums";
import { PageHeader } from "@/components/page/PageHeader";
import { StatCard } from "@/components/page/StatCard";
import { SectionCard } from "@/components/page/SectionCard";
import { DataTable } from "@/components/page/DataTable";
import { BarChart } from "@/components/charts/BarChart";
import { useDashboardStats, useRecentActivity } from "../hooks/useDashboardStats";
import { AlertCircle, CheckCircle2, Clock, Activity } from "lucide-react";

export function DashboardPage() {
  const { user } = useAuth();
  
  // As a fallback for development/testing if no user is logged in
  const role = user?.role || UserRole.CITIZEN;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader 
        title={`Welcome back, ${user?.fullName || "User"}`} 
        description="Here is what's happening with your civic requests today." 
      />

      {role === UserRole.CITIZEN && <CitizenDashboard />}
      {role === UserRole.DEPARTMENT_OFFICER && <OfficerDashboard />}
      {role === UserRole.EXECUTION_PROVIDER && <ExecDashboard />}
      {role === UserRole.GOVERNMENT_ANALYST && <OfficerDashboard />}
    </div>
  );
}

function CitizenDashboard() {
  const { data: stats } = useDashboardStats();
  const { data: activity } = useRecentActivity();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Complaints" value={stats?.totalComplaints || 0} icon={<Activity size={24} />} />
        <StatCard title="Pending" value={stats?.pendingComplaints || 0} icon={<Clock size={24} className="text-amber-500" />} />
        <StatCard title="Resolved" value={stats?.resolvedComplaints || 0} icon={<CheckCircle2 size={24} className="text-green-500" />} />
      </div>

      <SectionCard title="Recent Complaints">
        <DataTable 
          data={activity || []} 
          keyExtractor={(item) => item.id}
          columns={[
            { header: "ID", accessorKey: "id" },
            { header: "Title", accessorKey: "title" },
            { header: "Date", accessorKey: "date", cell: (item) => new Date(item.date).toLocaleDateString() },
            { header: "Status", accessorKey: "status", cell: (item) => (
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-surface-variant text-on-surface-variant">
                {item.status}
              </span>
            )}
          ]}
        />
      </SectionCard>
    </div>
  );
}

function OfficerDashboard() {
  const { data: stats } = useDashboardStats();
  const { data: activity } = useRecentActivity();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard title="Assigned Complaints" value={stats?.totalComplaints || 0} icon={<AlertCircle size={24} />} />
        <StatCard title="Pending Verification" value={stats?.pendingVerification || 0} icon={<Clock size={24} className="text-amber-500" />} />
        <StatCard title="Active Work Orders" value={stats?.activeWorkOrders || 0} icon={<Activity size={24} />} />
        <StatCard title="Overall Satisfaction" value={`${stats?.overallSatisfaction || 0}/5`} icon={<CheckCircle2 size={24} className="text-green-500" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SectionCard title="Complaint Trends" className="lg:col-span-2">
          <BarChart
            items={[
              { label: "Mon", value: 12, color: "var(--color-primary)", valueLabel: "12" },
              { label: "Tue", value: 19, color: "var(--color-primary)", valueLabel: "19" },
              { label: "Wed", value: 15, color: "var(--color-primary)", valueLabel: "15" },
              { label: "Thu", value: 22, color: "var(--color-primary)", valueLabel: "22" },
              { label: "Fri", value: 30, color: "var(--color-primary)", valueLabel: "30" },
              { label: "Sat", value: 25, color: "var(--color-primary)", valueLabel: "25" },
              { label: "Sun", value: 18, color: "var(--color-primary)", valueLabel: "18" },
            ]}
          />
        </SectionCard>
        <SectionCard title="Recent Activity">
          <div className="space-y-4">
            {(activity || []).slice(0, 4).map((item) => (
              <div key={item.id} className="flex justify-between items-center border-b border-outline-variant pb-2 last:border-0">
                <div>
                  <p className="text-body-md font-medium text-on-surface">{item.title}</p>
                  <p className="text-body-sm text-on-surface-variant">{new Date(item.date).toLocaleDateString()}</p>
                </div>
                <span className="text-xs font-semibold text-primary">{item.status}</span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

function ExecDashboard() {
  const { data: stats } = useDashboardStats();
  const { data: activity } = useRecentActivity();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Assigned Work Orders" value={stats?.activeWorkOrders || 0} icon={<AlertCircle size={24} />} />
        <StatCard title="Active Tasks" value={stats?.pendingComplaints || 0} icon={<Clock size={24} className="text-amber-500" />} />
        <StatCard title="Completed Work" value={stats?.completedTasks || 0} icon={<CheckCircle2 size={24} className="text-green-500" />} />
      </div>

      <SectionCard title="Active Tasks">
        <DataTable 
          data={(activity || []).filter(a => a.type === "WORK_ORDER")} 
          keyExtractor={(item) => item.id}
          columns={[
            { header: "Task ID", accessorKey: "id" },
            { header: "Description", accessorKey: "title" },
            { header: "Assigned Date", accessorKey: "date", cell: (item) => new Date(item.date).toLocaleDateString() },
            { header: "Status", accessorKey: "status" }
          ]}
        />
      </SectionCard>
    </div>
  );
}
