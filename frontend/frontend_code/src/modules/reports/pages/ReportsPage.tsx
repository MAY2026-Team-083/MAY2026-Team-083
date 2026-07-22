import { useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { SectionCard } from "@/components/page/SectionCard";
import { FilterBar } from "@/components/page/FilterBar";
import { DataTable } from "@/components/page/DataTable";
import { Pagination } from "@/components/page/Pagination";
import { useReports } from "../hooks/useReports";
import { Download, Search } from "lucide-react";
import { ReportItem } from "@/types/reports";

export function ReportsPage() {
  const [page, setPage] = useState(1);
  const { data } = useReports(page);

  const handleDownload = (url: string) => {
    // Mock download action
    alert(`Mock: Downloading from ${url}`);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Reports" 
        description="View and download generated system reports." 
        action={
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
        <DataTable<ReportItem>
          data={data?.data || []}
          keyExtractor={(item) => item.id}
          columns={[
            { header: "Report ID", accessorKey: "id" },
            { header: "Title", accessorKey: "title" },
            { header: "Type", accessorKey: "type" },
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
                  disabled={item.status !== 'READY'}
                  onClick={() => handleDownload(item.downloadUrl)}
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
          totalPages={data?.meta.totalPages || 1}
          onPageChange={setPage}
        />
      </SectionCard>
    </div>
  );
}
