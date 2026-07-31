import React from "react";

export interface ProgressBarProps {
  value: number; // 0 to 100
  max?: number;
  color?: string;
  size?: "sm" | "md" | "lg";
  label?: string;
  showValue?: boolean;
}

const HEIGHTS = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-4",
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  color = "bg-primary",
  size = "md",
  label,
  showValue = false,
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className="w-full space-y-1">
      {(label || showValue) && (
        <div className="flex justify-between text-[11px] font-bold text-on-surface-variant">
          {label && <span>{label}</span>}
          {showValue && <span>{Math.round(percentage)}%</span>}
        </div>
      )}
      <div className={`w-full bg-surface-container-high rounded-full overflow-hidden ${HEIGHTS[size]}`}>
        <div
          className={`${color} ${HEIGHTS[size]} transition-all duration-300 rounded-full`}
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        />
      </div>
    </div>
  );
};
