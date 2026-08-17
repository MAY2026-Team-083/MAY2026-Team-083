import React from "react";
import { Card } from "@/components/ui";
import { WorkOrder } from "../types";

export const WorkOrderEvidence: React.FC<{ workOrder: WorkOrder }> = ({ workOrder }) => {
  if (!workOrder.evidence) {
    return (
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 text-on-surface">Evidence</h3>
        <p className="text-sm text-on-surface-variant">No evidence uploaded yet.</p>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 text-on-surface">Evidence</h3>
      
      <div className="mb-6">
        <h4 className="text-sm font-medium text-on-surface-variant mb-2">Before Images</h4>
        {workOrder.evidence?.beforeImages && workOrder.evidence.beforeImages.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {workOrder.evidence.beforeImages.map((img, idx) => (
              <img key={idx} src={img} alt="Before" className="w-full h-auto rounded border" />
            ))}
          </div>
        ) : (
          <p className="text-sm text-on-surface">No before images available.</p>
        )}
      </div>

      <div>
        <h4 className="text-sm font-medium text-on-surface-variant mb-2">After Images</h4>
        {workOrder.evidence?.afterImages && workOrder.evidence.afterImages.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {workOrder.evidence.afterImages.map((img, idx) => (
              <img key={idx} src={img} alt="After" className="w-full h-auto rounded border" />
            ))}
          </div>
        ) : (
          <p className="text-sm text-on-surface">No after images available yet.</p>
        )}
      </div>
    </Card>
  );
};
