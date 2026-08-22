import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { createComplaintSchema, type CreateComplaintFormValues } from "../schemas";
import { ComplaintWizardStepper } from "./ComplaintWizardStepper";
import { ComplaintCategoryCard, type CategoryOption } from "./ComplaintCategoryCard";
import { Button } from "@/components/ui/Button";
import { useCategories, useIssueTypes } from "../hooks/useComplaints";
import { LocationMap } from "./LocationMap";
import { reverseGeocode, validateLocation } from "../api";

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
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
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
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      title: initialValues?.title ?? "",
      description: initialValues?.description ?? "",
      categoryId: initialValues?.categoryId,
      issueTypeId: initialValues?.issueTypeId,
      location: {
        latitude: initialValues?.location?.latitude,
        longitude: initialValues?.location?.longitude,
        address: initialValues?.location?.address ?? "",
        ward: initialValues?.location?.ward ?? "",
        district: initialValues?.location?.district ?? "Bengaluru Urban",
        landmark: initialValues?.location?.landmark ?? "",
        isGpsCaptured: initialValues?.location?.isGpsCaptured ?? false,
      },
    },
  });

  const selectedCategoryId = watch("categoryId");
  const selectedIssueTypeId = watch("issueTypeId");
  const formValues = watch();

  const [categorySearch, setCategorySearch] = useState("");
  const [gpsState, setGpsState] = useState<"idle" | "detecting" | "success" | "denied" | "unavailable" | "timeout" | "unsupported">("idle");
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [locationStatusMessage, setLocationStatusMessage] = useState<string | null>(null);

  const reverseGeocodeReqId = useRef(0);

  // Trigger real reverse geocoding via backend API
  const handleReverseGeocode = async (lat: number, lng: number) => {
    const currentReqId = ++reverseGeocodeReqId.current;
    setIsReverseGeocoding(true);
    setLocationStatusMessage("Finding address and municipal ward...");
    try {
      const geo = await reverseGeocode(lat, lng);
      if (currentReqId !== reverseGeocodeReqId.current) return;

      if (geo.address) {
        setValue("location.address", geo.address, { shouldValidate: true });
      }
      if (geo.ward) {
        setValue("location.ward", geo.ward, { shouldValidate: true });
      }
      if (geo.district) {
        setValue("location.district", geo.district, { shouldValidate: true });
      }
      if (geo.address || geo.ward) {
        setLocationStatusMessage("Address & municipal zone resolved from map location.");
      } else {
        setLocationStatusMessage("Ward could not be determined automatically for these coordinates.");
      }
    } catch {
      if (currentReqId !== reverseGeocodeReqId.current) return;
      setLocationStatusMessage("Unable to reverse geocode location automatically. Please enter address manually.");
    } finally {
      if (currentReqId === reverseGeocodeReqId.current) {
        setIsReverseGeocoding(false);
      }
    }
  };

  // Trigger device GPS position detection
  const handleDetectGps = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setGpsState("unsupported");
      setValue("location.isGpsCaptured", false);
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    setGpsState("detecting");
    setLocationStatusMessage("Detecting your location...");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setValue("location.latitude", lat, { shouldValidate: true });
        setValue("location.longitude", lng, { shouldValidate: true });
        setValue("location.isGpsCaptured", true, { shouldValidate: true });
        setGpsState("success");
        toast.success("Current location detected from your device!");
        await handleReverseGeocode(lat, lng);
      },
      (err) => {
        setValue("location.isGpsCaptured", false, { shouldValidate: true });
        if (err.code === err.PERMISSION_DENIED) {
          setGpsState("denied");
          toast.error("Location access was denied. You can select the incident location manually on the map.");
          setLocationStatusMessage("Location access denied by user. Select location on map.");
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsState("unavailable");
          toast.error("Device location unavailable.");
          setLocationStatusMessage("Device location unavailable. Select location on map.");
        } else {
          setGpsState("timeout");
          toast.error("Location request timed out.");
          setLocationStatusMessage("Location detection timed out. Select location on map.");
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Triggered when citizen clicks or drags marker on Leaflet map
  const handleMapLocationSelect = async (lat: number, lng: number) => {
    setValue("location.latitude", lat, { shouldValidate: true });
    setValue("location.longitude", lng, { shouldValidate: true });
    setValue("location.isGpsCaptured", false, { shouldValidate: true });
    // Invalidate stale address immediately on new marker movement
    setValue("location.address", "", { shouldValidate: false });
    await handleReverseGeocode(lat, lng);
  };

  const categoriesQuery = useCategories();
  const dbCategories = categoriesQuery.data ?? [];
  const isLoadingCategories = categoriesQuery.isLoading;
  const isErrorCategories = categoriesQuery.isError;

  const issueTypesQuery = useIssueTypes(selectedCategoryId ?? undefined);
  const dbIssueTypes = issueTypesQuery.data ?? [];
  const isLoadingIssueTypes = issueTypesQuery.isLoading;
  const isErrorIssueTypes = issueTypesQuery.isError;

  // Whenever selectedCategoryId changes, clear stale issueTypeId
  const prevCategoryIdRef = useRef<number | null | undefined>(selectedCategoryId);
  useEffect(() => {
    if (prevCategoryIdRef.current !== selectedCategoryId) {
      prevCategoryIdRef.current = selectedCategoryId;
      setValue("issueTypeId", undefined);
    }
  }, [selectedCategoryId, setValue]);

  const CATEGORY_META: Record<string, { description: string; icon: string; iconBg: string; iconColor: string }> = {
    "Roads & Infrastructure": {
      description: "Potholes, broken pavement, road paving, bridge repairs.",
      icon: "view_kanban",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Water Supply & Drainage": {
      description: "Leaking pipes, no water supply, low pressure, open drains.",
      icon: "water_drop",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Solid Waste & Sanitation": {
      description: "Garbage collection, illegal dumping, overflowing bins.",
      icon: "delete",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Electricity & Streetlighting": {
      description: "Street light failure, hanging wires, power outages.",
      icon: "bolt",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Public Parks & Environment": {
      description: "Park maintenance, tree trimming, green space upkeep.",
      icon: "park",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Traffic & Road Safety": {
      description: "Damaged signals, missing signs, dangerous intersections.",
      icon: "traffic",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Public Transport & Mobility": {
      description: "Bus shelter maintenance, transit stop facilities.",
      icon: "directions_bus",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Footpaths & Accessibility": {
      description: "Walkway encroachments, broken footpaths, paver repair.",
      icon: "directions_walk",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Footpaths & Pedestrian Safety": {
      description: "Walkway encroachments, broken footpaths, paver repair.",
      icon: "directions_walk",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Sewerage & Manholes": {
      description: "Broken manhole covers, sewer blockage, pipeline overflow.",
      icon: "engineering",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Public Toilets & Hygiene": {
      description: "Public washroom maintenance, sanitation, water supply.",
      icon: "wc",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Stray Animals & Pest Control": {
      description: "Stray animal threats, mosquito fogging, pest control.",
      icon: "pets",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Illegal Construction & Encroachment": {
      description: "Unauthorized structures, public space encroachment.",
      icon: "gavel",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Noise & Public Nuisance": {
      description: "Loudspeakers, industrial noise, public disturbance.",
      icon: "volume_up",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Civic Buildings & Public Amenities": {
      description: "Municipal office maintenance, public hall upkeep.",
      icon: "domain",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    "Other Civic Issue": {
      description: "General civic grievances requiring municipal action.",
      icon: "more_horiz",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
  };

  const categories: CategoryOption[] = dbCategories.map((c) => {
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

  const filteredCategories = categories.filter(
    (c) =>
      c.title.toLowerCase().includes(categorySearch.toLowerCase()) ||
      c.description.toLowerCase().includes(categorySearch.toLowerCase())
  );

  // Auto-select first category once real backend categories load if none selected
  useEffect(() => {
    if (!selectedCategoryId && categories.length > 0) {
      setValue("categoryId", categories[0].id);
    }
  }, [categories, selectedCategoryId, setValue]);

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const selectedIssueType = dbIssueTypes.find((i) => i.issueTypeId === selectedIssueTypeId);

  const handleNextStep = async () => {
    if (currentStep === 1) {
      if (!selectedCategoryId) {
        toast.error("Please select a complaint category to proceed");
        return;
      }
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      const isValid = await trigger(["issueTypeId", "title", "description"]);
      if (isValid) {
        setCurrentStep(3);
      } else {
        if (!selectedIssueTypeId) {
          toast.error("Please select a specific issue type to proceed");
        } else {
          toast.error("Please fix the errors in your complaint title or description");
        }
      }
      return;
    }

    if (currentStep === 3) {
      const isValid = await trigger([
        "location.latitude",
        "location.longitude",
        "location.address",
      ]);

      const lat = formValues.location?.latitude;
      const lng = formValues.location?.longitude;

      if (!isValid || lat === undefined || lat === null || lng === undefined || lng === null) {
        toast.error("Please select an incident location on the map before proceeding.");
        return;
      }

      const address = (formValues.location.address || "").trim();
      const ward = (formValues.location.ward || "").trim();
      const district = (formValues.location.district || "Bengaluru Urban").trim();

      if (!address) {
        toast.error("Street address is required. Please select a point on the map or type an address.");
        return;
      }

      try {
        const valRes = await validateLocation(lat, lng, address, ward, district);
        if (!valRes.valid) {
          toast.error(valRes.reason || "This location is outside the supported municipal jurisdiction.");
          return;
        }
      } catch {
        // Backend validation endpoint fallback
      }

      setCurrentStep(4);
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
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                  category
                </span>
                <h3 className="text-title-md font-bold text-on-surface">
                  What type of issue is this?
                </h3>
              </div>

              {isLoadingCategories && (
                <span className="text-xs font-semibold text-on-surface-variant/70 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[14px] animate-spin">sync</span>
                  Loading categories...
                </span>
              )}
            </div>

            {/* Skeleton Loading State */}
            {isLoadingCategories && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="p-5 rounded-2xl border border-outline-variant/40 bg-surface animate-pulse flex items-start gap-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-surface-container-low shrink-0" />
                    <div className="space-y-2 flex-1">
                      <div className="h-5 bg-surface-container-low rounded-md w-3/4" />
                      <div className="h-4 bg-surface-container-low rounded-md w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Error State */}
            {isErrorCategories && (
              <div className="p-6 rounded-2xl border border-red-500/40 bg-red-50/20 dark:bg-red-950/20 text-center space-y-3">
                <span className="material-symbols-outlined text-[32px] text-red-500">error</span>
                <p className="text-body-md font-bold text-on-surface">Unable to load complaint categories</p>
                <p className="text-body-sm text-on-surface-variant">Please check your connection and try again.</p>
                <Button type="button" variant="outline" size="sm" onClick={() => categoriesQuery.refetch()}>
                  Retry Loading
                </Button>
              </div>
            )}

            {/* Empty State */}
            {!isLoadingCategories && !isErrorCategories && categories.length === 0 && (
              <div className="p-8 rounded-2xl border border-outline-variant/40 bg-surface-container-low text-center space-y-2">
                <span className="material-symbols-outlined text-[32px] text-on-surface-variant/60">category</span>
                <p className="text-body-md font-bold text-on-surface">No complaint categories are currently available.</p>
                <p className="text-body-sm text-on-surface-variant">Please check back later or contact municipal support.</p>
              </div>
            )}

            {/* Search Filter Bar */}
            {!isLoadingCategories && !isErrorCategories && categories.length > 0 && (
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[18px] pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  placeholder="Search categories (e.g. Roads, Water, Electricity, Animals...)"
                  className="w-full pl-10 pr-10 h-10 text-body-sm bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-on-surface-variant/50"
                />
                {categorySearch && (
                  <button
                    type="button"
                    onClick={() => setCategorySearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50 hover:text-on-surface p-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                )}
              </div>
            )}

            {/* Real Categories Grid */}
            {!isLoadingCategories && !isErrorCategories && categories.length > 0 && (
              filteredCategories.length === 0 ? (
                <div className="p-6 rounded-2xl border border-outline-variant/40 bg-surface-container-low text-center space-y-1">
                  <p className="text-body-sm font-bold text-on-surface">No categories match "{categorySearch}"</p>
                  <p className="text-xs text-on-surface-variant">Try a different search term or clear the search filter.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {filteredCategories.map((cat) => (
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
              )
            )}

            <div className="pt-4 flex justify-end">
              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={!selectedCategoryId || isLoadingCategories || isErrorCategories || categories.length === 0}
                onClick={handleNextStep}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-11 px-8 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
                Selected: {selectedCategory?.title ?? "Category Selected"}
              </span>
            </div>

            <div className="space-y-5">
              {/* Specific Issue Type Selection */}
              <div className="space-y-3 pb-4 border-b border-outline-variant/30">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
                    What is the specific issue? <span className="text-error">*</span>
                  </label>
                  {selectedIssueType && (
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px]">check_circle</span>
                      {selectedIssueType.issueName}
                    </span>
                  )}
                </div>

                {/* Skeleton Loading State for Issue Types */}
                {isLoadingIssueTypes && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl border border-outline-variant/40 bg-surface animate-pulse flex items-start gap-3"
                      >
                        <div className="w-6 h-6 rounded-md bg-surface-container-low shrink-0" />
                        <div className="space-y-1.5 flex-1">
                          <div className="h-4 bg-surface-container-low rounded-md w-3/4" />
                          <div className="h-3 bg-surface-container-low rounded-md w-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Error State */}
                {isErrorIssueTypes && (
                  <div className="p-4 rounded-xl border border-red-500/40 bg-red-50/20 text-center space-y-2">
                    <p className="text-xs font-bold text-red-600">Unable to load issue types for this category.</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => issueTypesQuery.refetch()}>
                      Retry Loading
                    </Button>
                  </div>
                )}

                {/* Empty State */}
                {!isLoadingIssueTypes && !isErrorIssueTypes && dbIssueTypes.length === 0 && (
                  <div className="p-4 rounded-xl border border-outline-variant/40 bg-surface-container-low text-center space-y-1">
                    <p className="text-xs font-bold text-on-surface">No issue types are currently available for this category.</p>
                  </div>
                )}

                {/* Server-Driven Issue Types Grid */}
                {!isLoadingIssueTypes && !isErrorIssueTypes && dbIssueTypes.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {dbIssueTypes.map((issue) => {
                      const isSelected = selectedIssueTypeId === issue.issueTypeId;
                      return (
                        <button
                          key={issue.issueTypeId}
                          type="button"
                          onClick={() => {
                            setValue("issueTypeId", issue.issueTypeId, { shouldValidate: true });
                            const currentTitle = watch("title");
                            if (!currentTitle || dbIssueTypes.some((i) => i.issueName === currentTitle)) {
                              setValue("title", issue.issueName, { shouldValidate: true });
                            }
                          }}
                          className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                            isSelected
                              ? "border-primary bg-primary/10 dark:bg-primary/20 ring-2 ring-primary/40 shadow-sm"
                              : "border-outline-variant/60 bg-surface hover:border-primary/50 hover:bg-surface-container-low"
                          }`}
                        >
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-body-sm font-bold mt-0.5 ${
                              isSelected ? "bg-primary text-white" : "bg-surface-container-high text-on-surface-variant"
                            }`}
                          >
                            {isSelected ? (
                              <span className="material-symbols-outlined text-[14px]">check</span>
                            ) : (
                              <span className="material-symbols-outlined text-[14px]">radio_button_unchecked</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className={`text-body-sm font-semibold truncate ${isSelected ? "text-primary" : "text-on-surface"}`}>
                              {issue.issueName}
                            </p>
                            {issue.description && (
                              <p className="text-[11px] text-on-surface-variant/80 line-clamp-2 mt-0.5">
                                {issue.description}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                {errors.issueTypeId?.message && (
                  <p className="text-[11px] text-error font-semibold mt-1">{errors.issueTypeId.message}</p>
                )}
              </div>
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-outline-variant/30">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                  location_on
                </span>
                <div>
                  <h3 className="text-title-md font-bold text-on-surface">
                    Incident Location
                  </h3>
                  <p className="text-xs text-on-surface-variant/80">
                    Select where the civic grievance occurred (drag marker or click map)
                  </p>
                </div>
              </div>

              {/* Detect GPS Button */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDetectGps}
                disabled={loading || gpsState === "detecting"}
                className="flex items-center gap-1.5 shrink-0 text-xs font-semibold"
              >
                <span className={`material-symbols-outlined text-[16px] ${gpsState === "detecting" ? "animate-spin" : ""}`}>
                  {gpsState === "detecting" ? "refresh" : "my_location"}
                </span>
                {gpsState === "detecting" ? "Detecting GPS..." : "Use My Device Location"}
              </Button>
            </div>

            {/* Honest Status & Verification Banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-outline-variant/40 bg-surface-container-low">
              <div className="flex items-center gap-2 text-xs">
                {isReverseGeocoding ? (
                  <span className="material-symbols-outlined text-[18px] text-blue-600 animate-spin">sync</span>
                ) : formValues.location?.isGpsCaptured ? (
                  <span className="material-symbols-outlined text-[18px] text-emerald-600">check_circle</span>
                ) : (
                  <span className="material-symbols-outlined text-[18px] text-blue-600">pin_drop</span>
                )}
                <span className="font-semibold text-on-surface">
                  {locationStatusMessage || (formValues.location?.isGpsCaptured ? "Location detected from your device" : "Select incident location on the map")}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] shrink-0 font-mono">
                <span className="bg-surface px-2 py-1 rounded border border-outline-variant/40 text-on-surface-variant">
                  Lat: {formValues.location?.latitude?.toFixed(4)}
                </span>
                <span className="bg-surface px-2 py-1 rounded border border-outline-variant/40 text-on-surface-variant">
                  Lng: {formValues.location?.longitude?.toFixed(4)}
                </span>
              </div>
            </div>

            {/* Interactive Leaflet Map */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
                Interactive GIS Incident Location Map <span className="text-error">*</span>
              </label>
              <div className="rounded-2xl border border-outline-variant/60 overflow-hidden shadow-sm">
                <LocationMap
                  latitude={formValues.location?.latitude}
                  longitude={formValues.location?.longitude}
                  address={formValues.location?.address}
                  heightClass="h-[240px]"
                  zoom={15}
                  isLoading={isReverseGeocoding}
                  onLocationSelect={handleMapLocationSelect}
                />
              </div>
            </div>

            <div className="space-y-4 pt-2">
              {/* Address */}
              <div>
                <label htmlFor="address" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Incident Street Address <span className="text-error">*</span>
                </label>
                <input
                  id="address"
                  type="text"
                  disabled={loading || isReverseGeocoding}
                  placeholder="e.g. Main Road, Sector 4, Koramangala"
                  {...register("location.address")}
                  className="w-full px-3.5 h-11 text-body-md bg-surface-container-lowest border border-outline-variant rounded-lg text-on-surface focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                />
                {errors.location?.address?.message && (
                  <p className="text-[11px] text-error font-semibold mt-1">{errors.location.address.message}</p>
                )}
              </div>

              {/* Landmark */}
              <div>
                <label htmlFor="landmark" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Landmark / Nearby Feature (Optional)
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

              {/* Honest GPS Verification Status */}
              <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/30">
                <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[10px] text-white ${formValues.location?.isGpsCaptured ? "bg-emerald-600" : "bg-blue-600"}`}>
                  {formValues.location?.isGpsCaptured ? "✓" : "i"}
                </span>
                <span className="text-xs font-semibold text-on-surface-variant">
                  {formValues.location?.isGpsCaptured
                    ? "Location captured from device GPS coordinates"
                    : "Location selected on interactive GIS map"}
                </span>
              </div>
            </div>

            {(!formValues.location?.latitude || !formValues.location?.longitude) && (
              <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50 p-3 rounded-xl border border-amber-200 dark:border-amber-800 text-center">
                Please click or drag on the map above to select the incident location.
              </p>
            )}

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
                disabled={
                  loading ||
                  isReverseGeocoding ||
                  !formValues.location?.latitude ||
                  !formValues.location?.longitude ||
                  !(formValues.location?.address || "").trim()
                }
                onClick={handleNextStep}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-11 px-8 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isReverseGeocoding ? "Resolving Address..." : "Review Summary"}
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
                  Service Category &amp; Specific Issue Type
                </p>
                <p className="text-body-md font-bold text-on-surface mt-0.5">
                  {selectedCategory?.title ?? "Municipal Category"}
                  {selectedIssueType ? ` — ${selectedIssueType.issueName}` : ""}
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
