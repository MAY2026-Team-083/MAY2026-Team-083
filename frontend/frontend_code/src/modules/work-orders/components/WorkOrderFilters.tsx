import React from "react";
import { Input, Select, Button } from "@/components/ui";
import { WorkStatus, Priority } from "@/types/enums";
import { WorkOrderFilterParams } from "../types";

interface Props {
  filters: WorkOrderFilterParams;
  onChange: (filters: Partial<WorkOrderFilterParams>) => void;
  onClear: () => void;
}

export const WorkOrderFilters: React.FC<Props> = ({ filters, onChange, onClear }) => {
  return (
    <div className="flex flex-col md:flex-row gap-4 mb-6">
      <Input
        placeholder="Search by ID or Title..."
        value={filters.search || ""}
        onChange={(e) => onChange({ search: e.target.value })}
        className="flex-1"
      />
      
      <Select
        value={filters.status || ""}
        onChange={(e) => onChange({ status: e.target.value as WorkStatus || undefined })}
        className="w-full md:w-48"
      >
        <option value="">All Statuses</option>
        {Object.values(WorkStatus).map((status) => (
          <option key={status} value={status}>{status}</option>
        ))}
      </Select>
      
      <Select
        value={filters.priority || ""}
        onChange={(e) => onChange({ priority: e.target.value as Priority || undefined })}
        className="w-full md:w-48"
      >
        <option value="">All Priorities</option>
        {Object.values(Priority).map((priority) => (
          <option key={priority} value={priority}>{priority}</option>
        ))}
      </Select>
      
      <Button variant="outline" onClick={onClear}>Clear</Button>
    </div>
  );
};
