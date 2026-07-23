import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FilterBarProps {
  children: ReactNode;
  className?: string;
}

export function FilterBar({ children, className }: FilterBarProps) {
  return (
    <div className={cn("flex flex-wrap gap-4 items-center bg-surface p-4 rounded-xl border border-outline-variant shadow-sm mb-6", className)}>
      {children}
    </div>
  );
}
