import { useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { SectionCard } from "@/components/page/SectionCard";
import { FilterBar } from "@/components/page/FilterBar";
import { DataTable } from "@/components/page/DataTable";
import { Pagination } from "@/components/page/Pagination";
import { useReports } from "../hooks/useReports";
import { Download, Search } from "lucide-react";
import type { ReportSummary } from "../types";

export function ReportsPage() {
  const [page, setPage] = useState(1);
  const { data } = useReports(page);

  const handleDownload = (url: string) => {
    // Mock download action
    alert(`Mock: Downloading from ${url}`);
  };

  const totalPages = data?.meta ? Math.max(1, Math.ceil(data.meta.total / (data.meta.pageSize || 10))) : 1;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Reports" 
        subtitle="View and download generated system reports." 
        actions={
          <button className="bg-primary text-on-primary px-4 py-2 rounded font-semibold hover:bg-primary-fixed-dim transition-colors">
            Generate Report
          </button>
        }
      />

      <FilterBar>
        <div className="flex items-center gap-2 flex-1 max-w-sm relative">
          <Search size={18} className="absolute left-3 text-on-surface-variant" />
          <input 
            type="text" 
            placeholder="Search reports..." 
            className="w-full pl-10 pr-4 py-2 border border-outline-variant rounded bg-surface text-body-sm"
          />
        </div>
      </FilterBar>

      <SectionCard title="All Reports">
        <DataTable<ReportSummary>
          data={data?.data || []}
          keyExtractor={(item) => String(item.reportId)}
          columns={[
            { 
              header: "Report ID", 
              accessorKey: "reportId",
              cell: (item) => `RPT-${item.reportId}`
            },
            { header: "Type", accessorKey: "reportType" },
            { header: "Period", accessorKey: "timePeriod" },
            { header: "Format", accessorKey: "exportFormat" },
            { 
              header: "Generated At", 
              accessorKey: "generatedAt", 
              cell: (item) => new Date(item.generatedAt).toLocaleString() 
            },
            { 
              header: "Status", 
              accessorKey: "status",
              cell: (item) => (
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  item.status === 'READY' ? 'bg-green-100 text-green-800' : 
                  item.status === 'FAILED' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {item.status}
                </span>
              )
            },
            {
              header: "Action",
              accessorKey: "downloadUrl",
              cell: (item) => (
                <button 
                  disabled={item.status !== 'READY' || !item.downloadUrl}
                  onClick={() => item.downloadUrl && handleDownload(item.downloadUrl)}
                  className="p-2 text-primary hover:bg-surface-variant rounded disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download size={18} />
                </button>
              )
            }
          ]}
        />
        
        <Pagination 
          currentPage={data?.meta.page || 1} 
          totalPages={totalPages}
          onPageChange={setPage}
        />
      </SectionCard>
    </div>
  );
}

