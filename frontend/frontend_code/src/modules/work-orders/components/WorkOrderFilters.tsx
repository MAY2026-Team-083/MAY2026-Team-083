import React from "react";
import { Input, Select, Button } from "@/components/ui";
import { PriorityLevel, WorkStatus } from "@/types/enums";

import type { WorkOrderFilterParams } from "../types";

interface Props {
  filters: WorkOrderFilterParams;
  onChange: (filters: Partial<WorkOrderFilterParams>) => void;
  onClear: () => void;
}

export const WorkOrderFilters: React.FC<Props> = ({
  filters,
  onChange,
  onClear,
}) => {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row">
      <Input
        placeholder="Search by ID or Title..."
        value={filters.search ?? ""}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          onChange({ search: e.target.value })
        }
        className="flex-1"
      />

      <Select
        value={filters.status ?? ""}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
          onChange({
            status: e.target.value
              ? (e.target.value as WorkStatus)
              : undefined,
          })
        }
        className="w-full md:w-48"
      >
        <option value="">All Statuses</option>

        {Object.values(WorkStatus).map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </Select>

      <Select
        value={filters.priority ?? ""}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
          onChange({
            priority: e.target.value
              ? (e.target.value as PriorityLevel)
              : undefined,
          })
        }
        className="w-full md:w-48"
      >
        <option value="">All Priorities</option>

        {Object.values(PriorityLevel).map((priority) => (
          <option key={priority} value={priority}>
            {priority}
          </option>
        ))}
      </Select>

      <Button variant="outline" onClick={onClear}>
        Clear
      </Button>
    </div>
  );
};