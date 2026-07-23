import React, {
  forwardRef,
  type ButtonHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------
 * 1️⃣ Legacy variant set (dev)
 * ----------------------------------------------------------------------- */
export type LegacyButtonVariant = "primary" | "secondary" | "ghost" | "outline";

const LEGACY_VARIANT_CLASSES: Record<LegacyButtonVariant, string> = {
  primary:   "bg-primary text-on-primary shadow-card hover:shadow-hover hover:-translate-y-0.5",
  secondary: "bg-secondary-container text-on-secondary-container hover:bg-surface-container-high",
  outline:   "border border-outline-variant text-on-surface hover:bg-surface-container-low",
  ghost:     "text-primary hover:bg-surface-container-low",
};

/* -------------------------------------------------------------------------
 * 2️⃣ Extended variant set (feature)
 * ----------------------------------------------------------------------- */
export type ExtendedButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger";

const EXTENDED_VARIANT_CLASSES: Record<ExtendedButtonVariant, string> = {
  primary:   "bg-primary text-on-primary hover:bg-primary/90",
  secondary: "bg-surface-container-high text-on-surface hover:bg-surface-container",
  outline:   "border border-outline-variant text-on-surface hover:bg-surface-container-lowest",
  ghost:     "text-on-surface hover:bg-surface-container-lowest",
  danger:    "bg-error text-on-error hover:bg-error/90",
};

/* -------------------------------------------------------------------------
 * 3️⃣ Size helpers (feature)
 * ----------------------------------------------------------------------- */
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm:   "h-8 px-3 text-label-sm",
  md:   "h-10 px-4 py-2 text-label-md",
  lg:   "h-12 px-8 text-title-sm",
  icon: "h-10 w-10 flex items-center justify-center p-0",
};

/* -------------------------------------------------------------------------
 * 4️⃣ Unified props – retains the original dev API while adding the new
 *    additions from the feature branch.
 * ----------------------------------------------------------------------- */
export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual variant – includes legacy values plus the new “danger”. */
  variant?: ExtendedButtonVariant;
  /** Size of the button – defaults to “md”. */
  size?: ButtonSize;
  /** Show a loading spinner and disable the button. */
  isLoading?: boolean;
}

/**
 * Unified Button component.
 *
 * - If `size` is provided, the component uses the new layout (rounded‑md,
 *   focus ring, etc.) and the full set of variant classes.
 * - If no `size` is supplied, we fall back to the legacy style (gap‑2,
 *   rounded‑DEFAULT, etc.) to keep existing UI untouched.
 * - The `isLoading` prop adds a spinner and disables the button.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size,
      isLoading,
      className,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const usingExtended = Boolean(size) || isLoading !== undefined;

    // --------------------------------------------------------------------
    // 5️⃣ Determine class set based on which style system we are using.
    // --------------------------------------------------------------------
    const baseLegacyClass =
      "inline-flex items-center gap-2 px-4 py-2.5 rounded-DEFAULT text-body-sm font-semibold transition-all duration-150 ease-in-out active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";

    const baseExtendedClass =
      "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:pointer-events-none";

    const variantClass = usingExtended
      ? EXTENDED_VARIANT_CLASSES[variant as ExtendedButtonVariant]
      : LEGACY_VARIANT_CLASSES[variant as LegacyButtonVariant];

    const sizeClass = usingExtended && size ? SIZE_CLASSES[size] : "";

    const finalClassName = cn(
      usingExtended ? baseExtendedClass : baseLegacyClass,
      variantClass,
      sizeClass,
      className
    );

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={finalClassName}
        {...props}
      >
        {isLoading ? (
          <span className="mr-2 h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin flex-shrink-0" />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";