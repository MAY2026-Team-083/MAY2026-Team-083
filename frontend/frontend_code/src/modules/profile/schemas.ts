import { z } from "zod";
import type { UpdateProfileRequest } from "./types";

export function isEmailDerivedPassword(password: string, email?: string): boolean {
  if (!password || !email) return false;
  const normPass = password.toLowerCase();
  const normEmail = email.toLowerCase();
  const [localPart, domainPart] = normEmail.split("@");

  if (normPass.includes(normEmail)) return true;
  if (localPart && localPart.length >= 3 && normPass.includes(localPart)) return true;

  const domainName = domainPart ? domainPart.split(".")[0] : "";
  if (domainName && domainName.length >= 4 && normPass.includes(domainName)) return true;

  const tokens = localPart ? localPart.split(/[^a-z0-9]/).filter((t) => t.length >= 3) : [];
  for (const token of tokens) {
    if (normPass.includes(token)) return true;
  }
  return false;
}

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .transform((val) => val.trim())
    .refine((val) => val.length >= 2, { message: "Full name must be at least 2 non-whitespace characters long" })
    .refine((val) => !/^[0-9\s]+$/.test(val), { message: "Full name cannot consist only of numbers" })
    .refine((val) => !/^[^a-zA-Z\u00C0-\u024F\u1E00-\u1EFF\s'-]+$/.test(val), { message: "Full name cannot consist only of symbols" })
    .refine((val) => !/\d/.test(val), { message: "Full name cannot contain numbers" })
    .refine((val) => /[a-zA-Z\u00C0-\u024F\u1E00-\u1EFF]/.test(val), { message: "Full name must contain valid letters" })
    .optional(),
  phoneNumber: z
    .string()
    .transform((val) => val.trim())
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const digits = val.replace(/\D/g, "");
        return digits.length >= 10 && digits.length <= 15;
      },
      { message: "Invalid phone number format (must contain 10 to 15 digits)" }
    ),
  address: z
    .string()
    .transform((val) => val.trim())
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        if (val.length < 5) return false;
        if (!/[a-zA-Z0-9]/.test(val)) return false;
        return true;
      },
      { message: "Residential address must be at least 5 characters long and contain valid text" }
    ),
  designation: z.string().optional(),
}) satisfies z.ZodType<UpdateProfileRequest>;

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;
