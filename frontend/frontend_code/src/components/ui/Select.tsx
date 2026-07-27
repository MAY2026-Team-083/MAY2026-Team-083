import { forwardRef, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SelectProps
  extends SelectHTMLAttributes<HTMLSelectElement> {}

/** Styled native select with a trailing chevron — pair with a <label> in the parent form. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          "w-full appearance-none bg-surface-container-low border border-outline-variant rounded-DEFAULT py-2.5 pl-3 pr-9 text-body-sm text-on-surface focus:ring-2 focus:ring-primary focus:outline-none cursor-pointer",
          className
        )}
        {...props}
      >
        {children}
      </select>

      <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-outline text-[18px]">
        expand_more
      </span>
    </div>
  )
);

Select.displayName = "Select";