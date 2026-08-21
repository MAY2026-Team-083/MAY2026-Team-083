import { z } from "zod";
import { isValidPhoneNumber } from "@/lib/phoneValidation";
import type { UpdateProfileRequest, ChangePasswordRequest } from "./types";

export const updateProfileSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters").optional(),
  phoneNumber: z
    .string()
    .optional()
    .refine((val) => isValidPhoneNumber(val), {
      message: "Invalid phone number format (minimum 10 digits)",
    }),
  address: z.string().optional(),
  ward: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  designation: z.string().optional(),
}) satisfies z.ZodType<UpdateProfileRequest>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "New password must be at least 8 characters"),
    confirmPassword: z.string().min(8, "Confirm password must be at least 8 characters"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  }) satisfies z.ZodType<ChangePasswordRequest>;

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
