import React, { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------
 * 1️⃣ Legacy tone support (dev)
 * ----------------------------------------------------------------------- */
export type BadgeTone = "neutral" | "blue" | "green" | "orange" | "red" | "purple";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-surface-container text-on-surface-variant",
  blue:    "bg-blue-100 text-blue-700",
  green:   "bg-green-100 text-green-700",
  orange:  "bg-orange-100 text-orange-700",
  red:     "bg-red-100 text-red-700",
  purple:  "bg-purple-100 text-purple-700",
};

/* -------------------------------------------------------------------------
 * 2️⃣ New variant support (feature)
 * ----------------------------------------------------------------------- */
export type BadgeVariant =
  | "default"
  | "secondary"
  | "outline"
  | "danger"
  | "success";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default:   "bg-primary-container text-on-primary-container border-transparent",
  secondary: "bg-surface-container-high text-on-surface border-transparent",
  outline:   "text-on-surface border-outline-variant",
  danger:    "bg-error-container text-on-error-container border-transparent",
  success:   "bg-green-100 text-green-800 border-transparent", // fallback if theme missing
};

/* -------------------------------------------------------------------------
 * 3️⃣ Unified props – callers may use *either* `tone` or `variant`.
 * ----------------------------------------------------------------------- */
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** Legacy colour‑tone (used throughout the existing UI). */
  tone?: BadgeTone;
  /** New visual variant (added for profile/notifications UI). */
  variant?: BadgeVariant;
}

/**
 * Small pill / label component.
 *
 * - If a `variant` is supplied (or the default `"default"` is explicitly set),
 *   the component renders using the newer variant styling.
 * - Otherwise it falls back to the legacy `tone` styling.
 *
 * This retains backward compatibility while exposing the new UI options.
 */
export function Badge({
  tone = "neutral",
  variant = "default",
  className,
  ...props
}: BadgeProps) {
  // Decide which styling system to use.
  const useVariant = !!props["data-variant"] || variant !== "default";

  // Base class differs between the two designs.
  const baseClass = useVariant
    ? "inline-flex items-center rounded-md border px-2 py-0.5 text-label-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
    : "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide";

  const styleClass = useVariant
    ? VARIANT_CLASSES[variant as BadgeVariant]
    : TONE_CLASSES[tone as BadgeTone];

  return (
    <span className={cn(baseClass, styleClass, className)} {...props} />
  );
}