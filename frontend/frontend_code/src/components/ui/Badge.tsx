import React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "outline" | "danger" | "success";
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  const variants = {
    default: "bg-primary-container text-on-primary-container border-transparent",
    secondary: "bg-surface-container-high text-on-surface border-transparent",
    outline: "text-on-surface border-outline-variant",
    danger: "bg-error-container text-on-error-container border-transparent",
    success: "bg-green-100 text-green-800 border-transparent", // Fallback for success if not in theme
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-label-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-primary",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
