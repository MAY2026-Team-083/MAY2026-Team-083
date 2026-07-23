import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Base surface card — white container with border + rounded corners, used everywhere. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-surface-container-lowest border border-outline-variant rounded-md shadow-card",
        className
      )}
      {...props}
    />
  );
}
