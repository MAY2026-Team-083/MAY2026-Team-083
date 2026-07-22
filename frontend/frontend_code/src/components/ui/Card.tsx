import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden", className)}>
      {children}
    </div>
  );
}
