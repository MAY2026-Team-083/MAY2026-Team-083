import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createComplaintSchema, type CreateComplaintFormValues } from "../schemas";

export interface ComplaintFormProps {
  /** Optional initial values for editing or pre-filling */
  initialValues?: Partial<CreateComplaintFormValues>;
  /** Disables the form and shows loading states */
  loading?: boolean;
  /** Callback fired with valid data on successful submission */
  onSubmit: (values: CreateComplaintFormValues) => void;
  /** Optional callback fired when the cancel button is clicked */
  onCancel?: () => void;
}

/**
 * Reusable, purely presentational form component for creating a complaint.
 * Validates against createComplaintSchema using react-hook-form and zod.
 * Does not make API calls directly.
 */
export function ComplaintForm({
  initialValues,
  loading = false,
  onSubmit,
  onCancel,
}: ComplaintFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateComplaintFormValues>({
    resolver: zodResolver(createComplaintSchema),
    defaultValues: {
      title: initialValues?.title ?? "",
      description: initialValues?.description ?? "",
      categoryId: initialValues?.categoryId ?? undefined,
      location: {
        latitude: initialValues?.location?.latitude ?? 0,
        longitude: initialValues?.location?.longitude ?? 0,
        address: initialValues?.location?.address ?? "",
        ward: initialValues?.location?.ward ?? "",
        district: initialValues?.location?.district ?? "",
        landmark: initialValues?.location?.landmark ?? "",
        isGpsCaptured: initialValues?.location?.isGpsCaptured ?? false,
      },
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="w-full bg-surface rounded-lg border border-outline-variant p-6 space-y-8"
      noValidate
    >
      {/* ─── Basic Details ─────────────────────────────────────────────────── */}
      <fieldset className="space-y-4">
        <legend className="text-title-md font-semibold text-on-surface mb-2">
          Complaint Details
        </legend>
        
        <div className="flex flex-col gap-1">
          <label htmlFor="title" className="text-label-md text-on-surface font-medium">
            Title <span className="text-error">*</span>
          </label>
          <input
            id="title"
            type="text"
            disabled={loading}
            placeholder="Brief summary of the issue"
            {...register("title")}
            className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
          />
          {errors.title && (
            <span id="title-error" className="text-label-sm text-error mt-1" role="alert">
              {errors.title.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="description" className="text-label-md text-on-surface font-medium">
            Description <span className="text-error">*</span>
          </label>
          <textarea
            id="description"
            disabled={loading}
            rows={4}
            placeholder="Detailed explanation of the complaint"
            {...register("description")}
            className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 resize-y"
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? "description-error" : undefined}
          />
          {errors.description && (
            <span id="description-error" className="text-label-sm text-error mt-1" role="alert">
              {errors.description.message}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-1 w-full sm:w-1/2">
          <label htmlFor="categoryId" className="text-label-md text-on-surface font-medium">
            Category ID
          </label>
          <input
            id="categoryId"
            type="number"
            disabled={loading}
            placeholder="e.g. 1"
            {...register("categoryId", { valueAsNumber: true })}
            className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            aria-invalid={!!errors.categoryId}
            aria-describedby={errors.categoryId ? "categoryId-error" : undefined}
          />
          {errors.categoryId && (
            <span id="categoryId-error" className="text-label-sm text-error mt-1" role="alert">
              {errors.categoryId.message}
            </span>
          )}
        </div>
      </fieldset>

      {/* ─── Location Details ──────────────────────────────────────────────── */}
      <fieldset className="space-y-4 border-t border-outline-variant pt-6">
        <legend className="text-title-md font-semibold text-on-surface mb-2">
          Location Information
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="latitude" className="text-label-md text-on-surface font-medium">
              Latitude <span className="text-error">*</span>
            </label>
            <input
              id="latitude"
              type="number"
              step="any"
              disabled={loading}
              {...register("location.latitude", { valueAsNumber: true })}
              className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              aria-invalid={!!errors.location?.latitude}
              aria-describedby={errors.location?.latitude ? "latitude-error" : undefined}
            />
            {errors.location?.latitude && (
              <span id="latitude-error" className="text-label-sm text-error mt-1" role="alert">
                {errors.location.latitude.message}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="longitude" className="text-label-md text-on-surface font-medium">
              Longitude <span className="text-error">*</span>
            </label>
            <input
              id="longitude"
              type="number"
              step="any"
              disabled={loading}
              {...register("location.longitude", { valueAsNumber: true })}
              className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              aria-invalid={!!errors.location?.longitude}
              aria-describedby={errors.location?.longitude ? "longitude-error" : undefined}
            />
            {errors.location?.longitude && (
              <span id="longitude-error" className="text-label-sm text-error mt-1" role="alert">
                {errors.location.longitude.message}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="address" className="text-label-md text-on-surface font-medium">
            Address
          </label>
          <input
            id="address"
            type="text"
            disabled={loading}
            placeholder="Full street address"
            {...register("location.address")}
            className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            aria-invalid={!!errors.location?.address}
            aria-describedby={errors.location?.address ? "address-error" : undefined}
          />
          {errors.location?.address && (
            <span id="address-error" className="text-label-sm text-error mt-1" role="alert">
              {errors.location.address.message}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="ward" className="text-label-md text-on-surface font-medium">
              Ward
            </label>
            <input
              id="ward"
              type="text"
              disabled={loading}
              {...register("location.ward")}
              className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="district" className="text-label-md text-on-surface font-medium">
              District
            </label>
            <input
              id="district"
              type="text"
              disabled={loading}
              {...register("location.district")}
              className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="landmark" className="text-label-md text-on-surface font-medium">
              Landmark
            </label>
            <input
              id="landmark"
              type="text"
              disabled={loading}
              {...register("location.landmark")}
              className="border border-outline-variant rounded-md px-3 py-2 text-body-md bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mt-4">
          <input
            id="isGpsCaptured"
            type="checkbox"
            disabled={loading}
            {...register("location.isGpsCaptured")}
            className="w-4 h-4 text-primary bg-surface-container-lowest border-outline-variant rounded focus:ring-primary focus:ring-2 disabled:opacity-50"
          />
          <label htmlFor="isGpsCaptured" className="text-body-md text-on-surface">
            Location was automatically captured via GPS
          </label>
        </div>
      </fieldset>

      {/* ─── Actions ───────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-outline-variant">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-6 py-2 rounded-md border border-outline font-medium text-label-md text-on-surface hover:bg-surface-container-low transition-colors focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2 rounded-md bg-primary font-medium text-label-md text-on-primary hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 flex items-center justify-center min-w-[120px]"
        >
          {loading ? (
            <span
              className="block w-5 h-5 border-2 border-on-primary border-t-transparent rounded-full animate-spin"
              aria-hidden="true"
            ></span>
          ) : (
            "Submit Complaint"
          )}
        </button>
      </div>
    </form>
  );
}
