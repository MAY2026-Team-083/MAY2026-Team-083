import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card } from "@/components/ui";
import { VerifyWorkOrderSchema, VerifyWorkOrderPayload } from "../schemas";
import { useVerifyWorkOrder } from "../hooks/useVerifyWorkOrder";
import { useNavigate } from "react-router-dom";

interface Props {
  workOrderId: string;
}

export const VerifyWorkOrderForm: React.FC<Props> = ({ workOrderId }) => {
  const navigate = useNavigate();
  const { mutateAsync: verifyWorkOrder, isPending } = useVerifyWorkOrder(workOrderId);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<VerifyWorkOrderPayload>({
    resolver: zodResolver(VerifyWorkOrderSchema),
    defaultValues: {
      action: "APPROVE",
    }
  });

  const selectedAction = watch("action");

  const onSubmit = async (data: VerifyWorkOrderPayload) => {
    try {
      await verifyWorkOrder(data);
      navigate(`/work-orders/${workOrderId}`);
    } catch (err) {
      console.error("Failed to verify work order", err);
    }
  };

  return (
    <Card className="p-6 mt-6">
      <h3 className="text-xl font-bold mb-4 text-on-surface">Officer Verification</h3>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-on-surface mb-3">
            Verification Action
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                value="APPROVE" 
                {...register("action")} 
                className="w-4 h-4 text-primary"
              />
              <span className="text-on-surface">Approve (Close Work Order)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                value="RETURN_FOR_CORRECTION" 
                {...register("action")} 
                className="w-4 h-4 text-yellow-600"
              />
              <span className="text-on-surface">Return for Correction</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="radio" 
                value="REJECT" 
                {...register("action")} 
                className="w-4 h-4 text-red-600"
              />
              <span className="text-on-surface">Reject (Cancel)</span>
            </label>
          </div>
          {errors.action && (
            <span className="text-red-500 text-sm mt-2 block">{errors.action.message}</span>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-on-surface mb-1">
            Remarks {selectedAction !== "APPROVE" && <span className="text-red-500">*</span>}
          </label>
          <textarea
            {...register("remarks")}
            rows={4}
            className={`w-full p-2 border rounded bg-surface text-on-surface ${errors.remarks ? "border-red-500" : "border-outline"}`}
            placeholder="Add comments, reasons for rejection, or correction instructions..."
          />
          {errors.remarks && (
            <span className="text-red-500 text-sm mt-1 block">{errors.remarks.message}</span>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-outline">
          <Button
            variant="outline"
            type="button"
            onClick={() => navigate(`/work-orders/${workOrderId}`)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button variant="default" type="submit" disabled={isPending}>
            {isPending ? "Submitting..." : "Submit Verification"}
          </Button>
        </div>
      </form>
    </Card>
  );
};
