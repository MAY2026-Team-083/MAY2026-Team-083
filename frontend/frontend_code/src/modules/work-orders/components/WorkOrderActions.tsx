import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, Button } from "@/components/ui";
import { WorkOrder } from "../types";
import { WorkStatus } from "@/types/enums";

export const WorkOrderActions: React.FC<{ workOrder: WorkOrder }> = ({ workOrder }) => {
  const navigate = useNavigate();

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 text-on-surface">Actions</h3>
      <div className="flex flex-col gap-3">
        {workOrder.status !== WorkStatus.COMPLETED && workOrder.status !== WorkStatus.CANCELLED && (
          <>
            <Button variant="default" className="w-full justify-center">
              Update Status
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-center" 
              onClick={() => navigate(`/work-orders/${workOrder.id}/proof`)}
            >
              Upload Proof
            </Button>
          </>
        )}
        
        {workOrder.status === WorkStatus.COMPLETED && (
          <Button 
            variant="default" 
            className="w-full justify-center bg-green-600 hover:bg-green-700 text-white"
            onClick={() => navigate(`/work-orders/${workOrder.id}/verify`)}
          >
            Verify Work
          </Button>
        )}
        
        {workOrder.status !== WorkStatus.CANCELLED && (
          <Button variant="outline" className="w-full justify-center border-red-500 text-red-500 hover:bg-red-50">
            Cancel Work Order
          </Button>
        )}
      </div>
    </Card>
  );
};
