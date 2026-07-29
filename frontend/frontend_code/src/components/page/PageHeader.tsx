import { ReactNode } from "react";
import { Link } from "react-router-dom";

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: ReactNode;
}

/** Page title + subtitle + breadcrumbs on the left, action button(s) on the right. */
export function PageHeader({ title, subtitle, breadcrumbs, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
      <div className="space-y-1">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav className="flex items-center gap-1.5 text-xs text-on-surface-variant font-medium mb-1">
            {breadcrumbs.map((item, index) => (
              <span key={index} className="flex items-center gap-1.5">
                {index > 0 && <span className="material-symbols-outlined text-[14px]">chevron_right</span>}
                {item.to ? (
                  <Link to={item.to} className="hover:text-primary transition-colors font-bold">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-on-surface font-semibold">{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-headline-lg font-bold text-on-surface">{title}</h1>
        {subtitle && <p className="text-body-md text-on-surface-variant mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}
