import type { ReactNode } from "react";

interface PageHeaderProps {
  title:    string;
  subtitle?: string;
  actions?: ReactNode;
}

/** Page title + subtitle on the left, action button(s) on the right — top of every dashboard/list page. */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div>
        <h1 className="text-headline-lg font-bold text-on-surface">{title}</h1>
        {subtitle && <p className="text-body-md text-on-surface-variant mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}
