/** Returns number of days remaining until deadline (negative = overdue) */
export function daysUntil(isoDate: string): number {
  const diff = new Date(isoDate).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function isOverdue(isoDate: string): boolean {
  return daysUntil(isoDate) < 0;
}

/** "3 days ago", "just now", "in 2 days" */
export function formatRelative(isoDate: string): string {
  const days = daysUntil(isoDate);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 0) return `In ${days} days`;
  return `${Math.abs(days)} days ago`;
}
