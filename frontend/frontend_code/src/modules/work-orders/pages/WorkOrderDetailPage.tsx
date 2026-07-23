import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useWorkOrderDetail } from "../hooks/useWorkOrderDetail";
import { WorkOrderGeneralInfo } from "../components/WorkOrderGeneralInfo";
import { WorkOrderAssignment } from "../components/WorkOrderAssignment";
import { WorkOrderLocation } from "../components/WorkOrderLocation";
import { WorkOrderEvidence } from "../components/WorkOrderEvidence";
import { WorkOrderTimeline } from "../components/WorkOrderTimeline";
import { WorkOrderActions } from "../components/WorkOrderActions";
import { Button } from "@/components/ui";

export const WorkOrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: workOrder, isLoading, isError, error } = useWorkOrderDetail(id!);

  if (isLoading) {
    return <div className="p-12 text-center text-on-surface-variant">Loading details...</div>;
  }

  if (isError || !workOrder) {
    return (
      <div className="p-12 text-center text-red-500">
        Error loading work order: {error ? (error as Error).message : "Not found"}
        <div className="mt-4">
          <Button variant="outline" onClick={() => navigate("/work-orders")}>Back to List</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" onClick={() => navigate("/work-orders")}>&larr; Back</Button>
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Work Order Details</h1>
          <p className="text-on-surface-variant mt-1">{workOrder.id} - {workOrder.complaintTitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <WorkOrderGeneralInfo workOrder={workOrder} />
          <WorkOrderAssignment workOrder={workOrder} />
          <WorkOrderLocation workOrder={workOrder} />
          <WorkOrderEvidence workOrder={workOrder} />
        </div>
        
        <div className="space-y-6">
          <WorkOrderTimeline workOrderId={workOrder.id} />
          <WorkOrderActions workOrder={workOrder} />
        </div>
      </div>
    </div>
  );
};
