import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

/** Styled base text/date input — pair with a <label> in the parent form. */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "w-full bg-surface-container-low border border-outline-variant rounded-DEFAULT py-2.5 px-3 text-body-sm text-on-surface focus:ring-2 focus:ring-primary focus:outline-none",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";
