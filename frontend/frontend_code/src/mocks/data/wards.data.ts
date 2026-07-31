/**
 * Canonical municipality ward list.
 *
 * These ward values are derived from existing complaint mock data
 * (complaints.data.ts) and are the single source of truth for ward
 * dropdowns across all registration and filtering components.
 *
 * Do NOT duplicate this list in individual components.
 * Do NOT add wards that do not exist in the repository data.
 */
export const MUNICIPAL_WARDS = [
  "Ward 4",
  "Ward 9",
  "Ward 12",
  "Ward 14",
  "Ward 42",
] as const;

export type MunicipalWard = (typeof MUNICIPAL_WARDS)[number];

/**
 * Extended ward list for Execution Provider operating-ward selection.
 * Includes an "All Municipal Wards" option as the first entry.
 */
export const OPERATING_WARDS = [
  "All Municipal Wards",
  ...MUNICIPAL_WARDS,
] as const;

export type OperatingWard = (typeof OPERATING_WARDS)[number];
