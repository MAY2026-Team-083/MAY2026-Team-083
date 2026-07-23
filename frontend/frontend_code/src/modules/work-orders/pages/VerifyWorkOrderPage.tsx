import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useWorkOrderDetail } from "../hooks/useWorkOrderDetail";
import { WorkOrderGeneralInfo } from "../components/WorkOrderGeneralInfo";
import { WorkOrderEvidence } from "../components/WorkOrderEvidence";
import { VerifyWorkOrderForm } from "../components/VerifyWorkOrderForm";
import { Button } from "@/components/ui";

export const VerifyWorkOrderPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: workOrder, isLoading, isError } = useWorkOrderDetail(id!);

  if (isLoading) return <div className="p-12 text-center text-on-surface-variant">Loading...</div>;
  if (isError || !workOrder) return <div className="p-12 text-center text-red-500">Error loading work order</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-4">
        <Button variant="outline" onClick={() => navigate(-1)}>&larr; Back</Button>
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Verify Work Order</h1>
          <p className="text-on-surface-variant mt-1">Review completion proof and approve or reject the work</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <WorkOrderGeneralInfo workOrder={workOrder} />
        <WorkOrderEvidence workOrder={workOrder} />
      </div>

      <VerifyWorkOrderForm workOrderId={workOrder.id} />
    </div>
  );
};
