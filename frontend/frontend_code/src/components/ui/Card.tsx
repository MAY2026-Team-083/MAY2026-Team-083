import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------
 * Card visual variants
 * ----------------------------------------------------------------------- */
export type CardVariant = "default" | "profile";

const VARIANT_CLASSES: Record<CardVariant, string> = {
  // Existing baseline used across the app (dev)
  default:
    "bg-surface-container-lowest border border-outline-variant rounded-md shadow-card",

  // New visual style required by the profile‑notifications UI (feature)
  profile:
    "bg-surface rounded-xl border border-outline-variant shadow-sm overflow-hidden",
};

/* -------------------------------------------------------------------------
 * Props – keep the generic HTMLAttributes from dev and add explicit children
 * ----------------------------------------------------------------------- */
export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Visual variant of the card. Defaults to the baseline “default” style. */
  variant?: CardVariant;

  /** Content rendered inside the card. */
  children?: ReactNode;
}

/**
 * Unified Card component.
 *
 * - `variant="default"` (or omitted) renders the original dev styling.
 * - `variant="profile"` renders the style introduced by the feature branch.
 * - All other HTML attributes (id, onClick, style, etc.) are still supported.
 */
export function Card({
  className,
  variant = "default",
  children,
  ...rest
}: CardProps) {
  return (
    <div className={cn(VARIANT_CLASSES[variant], className)} {...rest}>
      {children}
    </div>
  );
}