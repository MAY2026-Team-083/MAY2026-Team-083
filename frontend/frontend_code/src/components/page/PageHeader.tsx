import { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
      <div>
        <h1 className="text-display font-bold text-on-surface">{title}</h1>
        {description && <p className="text-body-md text-on-surface-variant mt-1">{description}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
