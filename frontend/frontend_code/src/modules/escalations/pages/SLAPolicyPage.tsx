import { useState } from "react";
import { useSlaPolicies, useCreateSlaPolicy, useDeleteSlaPolicy } from "../hooks/useEscalations";

export function SLAPolicyPage() {
  const { data: apiPolicies = [], isLoading } = useSlaPolicies();
  const createPolicyMutation = useCreateSlaPolicy();
  const deletePolicyMutation = useDeleteSlaPolicy();

  const [isAddingPolicy, setIsAddingPolicy] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [newThreshold, setNewThreshold] = useState("7");

  const handleDelete = (id: string) => {
    if (window.confirm("Delete this SLA policy?")) {
      deletePolicyMutation.mutate(id);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    createPolicyMutation.mutate(
      {
        category: newCategory,
        thresholdDays: Number(newThreshold),
        recurrenceCount: 3,
        recurrenceWindowDays: 90,
        department: "Public Works",
      },
      {
        onSuccess: () => {
          setIsAddingPolicy(false);
          setNewCategory("");
        },
      },
    );
  };

  const handleExport = () => {
    const csvContent = "data:text/csv;charset=utf-8," +
      "ID,Category,ThresholdDays,RecurrenceCount,RecurrenceWindowDays,CreatedBy,Department\n" +
      apiPolicies.map((p) => `${p.id},${p.category},${p.thresholdDays},${p.recurrenceCount},${p.recurrenceWindowDays},${p.createdBy},${p.department}`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "sla_policies_export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            SLA Policies
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Manage escalation rules and resolution targets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddingPolicy(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md transition-all shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          Add Policy
        </button>
      </div>

      {/* ── Add Policy Form Modal ────────────────────────────────────────── */}
      {isAddingPolicy && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Add New SLA Policy</h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="e.g. Traffic Signal Repair"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Threshold (Days)</label>
                <input
                  type="number"
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingPolicy(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPolicyMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md"
                >
                  {createPolicyMutation.isPending ? "Saving..." : "Save Policy"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Information Banner ──────────────────────────────────────────────── */}
      <div className="relative rounded-2xl bg-blue-600 text-white p-5 overflow-hidden shadow-md">
        <div className="absolute right-4 bottom-0 opacity-10 pointer-events-none">
          <span className="material-symbols-outlined text-[100px]">verified_user</span>
        </div>
        <div className="flex items-start gap-3 relative z-10">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 mt-0.5">
            <span className="material-symbols-outlined text-white text-[18px]">info</span>
          </div>
          <div>
            <p className="text-sm font-extrabold mb-1">SLA Policies Logic</p>
            <p className="text-sm text-blue-100 leading-relaxed">
              SLA Policies define resolution deadlines per complaint category. Breached complaints
              auto-escalate to senior department heads. Chronic issues are flagged based on
              recurrence patterns within defined windows.
            </p>
          </div>
        </div>
      </div>

      {/* ── Policies Table ──────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400 text-sm">Loading SLA policies...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Threshold Days</th>
                  <th className="px-6 py-4">Recurrence Count</th>
                  <th className="px-6 py-4">Recurrence Window</th>
                  <th className="px-6 py-4">Created By</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {apiPolicies.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-sm text-gray-400">
                      No SLA policies defined yet.
                    </td>
                  </tr>
                ) : (
                  apiPolicies.map((policy) => (
                    <tr key={policy.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                          <span className="font-medium text-on-surface">{policy.category}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {policy.thresholdDays} day{policy.thresholdDays !== 1 ? "s" : ""}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {policy.recurrenceCount} occurrence{policy.recurrenceCount !== 1 ? "s" : ""}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {policy.recurrenceWindowDays} days
                      </td>
                      <td className="px-6 py-4 text-gray-600">{policy.createdBy}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(policy.id)}
                          className="text-red-500 font-bold text-xs hover:underline transition-colors"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Export Footer ────────────────────────────────────────────────────── */}
      <div className="flex justify-start">
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold shadow-md transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">download</span>
          Export Data
        </button>
      </div>
    </div>
  );
}
