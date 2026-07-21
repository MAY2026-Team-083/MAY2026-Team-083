import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useWorkOrderDetail } from "../hooks/useWorkOrderDetail";
import { UploadProofForm } from "../components/UploadProofForm";
import { Button } from "@/components/ui";

export const UploadProofPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: workOrder, isLoading, isError } = useWorkOrderDetail(id!);

  if (isLoading) return <div className="p-12 text-center text-on-surface-variant">Loading...</div>;
  if (isError || !workOrder) return <div className="p-12 text-center text-red-500">Error loading work order</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" onClick={() => navigate(-1)}>&larr; Back</Button>
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Upload Completion Proof</h1>
          <p className="text-on-surface-variant mt-1">Submit photographic evidence for Work Order {workOrder.id}</p>
        </div>
      </div>

      <UploadProofForm workOrderId={workOrder.id} />
    </div>
  );
};
