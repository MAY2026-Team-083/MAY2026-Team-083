import { z } from "zod";
import { PriorityLevel } from "@/types/enums";

export const CreateWorkOrderSchema = z.object({
  complaintId: z.string().min(1, "Complaint is required"),
  departmentId: z.string().min(1, "Department is required"),
  executionProviderId: z.string().min(1, "Assigned worker is required"),
  priority: z.nativeEnum(PriorityLevel, {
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

export type CreateWorkOrderFormValues = z.infer<typeof CreateWorkOrderSchema>;

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];

export const UploadProofSchema = z.object({
  images: z
    .any()
    .refine((files) => files?.length >= 1, "At least one image is required.")
    .refine(
      (files) => Array.from(files as FileList).every((file) => file.size <= MAX_FILE_SIZE),
      `Max file size is 5MB.`
    )
    .refine(
      (files) => Array.from(files as FileList).every((file) => ACCEPTED_IMAGE_TYPES.includes(file.type)),
      "Only .jpg, .jpeg, and .png formats are supported."
    ),
});

export type UploadProofPayload = z.infer<typeof UploadProofSchema>;

export const VerifyWorkOrderSchema = z.object({
  action: z.enum(["APPROVE", "REJECT", "RETURN_FOR_CORRECTION"], {
    errorMap: () => ({ message: "Please select an action" }),
  }),
  remarks: z.string().optional(),
}).refine(
  (data) => {
    if ((data.action === "REJECT" || data.action === "RETURN_FOR_CORRECTION") && !data.remarks?.trim()) {
      return false;
    }
    return true;
  },
  {
    message: "Remarks are required when rejecting or returning for correction",
    path: ["remarks"],
  }
);

export type VerifyWorkOrderPayload = z.infer<typeof VerifyWorkOrderSchema>;
