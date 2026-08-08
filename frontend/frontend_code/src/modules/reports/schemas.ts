import { z } from "zod";
import { ReportType, ExportFormat, Frequency } from "@/types/enums";

export const generateReportSchema = z.object({
  reportType: z.nativeEnum(ReportType),
  timePeriod: z.string().min(1, "Time period is required"),
  exportFormat: z.nativeEnum(ExportFormat),
  departmentId: z.string().optional(),
});

export const scheduleSchema = z.object({
  name: z.string().min(2, "Schedule name is required"),
  frequency: z.nativeEnum(Frequency),
  reportType: z.nativeEnum(ReportType),
  exportFormat: z.nativeEnum(ExportFormat),
  recipients: z.string().min(3, "At least one recipient email is required"),
});

export type GenerateReportSchemaType = z.infer<typeof generateReportSchema>;
export type ScheduleSchemaType = z.infer<typeof scheduleSchema>;
