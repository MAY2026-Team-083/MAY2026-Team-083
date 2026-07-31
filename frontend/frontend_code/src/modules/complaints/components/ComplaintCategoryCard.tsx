export interface CategoryOption {
  id: number;
  title: string;
  description: string;
  icon: string;
  iconBg: string;
  iconColor: string;
}

export const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    id: 2,
    title: "Waste Management",
    description: "Garbage collection, illegal dumping, overflowing bins.",
    icon: "delete",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
  },
  {
    id: 1,
    title: "Roads & Footpaths",
    description: "Potholes, broken pavement, street signs, obstructions.",
    icon: "view_kanban",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
  },
  {
    id: 3,
    title: "Water & Sewerage",
    description: "Leaking pipes, no water supply, open drains.",
    icon: "water_drop",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
  },
  {
    id: 4,
    title: "Electricity & Lights",
    description: "Street light failure, hanging wires, power cuts.",
    icon: "bolt",
    iconBg: "bg-blue-50",
    iconColor: "text-blue-600",
  },
];

interface ComplaintCategoryCardProps {
  category: CategoryOption;
  selected: boolean;
  onSelect: (categoryId: number) => void;
}

export function ComplaintCategoryCard({ category, selected, onSelect }: ComplaintCategoryCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(category.id)}
      className={`p-5 rounded-2xl border text-left transition-all flex items-start gap-4 ${
        selected
          ? "border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20 shadow-md"
          : "border-outline-variant/60 bg-surface hover:border-blue-300 hover:bg-surface-container-low"
      }`}
    >
      <div className={`w-12 h-12 rounded-xl ${category.iconBg} ${category.iconColor} flex items-center justify-center shrink-0`}>
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          {category.icon}
        </span>
      </div>
      <div>
        <h4 className="text-title-sm font-bold text-on-surface leading-tight">
          {category.title}
        </h4>
        <p className="text-body-sm text-on-surface-variant mt-1 leading-snug">
          {category.description}
        </p>
      </div>
    </button>
  );
}
