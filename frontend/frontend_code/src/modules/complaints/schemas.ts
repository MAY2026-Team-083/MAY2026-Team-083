import { z } from "zod";
import { ComplaintStatus } from "@/types/enums";

// ─── Length bounds (API docs do not specify limits — see assumptions below) ─

const TITLE_MIN_LENGTH = 5;
const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MIN_LENGTH = 10;
const DESCRIPTION_MAX_LENGTH = 5_000;
const ADDRESS_MAX_LENGTH = 500;
const WARD_MAX_LENGTH = 100;
const DISTRICT_MAX_LENGTH = 100;
const LANDMARK_MAX_LENGTH = 200;
const REMARKS_MAX_LENGTH = 1_000;
const COMMENT_MIN_LENGTH = 1;
const COMMENT_MAX_LENGTH = 2_000;

// ─── Reusable validators ────────────────────────────────────────────────────

/** Enforces non-empty, non-whitespace, alphabetic letter presence, and suppresses excessive repeated characters. */
function meaningfulTextSchema(minLength: number, maxLength: number, fieldLabel: string) {
  return z
    .string({ required_error: `${fieldLabel} is required` })
    .transform((val) => val.trim())
    .refine((val) => val.length > 0, {
      message: `${fieldLabel} cannot contain only whitespace.`,
    })
    .refine((val) => val.length >= minLength, {
      message: `${fieldLabel} must be at least ${minLength} characters.`,
    })
    .refine((val) => val.length <= maxLength, {
      message: `${fieldLabel} must be at most ${maxLength} characters.`,
    })
    .refine((val) => /[a-zA-Z]/.test(val), {
      message: `${fieldLabel} must contain meaningful text with letters.`,
    })
    .refine((val) => !(val.length >= 3 && new Set(val.toLowerCase()).size === 1), {
      message: `Please enter a meaningful ${fieldLabel.toLowerCase()} without repeated characters.`,
    })
    .refine((val) => !/([!@#$%^&*()_+=\-\[\]{}|;:\'",.<>/?\\~`])\1{4,}/.test(val), {
      message: `${fieldLabel} contains excessive repeated symbols.`,
    });
}

/** Trims whitespace, then enforces non-empty min/max length. */
function requiredTrimmedString(minLength: number, maxLength: number, fieldLabel: string) {
  return z
    .string({ required_error: `${fieldLabel} is required` })
    .trim()
    .min(minLength, `${fieldLabel} must be at least ${minLength} characters`)
    .max(maxLength, `${fieldLabel} must be at most ${maxLength} characters`);
}

/** Trims whitespace; blank form values become `undefined`; enforces max length when present. */
function optionalTrimmedString(maxLength: number, fieldLabel: string) {
  return z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z
      .string()
      .trim()
      .max(maxLength, `${fieldLabel} must be at most ${maxLength} characters`)
      .optional(),
  );
}

const latitudeSchema = z
  .number({
    required_error: "Latitude is required",
    invalid_type_error: "Latitude must be a number",
  })
  .min(-90, "Latitude must be between -90 and 90")
  .max(90, "Latitude must be between -90 and 90");

const longitudeSchema = z
  .number({
    required_error: "Longitude is required",
    invalid_type_error: "Longitude must be a number",
  })
  .min(-180, "Longitude must be between -180 and 180")
  .max(180, "Longitude must be between -180 and 180");

/** Matches `categoryId?: number | null` on create/update requests (API allows omission or null). */
const categoryIdSchema = z
  .number({ invalid_type_error: "Category must be a number" })
  .int("Category must be a whole number")
  .positive("Category must be a positive number")
  .nullable()
  .optional();

const issueTypeIdSchema = z
  .number({
    required_error: "Please select a specific issue type.",
    invalid_type_error: "Please select a specific issue type.",
  })
  .int("Please select a specific issue type.")
  .positive("Please select a specific issue type.")
  .optional()
  .nullable();

const isoDateStringSchema = z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
  message: "Must be a valid ISO-8601 date string",
});

const pageSchema = z
  .number({ invalid_type_error: "Page must be a number" })
  .int("Page must be a whole number")
  .min(1, "Page must be at least 1")
  .optional();

/** Mirrors API pagination cap (00-README.md: default 20, max 100). */
const pageSizeSchema = z
  .number({ invalid_type_error: "Page size must be a number" })
  .int("Page size must be a whole number")
  .min(1, "Page size must be at least 1")
  .max(100, "Page size must be at most 100")
  .optional();

function positiveIntIdSchema(fieldLabel: string) {
  return z
    .number({ invalid_type_error: `${fieldLabel} must be a number` })
    .int(`${fieldLabel} must be a whole number`)
    .positive(`${fieldLabel} must be a positive number`);
}

function validateDateRange(
  data: { dateFrom?: string; dateTo?: string },
  ctx: z.RefinementCtx,
): void {
  if (
    data.dateFrom !== undefined &&
    data.dateTo !== undefined &&
    new Date(data.dateFrom) > new Date(data.dateTo)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "dateFrom must not be after dateTo",
      path: ["dateTo"],
    });
  }
}

// ─── Schemas ────────────────────────────────────────────────────────────────

export const complaintLocationSchema = z.object({
  latitude: latitudeSchema,
  longitude: longitudeSchema,
  address: requiredTrimmedString(5, ADDRESS_MAX_LENGTH, "Incident street address"),
  ward: optionalTrimmedString(WARD_MAX_LENGTH, "Ward"),
  district: optionalTrimmedString(DISTRICT_MAX_LENGTH, "District"),
  landmark: optionalTrimmedString(LANDMARK_MAX_LENGTH, "Landmark"),
  isGpsCaptured: z.boolean({
    required_error: "GPS capture flag is required",
    invalid_type_error: "GPS capture flag must be true or false",
  }),
});

export const createComplaintSchema = z.object({
  title: meaningfulTextSchema(TITLE_MIN_LENGTH, TITLE_MAX_LENGTH, "Complaint title"),
  description: meaningfulTextSchema(
    DESCRIPTION_MIN_LENGTH,
    DESCRIPTION_MAX_LENGTH,
    "Complaint description",
  ),
  categoryId: categoryIdSchema,
  issueTypeId: issueTypeIdSchema,
  location: complaintLocationSchema,
});

export const updateComplaintSchema = z.object({
  title: requiredTrimmedString(TITLE_MIN_LENGTH, TITLE_MAX_LENGTH, "Title").optional(),
  description: requiredTrimmedString(
    DESCRIPTION_MIN_LENGTH,
    DESCRIPTION_MAX_LENGTH,
    "Description",
  ).optional(),
  categoryId: categoryIdSchema,
  issueTypeId: categoryIdSchema,
});

export const reopenComplaintSchema = z.object({
  remarks: optionalTrimmedString(REMARKS_MAX_LENGTH, "Remarks"),
});
export interface ComplaintLocationInput {
  latitude: number;
  longitude: number;
  address?: string;
  ward?: string;
  district?: string;
  landmark?: string;
  isGpsCaptured: boolean;
}

export interface CreateComplaintRequest {
  title: string;
  description: string;
  categoryId?: number | null;
  location: ComplaintLocationInput;
}

export interface UpdateComplaintRequest {
  title?: string;
  description?: string;
  categoryId?: number | null;
}

export interface ReopenComplaintRequest {
  remarks?: string | null;
}

export const complaintFilterSchema = z
  .object({
    status: z.nativeEnum(ComplaintStatus, {
      errorMap: () => ({ message: "Status must be a valid complaint status" }),
    }).optional(),
    categoryId: positiveIntIdSchema("Category").optional(),
    departmentId: positiveIntIdSchema("Department").optional(),
    ward: optionalTrimmedString(WARD_MAX_LENGTH, "Ward"),
    dateFrom: isoDateStringSchema.optional(),
    dateTo: isoDateStringSchema.optional(),
    page: pageSchema,
    pageSize: pageSizeSchema,
  })
  .superRefine(validateDateRange);
export type ComplaintFilter = z.infer<typeof complaintFilterSchema>;

/**
 * Validates comment text for evidence with role COMMENT.
 * No request DTO exists in types.ts — shape derived from ComplaintComment.textContent.
 */
export const complaintCommentSchema = z.object({
  textContent: requiredTrimmedString(COMMENT_MIN_LENGTH, COMMENT_MAX_LENGTH, "Comment"),
});

// ─── Inferred types ─────────────────────────────────────────────────────────

export type ComplaintLocationFormValues = z.infer<typeof complaintLocationSchema>;
export type CreateComplaintFormValues = z.infer<typeof createComplaintSchema>;
export type UpdateComplaintFormValues = z.infer<typeof updateComplaintSchema>;
export type ReopenComplaintFormValues = z.infer<typeof reopenComplaintSchema>;
export type ComplaintFilterFormValues = z.infer<typeof complaintFilterSchema>;
export type ComplaintCommentFormValues = z.infer<typeof complaintCommentSchema>;
