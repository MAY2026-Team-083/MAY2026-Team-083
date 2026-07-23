import { Card } from "@/components/ui/Card";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}

export function SectionCard({ title, description, children, className, action }: SectionCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <div className="p-6 border-b border-outline-variant flex justify-between items-center">
        <div>
          <h2 className="text-title-lg font-bold text-on-surface">{title}</h2>
          {description && <p className="text-body-sm text-on-surface-variant mt-1">{description}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="p-6 flex-1">
        {children}
      </div>
    </Card>
  );
}
