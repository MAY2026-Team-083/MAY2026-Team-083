import { z } from "zod";

export const departmentSchema = z.object({
  name: z.string().min(2, "Department name is required"),
  code: z.string().min(2, "Department code is required"),
  jurisdiction: z.string().min(2, "Jurisdiction is required"),
  head: z.string().min(2, "Head of Department name is required"),
  color: z.string().optional(),
});

export const addOfficerSchema = z.object({
  name: z.string().min(2, "Officer name is required"),
  email: z.string().email("Valid email address is required"),
  designation: z.string().min(2, "Designation is required"),
  phone: z.string().optional(),
});

export type DepartmentSchemaType = z.infer<typeof departmentSchema>;
export type AddOfficerSchemaType = z.infer<typeof addOfficerSchema>;
