/**
 * Canonical municipality ward list for CivicSaathi.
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
 */
export const OPERATING_WARDS = [
  "All Municipal Wards",
  ...MUNICIPAL_WARDS,
] as const;

export type OperatingWard = (typeof OPERATING_WARDS)[number];
