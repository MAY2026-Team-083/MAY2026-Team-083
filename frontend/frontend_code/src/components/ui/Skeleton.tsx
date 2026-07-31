import React from "react";

export interface SkeletonProps {
  className?: string;
  variant?: "text" | "circular" | "rectangular";
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = "",
  variant = "rectangular",
  width,
  height,
}) => {
  const VARIANT_CLASSES = {
    text: "rounded-md h-4 w-full",
    circular: "rounded-full w-10 h-10",
    rectangular: "rounded-xl h-24 w-full",
  };

  return (
    <div
      className={`bg-surface-container-high animate-pulse ${VARIANT_CLASSES[variant]} ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
};
