import React, { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

export function Dropdown({
  trigger,
  children,
  className,
}: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <div onClick={() => setIsOpen(!isOpen)} className="cursor-pointer">
        {trigger}
      </div>

      {isOpen && (
        <div
          className={cn(
            "absolute right-0 z-50 mt-2 w-56 origin-top-right rounded-md bg-surface border border-outline-variant shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none",
            className
          )}
          onClick={() => setIsOpen(false)} // Close on item click
        >
          <div className="py-1">{children}</div>
        </div>
      )}
    </div>
  );
}

export function DropdownItem({
  children,
  onClick,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "cursor-pointer block px-4 py-2 text-body-sm text-on-surface hover:bg-surface-container-high hover:text-on-surface",
        className
      )}
    >
      {children}
    </div>
  );
}
