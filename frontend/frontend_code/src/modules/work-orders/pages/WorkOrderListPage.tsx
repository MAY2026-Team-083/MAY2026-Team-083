import React, { useState } from "react";
import { useWorkOrders } from "../hooks/useWorkOrders";
import { WorkOrderFilterParams } from "../types";
import { WorkOrderFilters } from "../components/WorkOrderFilters";
import { WorkOrderTable } from "../components/WorkOrderTable";
import { Button } from "@/components/ui";

export const WorkOrderListPage: React.FC = () => {
  const [filters, setFilters] = useState<WorkOrderFilterParams>({
    page: 1,
    pageSize: 10,
    sortBy: "deadline",
    sortOrder: "asc",
  });

  const { data, isLoading, isError, error } = useWorkOrders(filters);

  const handleFilterChange = (newFilters: Partial<WorkOrderFilterParams>) => {
    setFilters((prev) => ({ ...prev, ...newFilters, page: 1 }));
  };

  const handleClear = () => {
    setFilters({ page: 1, pageSize: 10, sortBy: "deadline", sortOrder: "asc" });
  };

  const handlePageChange = (newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Work Orders</h1>
          <p className="text-on-surface-variant mt-1">Manage and track all assigned work orders.</p>
        </div>
      </div>

      <WorkOrderFilters
        filters={filters}
        onChange={handleFilterChange}
        onClear={handleClear}
      />

      {isLoading ? (
        <div className="p-12 text-center text-on-surface-variant">Loading work orders...</div>
      ) : isError ? (
        <div className="p-12 text-center text-red-500">
          Error loading work orders: {(error as Error).message}
        </div>
      ) : (
        <>
          <WorkOrderTable workOrders={data?.data || []} />
          
          {data?.meta && data.meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 border-t pt-4">
              <span className="text-sm text-on-surface-variant">
                Showing {((filters.page || 1) - 1) * (filters.pageSize || 10) + 1} to {Math.min((filters.page || 1) * (filters.pageSize || 10), data.meta.totalItems)} of {data.meta.totalItems} entries
              </span>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  disabled={(filters.page || 1) === 1}
                  onClick={() => handlePageChange((filters.page || 1) - 1)}
                >
                  Previous
                </Button>
                <Button 
                  variant="outline" 
                  disabled={(filters.page || 1) >= data.meta.totalPages}
                  onClick={() => handlePageChange((filters.page || 1) + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
