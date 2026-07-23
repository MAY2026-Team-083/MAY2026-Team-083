import type { DepartmentOfficer } from "../types";

interface OfficerRosterTableProps {
  officers: DepartmentOfficer[];
}

export function OfficerRosterTable({ officers }: OfficerRosterTableProps) {
  return (
    <div className="overflow-hidden rounded-3xl border border-outline-variant bg-surface-container-low">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-surface-container">
          <tr>
            <th className="px-4 py-3 font-semibold text-on-surface">Officer</th>
            <th className="px-4 py-3 font-semibold text-on-surface">Role</th>
            <th className="px-4 py-3 font-semibold text-on-surface">Focus</th>
            <th className="px-4 py-3 font-semibold text-on-surface">
              Workload
            </th>
            <th className="px-4 py-3 font-semibold text-on-surface">Status</th>
          </tr>
        </thead>
        <tbody>
          {officers.map((officer) => (
            <tr key={officer.id} className="border-t border-outline-variant">
              <td className="px-4 py-3">
                <div className="font-medium text-on-surface">
                  {officer.name}
                </div>
                <div className="text-xs text-on-surface-variant">
                  {officer.email}
                </div>
              </td>
              <td className="px-4 py-3 text-on-surface-variant">
                {officer.role}
              </td>
              <td className="px-4 py-3 text-on-surface-variant">
                {officer.focus}
              </td>
              <td className="px-4 py-3 text-on-surface">
                {officer.workload} active cases
              </td>
              <td className="px-4 py-3">
                <span className="rounded-full bg-primary-container px-3 py-1 text-label-md text-on-primary-container">
                  {officer.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
