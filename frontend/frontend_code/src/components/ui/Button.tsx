import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:   "bg-primary text-on-primary shadow-card hover:shadow-hover hover:-translate-y-0.5",
  secondary: "bg-secondary-container text-on-secondary-container hover:bg-surface-container-high",
  outline:   "border border-outline-variant text-on-surface hover:bg-surface-container-low",
  ghost:     "text-primary hover:bg-surface-container-low",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

/** Base action button — icon + label, used for quick actions across all role dashboards. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", className, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center gap-2 px-4 py-2.5 rounded-DEFAULT text-body-sm font-semibold transition-all duration-150 ease-in-out active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
