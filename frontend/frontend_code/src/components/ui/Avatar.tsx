import React from "react";
import { cn } from "@/lib/utils";

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export function Avatar({ name, size = "md", className, ...props }: AvatarProps) {
  const initial = name ? name.charAt(0).toUpperCase() : "?";
  
  const sizeClasses = {
    sm: "w-8 h-8 text-label-md",
    md: "w-10 h-10 text-title-md",
    lg: "w-16 h-16 text-display-sm",
    xl: "w-20 h-20 text-display-md",
  };

  return (
    <div 
      className={cn(
        "rounded-full bg-primary flex items-center justify-center text-on-primary font-bold uppercase shrink-0",
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {initial}
    </div>
  );
}
