import React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, disabled, ...props }, ref) => {
    
    const variants = {
      primary: "bg-primary text-on-primary hover:bg-primary/90",
      secondary: "bg-surface-container-high text-on-surface hover:bg-surface-container",
      outline: "border border-outline-variant text-on-surface hover:bg-surface-container-lowest",
      ghost: "text-on-surface hover:bg-surface-container-lowest",
      danger: "bg-error text-on-error hover:bg-error/90",
    };

    const sizes = {
      sm: "h-8 px-3 text-label-sm",
      md: "h-10 px-4 py-2 text-label-md",
      lg: "h-12 px-8 text-title-sm",
      icon: "h-10 w-10 flex items-center justify-center p-0",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:pointer-events-none",
          variants[variant],
          sizes[size],
          className
        )}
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
