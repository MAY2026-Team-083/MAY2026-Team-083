import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card } from "@/components/ui";
import { UploadProofSchema, UploadProofPayload } from "../schemas";
import { useUploadCompletionProof } from "../hooks/useUploadCompletionProof";
import { useNavigate } from "react-router-dom";

interface Props {
  workOrderId: string;
}

export const UploadProofForm: React.FC<Props> = ({ workOrderId }) => {
  const navigate = useNavigate();
  const { mutateAsync: uploadProof, isPending } = useUploadCompletionProof(workOrderId);
  const [previews, setPreviews] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UploadProofPayload>({
    resolver: zodResolver(UploadProofSchema),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      const newPreviews = filesArray.map((file) => URL.createObjectURL(file));
      setPreviews(newPreviews);
    } else {
      setPreviews([]);
    }
  };

  const onSubmit = async (data: UploadProofPayload) => {
    try {
      const formData = new FormData();
      Array.from(data.images as FileList).forEach((file) => {
        formData.append("images", file);
      });
      await uploadProof(formData);
      navigate(`/work-orders/${workOrderId}`);
    } catch (err) {
      console.error("Failed to upload proof", err);
    }
  };

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-on-surface mb-2">
            Upload Before/After Images
          </label>
          <div className="flex items-center justify-center w-full">
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-surface hover:bg-surface-variant border-outline">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg
                  className="w-8 h-8 mb-4 text-on-surface-variant"
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 20 16"
                >
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"
                  />
                </svg>
                <p className="mb-2 text-sm text-on-surface-variant">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-on-surface-variant">
                  PNG, JPG (MAX. 5MB per file)
                </p>
              </div>
              <input
                {...register("images", { onChange: handleFileChange })}
                id="dropzone-file"
                type="file"
                className="hidden"
                multiple
                accept="image/jpeg, image/jpg, image/png"
              />
            </label>
          </div>
          {errors.images && (
            <span className="text-red-500 text-sm mt-2 block">
              {errors.images.message as string}
            </span>
          )}
        </div>

        {previews.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-on-surface mb-2">Image Previews</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {previews.map((preview, idx) => (
                <div key={idx} className="relative">
                  <img
                    src={preview}
                    alt="Preview"
                    className="w-full h-24 object-cover rounded border border-outline"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {isPending && (
          <div className="w-full bg-surface-variant rounded-full h-2.5">
            <div className="bg-primary h-2.5 rounded-full w-2/3 animate-pulse"></div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t border-outline">
          <Button
            variant="outline"
            type="button"
            onClick={() => navigate(`/work-orders/${workOrderId}`)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={isPending}>
            {isPending ? "Uploading..." : "Submit Proof"}
          </Button>
        </div>
      </form>
    </Card>
  );
};
