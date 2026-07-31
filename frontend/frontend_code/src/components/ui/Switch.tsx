/**
 * Switch (Toggle) component.
 *
 * Accessible, keyboard-navigable toggle switch.
 * Uses role="switch" and aria-checked for screen-reader support.
 */

import { cn } from "@/lib/utils";

export interface SwitchProps {
  /** Unique ID — required for label association. */
  id: string;
  /** Whether the switch is checked/on. */
  checked: boolean;
  /** Called when the user toggles the switch. */
  onChange: (checked: boolean) => void;
  /** Disabled state. */
  disabled?: boolean;
  /** Additional class for the outer track element. */
  className?: string;
}

export function Switch({ id, checked, onChange, disabled = false, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent",
        "transition-colors duration-200 ease-in-out",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-outline-variant",
        className
      )}
    >
      <span className="sr-only">{checked ? "On" : "Off"}</span>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md ring-0",
          "transition-transform duration-200 ease-in-out",
          checked ? "translate-x-5" : "translate-x-0"
        )}
      />
    </button>
  );
}
