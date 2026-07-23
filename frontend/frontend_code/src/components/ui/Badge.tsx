import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "blue" | "green" | "orange" | "red" | "purple";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-surface-container text-on-surface-variant",
  blue:    "bg-blue-100 text-blue-700",
  green:   "bg-green-100 text-green-700",
  orange:  "bg-orange-100 text-orange-700",
  red:     "bg-red-100 text-red-700",
  purple:  "bg-purple-100 text-purple-700",
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/** Small pill label — used for statuses, priorities, and tags. */
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    />
  );
}
