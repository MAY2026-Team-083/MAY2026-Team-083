import React, {
  forwardRef,
  type InputHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------
 * Props – generic HTMLInputAttributes plus optional `error` flag.
 * ----------------------------------------------------------------------- */
export interface InputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  /** When true, the input shows error styling (red border & ring). */
  error?: boolean;
}

/**
 * Unified Input component.
 *
 * - Uses the richer Tailwind styling introduced by the feature branch.
 * - Adds optional `error` handling.
 * - Remains fully compatible with the original generic input usage.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-md border border-outline-variant bg-surface-container-lowest px-3 py-2 text-body-md text-on-surface file:border-0 file:bg-transparent file:text-label-sm file:font-medium placeholder:text-on-surface-variant/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-error focus-visible:ring-error",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";