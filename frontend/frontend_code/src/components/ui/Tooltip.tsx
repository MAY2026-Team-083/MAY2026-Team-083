import React, { useState } from "react";

export interface TooltipProps {
  content: string;
  children: React.ReactNode;
  position?: "top" | "bottom" | "left" | "right";
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  children,
  position = "top",
}) => {
  const [isVisible, setIsVisible] = useState(false);

  const POSITIONS = {
    top: "-top-8 left-1/2 -translate-x-1/2",
    bottom: "-bottom-8 left-1/2 -translate-x-1/2",
    left: "-left-8 top-1/2 -translate-y-1/2",
    right: "-right-8 top-1/2 -translate-y-1/2",
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div
          className={`absolute ${POSITIONS[position]} z-50 px-2 py-1 bg-on-surface text-surface text-[10px] font-bold rounded shadow-md whitespace-nowrap pointer-events-none transition-opacity`}
        >
          {content}
        </div>
      )}
    </div>
  );
};
