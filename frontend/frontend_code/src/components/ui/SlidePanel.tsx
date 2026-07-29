import React, { useEffect } from "react";
import { Button } from "./Button";

export interface SlidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  width?: "md" | "lg" | "xl";
}

const WIDTH_CLASSES = {
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
};

export const SlidePanel: React.FC<SlidePanelProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = "lg",
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    if (isOpen) document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className={`w-screen ${WIDTH_CLASSES[width]} bg-surface border-l border-outline-variant/40 shadow-2xl flex flex-col`}>
          {/* Header */}
          {title && (
            <div className="p-6 border-b border-outline-variant/30 flex items-center justify-between">
              <div>
                <h2 className="text-title-lg font-extrabold text-on-surface">{title}</h2>
                {subtitle && <p className="text-body-sm text-on-surface-variant mt-0.5">{subtitle}</p>}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="p-1 rounded-full text-on-surface-variant hover:text-on-surface"
                aria-label="Close panel"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </Button>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 p-6 overflow-y-auto">{children}</div>

          {/* Footer */}
          {footer && (
            <div className="p-4 bg-surface-container-lowest border-t border-outline-variant/30 flex items-center justify-end gap-3">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
