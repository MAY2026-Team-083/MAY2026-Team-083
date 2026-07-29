import React from "react";

export interface AlertProps {
  variant?: "info" | "success" | "warning" | "error";
  title?: string;
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
}

const VARIANT_STYLES = {
  info: {
    bg: "bg-blue-50 border-blue-200 text-blue-900",
    icon: "info",
    iconColor: "text-blue-600",
  },
  success: {
    bg: "bg-emerald-50 border-emerald-200 text-emerald-900",
    icon: "check_circle",
    iconColor: "text-emerald-600",
  },
  warning: {
    bg: "bg-amber-50 border-amber-200 text-amber-900",
    icon: "warning",
    iconColor: "text-amber-600",
  },
  error: {
    bg: "bg-red-50 border-red-200 text-red-900",
    icon: "error",
    iconColor: "text-red-600",
  },
};

export const Alert: React.FC<AlertProps> = ({
  variant = "info",
  title,
  children,
  onClose,
  className = "",
}) => {
  const style = VARIANT_STYLES[variant];

  return (
    <div className={`p-4 rounded-xl border flex items-start gap-3 ${style.bg} ${className}`} role="alert">
      <span className={`material-symbols-outlined text-[20px] shrink-0 ${style.iconColor}`}>
        {style.icon}
      </span>
      <div className="flex-1 text-body-sm">
        {title && <p className="font-bold text-title-sm mb-0.5">{title}</p>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md"
          aria-label="Dismiss alert"
        >
          <span className="material-symbols-outlined text-[16px]">close</span>
        </button>
      )}
    </div>
  );
};
