import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createComplaintSchema, type CreateComplaintFormValues } from "../schemas";
import { ComplaintWizardStepper } from "./ComplaintWizardStepper";
import { ComplaintCategoryCard, CATEGORY_OPTIONS } from "./ComplaintCategoryCard";
import { MUNICIPAL_WARDS } from "@/constants/wards";
import { Button } from "@/components/ui/Button";
import { useCategories } from "../hooks/useComplaints";

export interface ComplaintFormProps {
  initialValues?: Partial<CreateComplaintFormValues>;
  loading?: boolean;
  uploadingMedia?: boolean;
  uploadProgress?: number[];
  onSubmit: (values: CreateComplaintFormValues, files: File[]) => void;
  onCancel?: () => void;
}

const WIZARD_STEPS = [
  { number: 1, label: "Category" },
  { number: 2, label: "Details" },
  { number: 3, label: "Location" },
  { number: 4, label: "Confirm" },
];

export function ComplaintForm({
  initialValues,
  loading = false,
  uploadingMedia = false,
  uploadProgress = [],
  onSubmit,
  onCancel,
}: ComplaintFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const previewsRef = useRef<string[]>(previews);
  previewsRef.current = previews;

  useEffect(() => {
    return () => {
      previewsRef.current.forEach((url) => {
        if (url && url.startsWith("blob:")) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, []);

  const addFiles = (incomingFiles: File[]) => {
    const validFiles: File[] = [];
    const newPreviews: string[] = [];

    for (const file of incomingFiles) {
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        toast.error(`"${file.name}" is not a supported photo or video.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`"${file.name}" exceeds the 10 MB limit.`);
        continue;
      }
      validFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    }

    if (validFiles.length > 0) {
      setSelectedFiles((prev) => [...prev, ...validFiles]);
      setPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(Array.from(e.target.files));
    }
  };

  const handleRemoveImage = (index: number) => {
    setPreviews((prev) => {
      const targetUrl = prev[index];
      if (targetUrl && targetUrl.startsWith("blob:")) {
        URL.revokeObjectURL(targetUrl);
      }
      return prev.filter((_, i) => i !== index);
    });
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (loading) return;

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
  } = useForm<CreateComplaintFormValues>({
    resolver: zodResolver(createComplaintSchema),
    defaultValues: {
      title: initialValues?.title ?? "",
      description: initialValues?.description ?? "",
      categoryId: initialValues?.categoryId ?? 1,
      location: {
        latitude: initialValues?.location?.latitude ?? 12.9716,
        longitude: initialValues?.location?.longitude ?? 77.5946,
        address: initialValues?.location?.address ?? "",
        ward: initialValues?.location?.ward ?? MUNICIPAL_WARDS[0],
        district: initialValues?.location?.district ?? "Bengaluru Urban",
        landmark: initialValues?.location?.landmark ?? "",
        isGpsCaptured: initialValues?.location?.isGpsCaptured ?? true,
      },
    },
  });

  const selectedCategoryId = watch("categoryId");
  const formValues = watch();

  const { data: dbCategories = [] } = useCategories();

  const CATEGORY_META: Record<string, { description: string; icon: string; iconBg: string; iconColor: string }> = {
    "Waste Management": {
      description: "Garbage collection, illegal dumping, overflowing bins.",
      icon: "delete",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Roads & Footpaths": {
      description: "Potholes, broken pavement, street signs, obstructions.",
      icon: "view_kanban",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Water & Sewerage": {
      description: "Leaking pipes, no water supply, open drains.",
      icon: "water_drop",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Electricity & Lights": {
      description: "Street light failure, hanging wires, power cuts.",
      icon: "bolt",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
  };

  const categories = dbCategories.map((c) => {
    const meta = CATEGORY_META[c.categoryName] || {
      description: "Municipal complaint category.",
      icon: "category",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    };
    return {
      id: c.categoryId,
      title: c.categoryName,
      ...meta,
    };
  });

  const categoryOptions = categories.length > 0 ? categories : CATEGORY_OPTIONS;

  const selectedCategory = categoryOptions.find((c) => c.id === selectedCategoryId) ?? categoryOptions[0];

  const handleNextStep = async () => {
    if (currentStep === 1) {
      if (!selectedCategoryId) {
        setValue("categoryId", 1);
      }
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      const isValid = await trigger(["title", "description"]);
      if (isValid) {
        setCurrentStep(3);
      }
      return;
    }

    if (currentStep === 3) {
      const isValid = await trigger(["location.latitude", "location.longitude"]);
      if (isValid) {
        setCurrentStep(4);
      }
      return;
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else if (onCancel) {
      onCancel();
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* ── Stepper Bar Header ────────────────────────────────────────── */}
      <ComplaintWizardStepper
        currentStep={currentStep}
        steps={WIZARD_STEPS}
        onStepClick={(step) => {
          if (step < currentStep) setCurrentStep(step);
        }}
      />

      <form onSubmit={handleSubmit((values) => onSubmit(values, selectedFiles))} noValidate>
        {/* ── STEP 1: Category Selection ─────────────────────────────── */}
        {currentStep === 1 && (
          <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                category
              </span>
              <h3 className="text-title-md font-bold text-on-surface">
                What type of issue is this?
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {categoryOptions.map((cat) => (
                <ComplaintCategoryCard
                  key={cat.id}
                  category={cat}
                  selected={selectedCategoryId === cat.id}
                  onSelect={(id) => {
                    setValue("categoryId", id);
                  }}
                />
              ))}
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={handleNextStep}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-11 px-8 rounded-xl flex items-center justify-center gap-2"
              >
                Continue
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Complaint Details ──────────────────────────────── */}
        {currentStep === 2 && (
          <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  description
                </span>
                <h3 className="text-title-md font-bold text-on-surface">
                  Describe the Issue
                </h3>
              </div>
              <span className="text-label-sm font-semibold text-primary bg-blue-50 px-3 py-1 rounded-full">
                Selected: {selectedCategory.title}
              </span>
            </div>

            <div className="space-y-4">
              {/* Title */}
              <div>
                <label htmlFor="title" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Complaint Title <span className="text-error">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  disabled={loading}
                  placeholder="e.g. Large pothole near Landmark Mall entrance"
                  {...register("title")}
                  className="w-full px-3.5 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                />
                {errors.title?.message && (
                  <p className="text-[11px] text-error mt-1">{errors.title.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Detailed Description <span className="text-error">*</span>
                </label>
                <textarea
                  id="description"
                  disabled={loading}
                  rows={4}
                  placeholder="Provide details about the hazard, how long it has been present, and any specific landmarks nearby..."
                  {...register("description")}
                  className="w-full p-3.5 text-body-md bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 resize-y"
                />
                {errors.description?.message && (
                  <p className="text-[11px] text-error mt-1">{errors.description.message}</p>
                )}
              </div>

              {/* Media Attachments */}
              <div className="space-y-3">
                <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Photos &amp; Evidence (Optional)
                </label>
                <input
                  type="file"
                  id="complaint-media-input"
                  multiple
                  accept="image/jpeg,image/png,video/mp4"
                  onChange={handleFileChange}
                  className="hidden"
                  disabled={loading}
                />
                <div
                  onDragOver={handleDragOver}
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => !loading && document.getElementById("complaint-media-input")?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                    isDragging
                      ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/50"
                      : "border-outline-variant/80 hover:border-primary/60 bg-surface-container-lowest"
                  }`}
                >
                  <span className="material-symbols-outlined text-[32px] text-primary mb-1" aria-hidden="true">
                    add_a_photo
                  </span>
                  <p className="text-body-sm font-semibold text-on-surface">Click to upload photos or drag and drop</p>
                  <p className="text-[11px] text-on-surface-variant/70 mt-0.5">JPG, PNG or MP4 up to 10MB</p>
                </div>

                {previews.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                    {previews.map((src, index) => {
                      const file = selectedFiles[index];
                      const isVideo = file?.type.startsWith("video/");
                      return (
                        <div key={index} className="relative group rounded-xl overflow-hidden aspect-video bg-slate-100 border border-outline-variant/40">
                          {isVideo ? (
                            <div className="w-full h-full flex items-center justify-center bg-slate-200">
                              <span className="material-symbols-outlined text-[32px] text-on-surface-variant">video_file</span>
                            </div>
                          ) : (
                            <img src={src} alt={`Attachment preview ${index + 1}`} className="w-full h-full object-cover" />
                          )}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between p-2">
                            <span className="text-[9px] text-white font-mono bg-black/60 px-2 py-0.5 rounded truncate max-w-[80px]">
                              {file?.name || `FILE_${index + 1}`}
                            </span>
                            <button
                              type="button"
                              disabled={loading}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveImage(index);
                              }}
                              className="w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow hover:bg-red-700 disabled:opacity-50 animate-in fade-in"
                            >
                              <span className="material-symbols-outlined text-[14px]">close</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handlePrevStep}
                className="h-11 px-6 rounded-xl"
              >
                Back
              </Button>
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={handleNextStep}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-11 px-8 rounded-xl flex items-center justify-center gap-2"
              >
                Continue
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Location Details ───────────────────────────────── */}
        {currentStep === 3 && (
          <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-outline-variant/30">
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                location_on
              </span>
              <h3 className="text-title-md font-bold text-on-surface">
                Incident Location
              </h3>
            </div>

            <div className="space-y-4">
              {/* Ward */}
              <div>
                <label htmlFor="ward" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Municipal Ward
                </label>
                <select
                  id="ward"
                  disabled={loading}
                  {...register("location.ward")}
                  className="w-full px-3.5 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                >
                  {MUNICIPAL_WARDS.map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </select>
              </div>

              {/* Address */}
              <div>
                <label htmlFor="address" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Street Address
                </label>
                <input
                  id="address"
                  type="text"
                  disabled={loading}
                  placeholder="e.g. Main Road, Sector 4, Koramangala"
                  {...register("location.address")}
                  className="w-full px-3.5 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                />
              </div>

              {/* Landmark */}
              <div>
                <label htmlFor="landmark" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Landmark / Nearby Feature
                </label>
                <input
                  id="landmark"
                  type="text"
                  disabled={loading}
                  placeholder="e.g. Opposite Central Bus Stop"
                  {...register("location.landmark")}
                  className="w-full px-3.5 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                />
              </div>

              {/* GIS Map Placeholder */}
              <div className="relative rounded-xl border border-outline-variant/60 bg-slate-100 p-6 text-center overflow-hidden min-h-[160px] flex flex-col items-center justify-center space-y-2">
                <span className="material-symbols-outlined text-[36px] text-blue-600" aria-hidden="true">
                  map
                </span>
                <p className="text-body-sm font-bold text-on-surface">Interactive GIS Map Preview</p>
                <p className="text-[11px] text-on-surface-variant/70">
                  Lat: {formValues.location?.latitude?.toFixed(4)}, Long: {formValues.location?.longitude?.toFixed(4)}
                </p>
                {/* TODO: Integrate interactive GIS map. */}
              </div>

              {/* GPS Checkbox */}
              <div className="flex items-center gap-2 pt-2">
                <input
                  id="isGpsCaptured"
                  type="checkbox"
                  disabled={loading}
                  {...register("location.isGpsCaptured")}
                  className="w-4 h-4 text-primary rounded border-outline-variant focus:ring-primary cursor-pointer"
                />
                <label htmlFor="isGpsCaptured" className="text-body-sm text-on-surface-variant cursor-pointer select-none">
                  Location auto-verified via GPS coordinates
                </label>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handlePrevStep}
                className="h-11 px-6 rounded-xl"
              >
                Back
              </Button>
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={handleNextStep}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-11 px-8 rounded-xl flex items-center justify-center gap-2"
              >
                Review Summary
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Button>
            </div>
          </div>
        )}

        {/* ── STEP 4: Summary & Submit ───────────────────────────────── */}
        {currentStep === 4 && (
          <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2 pb-4 border-b border-outline-variant/30">
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                fact_check
              </span>
              <h3 className="text-title-md font-bold text-on-surface">
                Confirm &amp; Submit Grievance
              </h3>
            </div>

            <div className="space-y-4 bg-surface-container-low p-5 rounded-xl border border-outline-variant/40 divide-y divide-outline-variant/30">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Category
                </p>
                <p className="text-body-md font-bold text-on-surface mt-0.5">
                  {selectedCategory.title}
                </p>
              </div>

              <div className="pt-3">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Title
                </p>
                <p className="text-body-md font-semibold text-on-surface mt-0.5">
                  {formValues.title || "No title provided"}
                </p>
              </div>

              <div className="pt-3">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Description
                </p>
                <p className="text-body-sm text-on-surface-variant mt-0.5 leading-relaxed">
                  {formValues.description || "No description provided"}
                </p>
              </div>

              <div className="pt-3">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                  Location &amp; Ward
                </p>
                <p className="text-body-sm text-on-surface mt-0.5">
                  {formValues.location?.address || "Address specified"}, {formValues.location?.ward}
                </p>
              </div>
            </div>

            {uploadingMedia && selectedFiles.length > 0 && (
              <div className="p-4 bg-surface-container-low rounded-xl border border-outline-variant/40 space-y-3">
                <p className="text-body-sm font-semibold text-on-surface">
                  Uploading {selectedFiles.length} attachment{selectedFiles.length > 1 ? "s" : ""}…
                </p>
                {selectedFiles.map((file, idx) => {
                  const pct = uploadProgress[idx] ?? 0;
                  return (
                    <div key={`${file.name}-${idx}`} className="space-y-1">
                      <div className="flex justify-between text-[11px] text-on-surface-variant">
                        <span className="truncate max-w-[70%]">{file.name}</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-outline-variant/30 overflow-hidden">
                        <div
                          className="h-full bg-blue-600 transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-4 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handlePrevStep}
                disabled={loading}
                className="h-11 px-6 rounded-xl"
              >
                Back
              </Button>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-md h-11 px-8 rounded-xl flex items-center justify-center gap-2"
              >
                {uploadingMedia ? "Uploading attachments..." : loading ? "Submitting..." : "Submit Complaint"}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
