import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merges Tailwind classes safely — use everywhere instead of template literals */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format ISO date string to "Jul 20, 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "N/A";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

/** Format ISO date string to "Jul 20, 2026 at 6:30 PM" */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "N/A";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

/** "CS-2026-000501" → truncate to "CS-000501" for compact display */
export function shortDocketNo(docketNumber: string): string {
  const parts = docketNumber.split("-");
  return parts.length >= 3 ? `${parts[0]}-${parts[parts.length - 1]}` : docketNumber;
}

/** Truncate text to maxLength with ellipsis */
export function truncate(text: string, maxLength: number): string {
  return text.length > maxLength ? text.slice(0, maxLength) + "…" : text;
}

/** Relative time — ISO string → "15 mins ago" / "3 hours ago" / "2 days ago" */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "N/A";
  const date = new Date(iso);
  if (isNaN(date.getTime())) return "N/A";
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1)   return "just now";
  if (minutes < 60)  return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)    return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7)      return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(iso);
}

/** Get initials from full name — "Rahul Singh" → "RS" */
export function getInitials(fullName: string): string {
  return fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
}
