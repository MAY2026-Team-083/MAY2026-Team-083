/**
 * Shared Phone Number Validation & Formatting Utility for CivicSaathi
 *
 * Supports international formats:
 * - 9876543210
 * - +919876543210
 * - +91 98765 43210
 * - +91-98765-43210
 * - 98765 43210
 *
 * E.164 Standard: Total digit count must be between 10 and 15 digits.
 */

/** Removes all non-digit characters except leading '+' */
export function normalizePhoneNumber(phone: string | undefined | null): string {
  if (!phone) return "";
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return hasPlus ? `+${digits}` : digits;
}

/** Formats an Indian / International 10-digit number to clean UI format "+91 98765 43210" */
export function formatPhoneNumber(phone: string | undefined | null): string {
  if (!phone) return "";
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");

  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    const raw = digits.slice(2);
    return `+91 ${raw.slice(0, 5)} ${raw.slice(5)}`;
  }
  return trimmed;
}

/**
 * Validates whether a phone string contains a valid phone number.
 * Accepts digits, spaces, hyphens, and leading '+'.
 * Stripped digits count must be between 10 and 15 digits (E.164 standard).
 */
export function isValidPhoneNumber(phone: string | undefined | null): boolean {
  if (!phone || phone.trim() === "") return true; // Optional field allows empty
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}
