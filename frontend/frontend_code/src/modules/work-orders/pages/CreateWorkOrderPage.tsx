import React from "react";
import { CreateWorkOrderForm } from "../components/CreateWorkOrderForm";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui";

export const CreateWorkOrderPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="outline" onClick={() => navigate(-1)}>&larr; Back</Button>
        <div>
          <h1 className="text-3xl font-bold text-on-surface">Create Work Order</h1>
          <p className="text-on-surface-variant mt-1">Assign a complaint to a department and execution worker</p>
        </div>
      </div>

      <CreateWorkOrderForm />
    </div>
  );
};
