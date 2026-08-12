import { z } from "zod";
import { SeverityLevel } from "@/types/enums";

export const slaPolicySchema = z.object({
  category: z.string().min(2, "Category is required"),
  severity: z.nativeEnum(SeverityLevel),
  acknowledgementTimeHours: z.number().min(1, "Acknowledgement time must be positive"),
  resolutionTimeHours: z.number().min(1, "Resolution time must be positive"),
  esc1TimeHours: z.number().min(1, "Escalation L1 time must be positive"),
  esc2TimeHours: z.number().min(1, "Escalation L2 time must be positive"),
  chronicRecurrenceCount: z.number().min(2, "Chronic threshold count must be at least 2"),
  chronicWindowDays: z.number().min(1, "Chronic window days must be positive"),
});

export type SLAPolicySchemaType = z.infer<typeof slaPolicySchema>;
