import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = { sm: "w-4 h-4 border-2", md: "w-6 h-6 border-2", lg: "w-10 h-10 border-[3px]" };

export function LoadingSpinner({ size = "md", className }: LoadingSpinnerProps) {
  return (
    <div className="flex items-center justify-center py-6">
      <div
        className={cn(
          "rounded-full border-outline-variant border-t-primary animate-spin",
          SIZE_CLASSES[size],
          className
        )}
        role="status"
        aria-label="Loading"
      />
    </div>
  );
}
