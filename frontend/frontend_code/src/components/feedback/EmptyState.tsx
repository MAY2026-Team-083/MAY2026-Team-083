import type { ReactNode } from "react";

interface EmptyStateProps {
  icon?:        string; // Material Symbol name
  title:        string;
  description?: string;
  action?:      ReactNode;
}

export function EmptyState({ icon = "inbox", title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6">
      <span className="material-symbols-outlined text-4xl text-outline mb-3">{icon}</span>
      <p className="text-body-md font-semibold text-on-surface">{title}</p>
      {description && <p className="text-body-sm text-on-surface-variant mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
