import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { useCreateDepartment } from "../hooks/useDepartments";

const DEPARTMENT_ICONS = [
  { id: "build", icon: "build", label: "Maintenance" },
  { id: "water_drop", icon: "water_drop", label: "Water" },
  { id: "bolt", icon: "bolt", label: "Electricity" },
  { id: "delete", icon: "delete", label: "Sanitation" },
  { id: "directions_bus", icon: "directions_bus", label: "Transport" },
  { id: "park", icon: "park", label: "Parks" },
  { id: "security", icon: "security", label: "Security" },
  { id: "add_box", icon: "add_box", label: "Medical" },
];

export function CreateEditDepartmentPage() {
  const navigate = useNavigate();
  const createDepartment = useCreateDepartment();

  // Form State
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("build");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createDepartment.mutate(
      {
        departmentName: name,
        description,
        email,
        contactNumber: phone,
        name,
        code: name.slice(0, 4).toUpperCase(),
        jurisdiction: "City Wide",
        head: "N/A",
        color: "#2563eb",
      },
      {
        onSuccess: () => {
          navigate("/departments");
        },
      },
    );
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* ── Breadcrumbs ────────────────────────────────────────────────────── */}
      <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant/70" aria-label="Breadcrumb">
        <button type="button" onClick={() => navigate("/dashboard")} className="hover:text-primary transition-colors">
          Portal
        </button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <button type="button" onClick={() => navigate("/departments")} className="hover:text-primary transition-colors">
          Departments
        </button>
        <span className="material-symbols-outlined text-[14px]">chevron_right</span>
        <span className="text-primary font-bold">Create New</span>
      </nav>

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
          Create Department
        </h1>
      </div>

      {/* ── Main Form Card ────────────────────────────────────────────────── */}
      <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {/* Department Name */}
          <div className="space-y-2">
            <label htmlFor="dept-name" className="text-body-sm font-bold text-on-surface block">
              Department Name
            </label>
            <input
              id="dept-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Waste Management"
              className="w-full px-4 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label htmlFor="dept-desc" className="text-body-sm font-bold text-on-surface block">
              Description
            </label>
            <textarea
              id="dept-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe the department's responsibilities..."
              className="w-full p-4 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none shadow-sm"
            />
          </div>

          {/* Contact Email & Phone Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="dept-email" className="text-body-sm font-bold text-on-surface block">
                Contact Email
              </label>
              <input
                id="dept-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dept@city.gov"
                className="w-full px-4 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="dept-phone" className="text-body-sm font-bold text-on-surface block">
                Contact Phone
              </label>
              <input
                id="dept-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-4 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary shadow-sm"
              />
            </div>
          </div>

          {/* Department Icon Picker */}
          <div className="space-y-3">
            <label className="text-body-sm font-bold text-on-surface block">
              Department Icon
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {DEPARTMENT_ICONS.map((item) => {
                const isSelected = selectedIcon === item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIcon(item.icon)}
                    className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center transition-all ${
                      isSelected
                        ? "border-blue-600 bg-blue-50 text-blue-600 shadow-sm"
                        : "border-outline-variant/60 bg-surface-container-lowest text-on-surface-variant hover:border-blue-400"
                    }`}
                    aria-label={item.label}
                    aria-pressed={isSelected}
                  >
                    <span className="material-symbols-outlined text-[24px]">{item.icon}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-outline-variant/30">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => navigate("/departments")}
              className="h-11 px-6 rounded-xl border-outline-variant/70 font-bold text-on-surface hover:bg-surface-container-low"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={createDepartment.isPending}
              className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md"
            >
              Save Department
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateEditDepartmentPage;
