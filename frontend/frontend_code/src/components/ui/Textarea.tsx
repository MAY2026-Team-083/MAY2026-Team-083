import React, { forwardRef } from "react";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, className = "", id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={`w-full p-3 text-body-md bg-surface-container-lowest border rounded-xl text-on-surface transition-all focus:outline-none focus:ring-2 focus:ring-primary ${
            error ? "border-error focus:ring-error" : "border-outline-variant/60 hover:border-outline"
          } ${className}`}
          {...props}
        />
        {error ? (
          <p className="text-[11px] font-semibold text-error flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {error}
          </p>
        ) : helperText ? (
          <p className="text-[11px] text-on-surface-variant">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";
