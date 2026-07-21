import { z } from "zod";
import { Priority } from "@/types/enums";

export const CreateWorkOrderSchema = z.object({
  complaintId: z.string().min(1, "Complaint is required"),
  departmentId: z.string().min(1, "Department is required"),
  executionProviderId: z.string().min(1, "Assigned worker is required"),
  priority: z.nativeEnum(Priority, {
    errorMap: () => ({ message: "Priority is required" }),
  }),
  instructions: z.string().optional(),
  scheduledDate: z.string().min(1, "Scheduled Date is required"),
  deadline: z.string().min(1, "Deadline is required"),
}).refine(
  (data) => {
    if (!data.scheduledDate || !data.deadline) return true;
    const schedule = new Date(data.scheduledDate);
    const deadline = new Date(data.deadline);
    return deadline >= schedule;
  },
  {
    message: "Deadline cannot precede scheduled date",
    path: ["deadline"], // Path of the error
  }
);

export type CreateWorkOrderPayload = z.infer<typeof CreateWorkOrderSchema>;
