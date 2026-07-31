import { z } from "zod";

export const assignmentSchema = z.object({
  departmentId: z.string().min(1, "Department selection is required"),
  assignedRole: z.string().optional(),
  priority: z.string().optional(),
  severity: z.string().optional(),
  targetCompletionDate: z.string().optional(),
  notes: z.string().optional(),
});

export type AssignmentSchemaType = z.infer<typeof assignmentSchema>;
