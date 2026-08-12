import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, Input } from "@/components/ui";
import { CreateWorkOrderSchema, CreateWorkOrderFormValues } from "../schemas";
import { PriorityLevel } from "@/types/enums";
import { useCreateWorkOrder } from "../hooks/useCreateWorkOrder";
import { useNavigate } from "react-router-dom";

export const CreateWorkOrderForm: React.FC = () => {
  const navigate = useNavigate();
  const { mutateAsync: createWorkOrder, isPending } = useCreateWorkOrder();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateWorkOrderFormValues>({
    resolver: zodResolver(CreateWorkOrderSchema),
    defaultValues: {
      priority: PriorityLevel.MEDIUM,
    },
  });

  const onSubmit = async (data: CreateWorkOrderFormValues) => {
    try {
      await createWorkOrder(data as any);
      // In a real app we might show a toast here
      navigate("/work-orders");
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Card className="p-6 max-w-2xl mx-auto">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        
        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Complaint ID</label>
          <Input 
            {...register("complaintId")} 
            placeholder="e.g. COMP-2023-001"
            className={errors.complaintId ? "border-red-500" : ""}
          />
          {errors.complaintId && <span className="text-red-500 text-xs mt-1 block">{errors.complaintId.message}</span>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Department</label>
            <select 
              {...register("departmentId")}
              className={`w-full p-2 border rounded bg-surface text-on-surface ${errors.departmentId ? "border-red-500" : ""}`}
            >
              <option value="">Select Department</option>
              <option value="DEPT-01">Public Works</option>
              <option value="DEPT-02">Electrical</option>
              <option value="DEPT-03">Water Supply</option>
              <option value="DEPT-04">Sanitation</option>
            </select>
            {errors.departmentId && <span className="text-red-500 text-xs mt-1 block">{errors.departmentId.message}</span>}
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Assign Worker</label>
            <select 
              {...register("executionProviderId")}
              className={`w-full p-2 border rounded bg-surface text-on-surface ${errors.executionProviderId ? "border-red-500" : ""}`}
            >
              <option value="">Select Worker</option>
              <option value="EP-01">John Doe (Available)</option>
              <option value="EP-02">Jane Smith (Available)</option>
              <option value="EP-03">Michael Johnson (Busy)</option>
            </select>
            {errors.executionProviderId && <span className="text-red-500 text-xs mt-1 block">{errors.executionProviderId.message}</span>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Priority</label>
          <select 
            {...register("priority")}
            className={`w-full p-2 border rounded bg-surface text-on-surface ${errors.priority ? "border-red-500" : ""}`}
          >
            {Object.values(PriorityLevel).map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {errors.priority && <span className="text-red-500 text-xs mt-1 block">{errors.priority.message}</span>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Scheduled Date</label>
            <Input 
              type="datetime-local"
              {...register("scheduledDate")} 
              className={errors.scheduledDate ? "border-red-500" : ""}
            />
            {errors.scheduledDate && <span className="text-red-500 text-xs mt-1 block">{errors.scheduledDate.message}</span>}
          </div>

          <div>
            <label className="block text-sm font-medium text-on-surface mb-1">Completion Deadline</label>
            <Input 
              type="datetime-local"
              {...register("deadline")} 
              className={errors.deadline ? "border-red-500" : ""}
            />
            {errors.deadline && <span className="text-red-500 text-xs mt-1 block">{errors.deadline.message}</span>}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">Instructions</label>
          <textarea 
            {...register("instructions")}
            rows={4}
            className="w-full p-2 border rounded bg-surface text-on-surface"
            placeholder="Special instructions for the worker..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <Button variant="outline" type="button" onClick={() => navigate(-1)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={isPending}>
            {isPending ? "Creating..." : "Create Work Order"}
          </Button>
        </div>

      </form>
    </Card>
  );
};
