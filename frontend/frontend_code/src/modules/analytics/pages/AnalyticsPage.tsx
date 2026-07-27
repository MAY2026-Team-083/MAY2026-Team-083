import { PageHeader } from "@/components/page/PageHeader";
import { SectionCard } from "@/components/page/SectionCard";
import { FilterBar } from "@/components/page/FilterBar";
import { BarChart } from "@/components/charts/BarChart";
import { LineChart } from "@/components/charts/LineChart";
import { PieChart } from "@/components/charts/PieChart";
import { useAnalytics } from "../hooks/useAnalytics";

export function AnalyticsPage() {
  const { data } = useAnalytics();

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Analytics & Insights" 
        subtitle="Comprehensive breakdown of complaints and performance metrics." 
      />

      <FilterBar>
        <div className="flex items-center gap-2">
          <label className="text-label-md font-semibold text-on-surface">Time Range:</label>
          <select className="border border-outline-variant rounded p-2 bg-surface text-body-sm">
            <option>Last 7 Days</option>
            <option>Last 30 Days</option>
            <option>This Year</option>
          </select>
        </div>
        <div className="flex items-center gap-2 ml-4">
          <label className="text-label-md font-semibold text-on-surface">Department:</label>
          <select className="border border-outline-variant rounded p-2 bg-surface text-body-sm">
            <option>All Departments</option>
            <option>Roads</option>
            <option>Water</option>
            <option>Sanitation</option>
          </select>
        </div>
      </FilterBar>

      {data ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SectionCard title="Complaint Trends">
            <LineChart data={data.complaintTrends} color="#2563eb" />
          </SectionCard>
          
          <SectionCard title="Status Distribution">
            <PieChart
              data={(() => {
                const total = data.statusDistribution.reduce((sum, d) => sum + d.value, 0);
                const palette = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];
                return data.statusDistribution.map((d, i) => ({
                  label: d.name,
                  value: d.value,
                  pct:   total > 0 ? Math.round((d.value / total) * 100) : 0,
                  color: palette[i % palette.length],
                }));
              })()}
            />
          </SectionCard>

          <SectionCard title="Department-wise Complaints">
            <BarChart
              items={data.departmentComplaints.map((d) => ({
                label:      d.name,
                value:      d.value,
                color:      "#8b5cf6",
                valueLabel: `${d.value}`,
              }))}
            />
          </SectionCard>

          <SectionCard title="Monthly Performance">
            <BarChart
              items={data.monthlyPerformance.map((d) => ({
                label:      d.name,
                value:      d.value,
                color:      "#10b981",
                valueLabel: `${d.value}`,
              }))}
            />
          </SectionCard>
          
          <SectionCard title="Resolution Time Trends (Days)" className="lg:col-span-2">
            <LineChart data={data.resolutionTimeTrends} color="#f59e0b" />
          </SectionCard>
        </div>
      ) : (
        <div className="flex items-center justify-center h-64 text-on-surface-variant">
          Loading analytics...
        </div>
      )}
    </div>
  );
}
