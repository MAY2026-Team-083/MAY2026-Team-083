import { useState, useEffect, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import { formatPhoneNumber } from "@/lib/phoneValidation";
import { useProfile, useUpdateProfile, useChangePassword } from "../hooks/useProfile";
import {
  updateProfileSchema,
  changePasswordSchema,
  type UpdateProfileFormValues,
  type ChangePasswordFormValues,
} from "../schemas";
import { UserRole } from "@/types/enums";
import { MUNICIPAL_WARDS, OPERATING_WARDS } from "@/constants/wards";

import { locationsApi } from "@/modules/complaints/locations.api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Switch } from "@/components/ui/Switch";

/* ─── Password strength helpers ────────────────────────────────────────── */

interface PasswordChecks {
  minLength:  boolean;
  hasUpper:   boolean;
  hasLower:   boolean;
  hasNumber:  boolean;
  hasSpecial: boolean;
}

function evaluatePassword(password: string): PasswordChecks {
  return {
    minLength:  password.length >= 8,
    hasUpper:   /[A-Z]/.test(password),
    hasLower:   /[a-z]/.test(password),
    hasNumber:  /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

type StrengthLevel = "weak" | "fair" | "good" | "strong";

function getStrength(checks: PasswordChecks): StrengthLevel {
  const score = Object.values(checks).filter(Boolean).length;
  if (score <= 1) return "weak";
  if (score === 2) return "fair";
  if (score === 3 || score === 4) return "good";
  return "strong";
}

const STRENGTH_META: Record<StrengthLevel, { label: string; color: string }> = {
  weak:   { label: "Weak",   color: "bg-red-500"    },
  fair:   { label: "Fair",   color: "bg-amber-400"  },
  good:   { label: "Medium", color: "bg-blue-500"   },
  strong: { label: "Strong", color: "bg-emerald-500" },
};

/* ─── Role helpers ────────────────────────────────────────────────────────── */

function getRoleBadgeTone(role: UserRole): "blue" | "green" | "orange" | "purple" {
  switch (role) {
    case UserRole.CITIZEN:            return "blue";
    case UserRole.DEPARTMENT_OFFICER: return "green";
    case UserRole.EXECUTION_PROVIDER: return "orange";
    case UserRole.GOVERNMENT_ANALYST: return "purple";
    case UserRole.ADMIN:              return "blue";
  }
}

function getRoleLabel(role: UserRole): string {
  switch (role) {
    case UserRole.CITIZEN:            return "Citizen";
    case UserRole.DEPARTMENT_OFFICER: return "Department Officer";
    case UserRole.EXECUTION_PROVIDER: return "Execution Provider";
    case UserRole.GOVERNMENT_ANALYST: return "Government Analyst";
    case UserRole.ADMIN:              return "System Administrator";
  }
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/* ─── Section Header helper ──────────────────────────────────────────────── */

function SectionHeader({ icon, title }: { icon: string; title: string }) {
  return (
    <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-outline-variant/40">
      <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/50 dark:border-blue-800/50">
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <h2 className="text-title-md font-bold text-on-surface">{title}</h2>
    </div>
  );
}

/* ─── Field Row helper ───────────────────────────────────────────────────── */

function ReadOnlyField({ label, icon, value }: { label: string; icon: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest mb-1">
        {label}
      </p>
      <div className="flex items-center gap-2 text-body-sm font-semibold text-on-surface">
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant/60 shrink-0" aria-hidden="true">
          {icon}
        </span>
        <span className="truncate">{value}</span>
      </div>
    </div>
  );
}

/* ─── ProfileSideCard ─────────────────────────────────────────────────────── */

interface ProfileSideCardProps {
  fullName: string;
  email:    string;
  phone?:   string;
  role:     UserRole;
  status:   string;
  userId:   number;
  avatarUrl?: string;
  onAvatarChange?: (url: string | null) => void;
}

function ProfileSideCard({ fullName, email, phone, role, status, userId, avatarUrl, onAvatarChange }: ProfileSideCardProps) {
  const initials = getInitials(fullName || "User");
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(avatarUrl || null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setPreviewPhoto(result);
        if (onAvatarChange) onAvatarChange(result);
        toast.success("Profile photo updated!");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setPreviewPhoto(null);
    if (onAvatarChange) onAvatarChange(null);
    toast.info("Profile photo removed.");
  };

  return (
    <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md overflow-hidden">
      {/* Avatar block */}
      <div className="bg-gradient-to-br from-blue-50/80 to-blue-100/60 dark:from-slate-800 dark:to-slate-900/90 px-6 pt-8 pb-6 flex flex-col items-center text-center border-b border-outline-variant/30">
        <div className="relative group">
          {previewPhoto ? (
            <img
              src={previewPhoto}
              alt={fullName}
              className="w-24 h-24 rounded-full object-cover shadow-lg border-2 border-white dark:border-slate-800"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center text-3xl font-black uppercase select-none shadow-lg">
              {initials}
            </div>
          )}

          <label
            htmlFor="profile-photo-input"
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-surface dark:bg-slate-800 text-primary border border-outline-variant/60 flex items-center justify-center shadow-md cursor-pointer hover:scale-110 transition-transform"
            title="Upload new photo"
          >
            <span className="material-symbols-outlined text-[16px]">photo_camera</span>
            <input
              id="profile-photo-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
        </div>

        <h2 className="mt-4 text-title-lg font-black text-on-surface leading-tight">{fullName}</h2>
        <div className="mt-2">
          <Badge tone={getRoleBadgeTone(role)}>
            {getRoleLabel(role)}
          </Badge>
        </div>

        {previewPhoto && (
          <button
            type="button"
            onClick={handleRemovePhoto}
            className="mt-3 text-[11px] font-bold text-red-600 dark:text-red-400 hover:underline"
          >
            Remove Photo
          </button>
        )}
      </div>

      {/* Info rows */}
      <div className="px-6 py-5 space-y-4 border-b border-outline-variant/30">
        <ReadOnlyField
          label={role === UserRole.CITIZEN ? "Customer ID" : "Employee ID"}
          icon="badge"
          value={role === UserRole.CITIZEN ? `CUST-${String(userId).padStart(6, "0")}` : `EMP-${String(userId).padStart(5, "0")}`}
        />
        <div className="border-t border-outline-variant/30" />
        <ReadOnlyField label="Email Address" icon="mail" value={email} />
        {phone && (
          <>
            <div className="border-t border-outline-variant/30" />
            <ReadOnlyField label="Phone Number" icon="call" value={phone} />
          </>
        )}
        <div className="border-t border-outline-variant/30" />
        <ReadOnlyField label="Municipality" icon="domain" value="Bengaluru Central" />
        <div className="border-t border-outline-variant/30" />
        <div>
          <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest mb-1">
            Account Status
          </p>
          <div className="flex items-center gap-2">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full ${
                status === "ACTIVE" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              }`}
            />
            <span className={`text-body-sm font-bold ${status === "ACTIVE" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700"}`}>
              {status === "ACTIVE" ? "Active • Verified" : status}
            </span>
          </div>
        </div>
      </div>

      {/* Meta timestamps */}
      <div className="px-6 py-4 bg-surface-container-low/50 dark:bg-slate-800/40 text-[11px] text-on-surface-variant/80 space-y-1">
        <p>Member Since: <span className="font-semibold text-on-surface">Jan 2026</span></p>
        <p>Last Login: <span className="font-semibold text-on-surface">Today, 10:45 AM</span></p>
      </div>
    </div>
  );
}

/* ─── PersonalInfoCard ───────────────────────────────────────────────────── */

interface PersonalInfoCardProps {
  role: UserRole;
  defaultValues: {
    fullName: string;
    phoneNumber: string;
    address?: string;
    ward?:    string;
    city?:    string;
    state?:   string;
    latitude?: number;
    longitude?: number;
    designation?: string;
  };
  isPending: boolean;
  onSubmit: (values: UpdateProfileFormValues) => void;
}

function PersonalInfoCard({ role, defaultValues, isPending, onSubmit }: PersonalInfoCardProps) {
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    mode: "onBlur",
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  // GPS state
  const [isLocating, setIsLocating] = useState(false);
  const [detectedLocation, setDetectedLocation] = useState<{
    address?: string | null;
    city?: string | null;
    state?: string | null;
    ward?: string | null;
    district?: string | null;
    latitude: number;
    longitude: number;
  } | null>(null);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const res = await locationsApi.reverseGeocode(lat, lng);
          setDetectedLocation({
            address: res.address,
            city: res.city,
            state: res.state,
            ward: res.ward,
            district: res.district,
            latitude: lat,
            longitude: lng,
          });
          toast.success("Current location detected! Please review before applying.");
        } catch (err: any) {
          toast.error("Location detected, but reverse-geocoding failed.");
          setDetectedLocation({
            latitude: lat,
            longitude: lng,
          });
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast.error("Location permission was denied by user.");
        } else if (err.code === err.TIMEOUT) {
          toast.error("Location request timed out.");
        } else {
          toast.error("Position unavailable.");
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const applyDetectedLocation = () => {
    if (!detectedLocation) return;
    if (detectedLocation.address) setValue("address", detectedLocation.address);
    if (detectedLocation.city) setValue("city", detectedLocation.city);
    if (detectedLocation.state) setValue("state", detectedLocation.state);
    if (detectedLocation.ward) setValue("ward", detectedLocation.ward);
    setValue("latitude", detectedLocation.latitude);
    setValue("longitude", detectedLocation.longitude);
    setDetectedLocation(null);
    toast.success("Applied detected location to profile.");
  };

  // Role-aware extra local fields
  const [department,       setDepartment]       = useState("Public Works Department");
  const [officePhone,      setOfficePhone]      = useState("+91 80 2356 7890");
  const [companyName,      setCompanyName]      = useState("Apex Infra Pvt Ltd");
  const [licenseNo,        setLicenseNo]        = useState("MUNI-LIC-2026-889");
  const [operatingWard,    setOperatingWard]    = useState<string>(OPERATING_WARDS[0]);
  const [organization,     setOrganization]     = useState("Municipal Analytics Division");
  const [region,           setRegion]           = useState("South Zone — Bengaluru");

  return (
    <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md p-6 sm:p-8 space-y-6">
      <SectionHeader icon="person" title="Personal Information" />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Full Name & Primary Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-fullName" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              FULL NAME <span className="text-error">*</span>
            </label>
            <Input
              id="profile-fullName"
              type="text"
              {...register("fullName")}
              placeholder="Full Name"
              className="h-11 text-body-md rounded-xl"
            />
            {errors.fullName && (
              <p className="text-caption text-error mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-phone" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              PHONE NUMBER
            </label>
            <Input
              id="profile-phone"
              type="tel"
              {...register("phoneNumber")}
              placeholder="+91 98765 43210"
              className="h-11 text-body-md rounded-xl"
            />
            {errors.phoneNumber && (
              <p className="text-caption text-error mt-1">{errors.phoneNumber.message}</p>
            )}
          </div>
        </div>

        {/* ── CITIZEN: address + city + state + ward ────────────────────── */}
        {role === UserRole.CITIZEN && (
          <div className="space-y-4 pt-2 border-t border-outline-variant/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-blue-500">location_on</span>
                Registered Location
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                className="h-8 text-xs font-bold rounded-lg flex items-center gap-1"
              >
                <span className={`material-symbols-outlined text-[16px] ${isLocating ? "animate-spin" : ""}`}>
                  my_location
                </span>
                {isLocating ? "Detecting…" : "Use my current location"}
              </Button>
            </div>

            {/* GPS Detection Review Banner */}
            {detectedLocation && (
              <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 space-y-2 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-blue-900 dark:text-blue-200 flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px] text-blue-600">near_me</span>
                    Location Detected
                  </span>
                  <span className="text-[10px] text-blue-700 dark:text-blue-300 font-mono">
                    {detectedLocation.latitude.toFixed(4)}, {detectedLocation.longitude.toFixed(4)}
                  </span>
                </div>
                <div className="text-xs text-blue-900 dark:text-blue-100 space-y-0.5 font-medium">
                  {detectedLocation.address && <p><strong>Address:</strong> {detectedLocation.address}</p>}
                  {detectedLocation.city && <p><strong>City:</strong> {detectedLocation.city}</p>}
                  {detectedLocation.state && <p><strong>State:</strong> {detectedLocation.state}</p>}
                  {detectedLocation.ward && <p><strong>Ward:</strong> {detectedLocation.ward}</p>}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={applyDetectedLocation}
                    className="h-7 text-xs bg-blue-600 text-white rounded-lg px-3 font-bold"
                  >
                    Use this location
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDetectedLocation(null)}
                    className="h-7 text-xs rounded-lg px-3 font-bold"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="profile-address" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                RESIDENTIAL ADDRESS
              </label>
              <Input
                id="profile-address"
                type="text"
                {...register("address")}
                placeholder="123, 4th Cross, Koramangala, Bengaluru"
                className="h-11 text-body-md rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-city" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  CITY
                </label>
                <Input
                  id="profile-city"
                  type="text"
                  {...register("city")}
                  placeholder="Bengaluru"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="profile-state" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  STATE
                </label>
                <Input
                  id="profile-state"
                  type="text"
                  {...register("state")}
                  placeholder="Karnataka"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-ward" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                ADMINISTRATIVE WARD (OPTIONAL)
              </label>
              <Select
                id="profile-ward"
                {...register("ward")}
                className="h-11 text-body-md rounded-xl"
              >
                {MUNICIPAL_WARDS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        {/* ── DEPARTMENT_OFFICER: dept + desig + office phone ── */}
        {role === UserRole.DEPARTMENT_OFFICER && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-dept" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  DEPARTMENT
                </label>
                <Input
                  id="profile-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Public Works Department"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="profile-desig" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  DESIGNATION
                </label>
                <Input
                  id="profile-desig"
                  type="text"
                  {...register("designation")}
                  placeholder="Senior Field Officer"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-office-phone" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                OFFICE PHONE
              </label>
              <Input
                id="profile-office-phone"
                type="tel"
                value={officePhone}
                onChange={(e) => setOfficePhone(e.target.value)}
                placeholder="+91 80 2356 7890"
                className="h-11 text-body-md rounded-xl"
              />
            </div>
          </>
        )}

        {/* ── EXECUTION_PROVIDER: company + license + operating ward ── */}
        {role === UserRole.EXECUTION_PROVIDER && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-company" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  COMPANY / AGENCY NAME
                </label>
                <Input
                  id="profile-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Apex Infra Pvt Ltd"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="profile-license" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  LICENSE NUMBER
                </label>
                <Input
                  id="profile-license"
                  type="text"
                  value={licenseNo}
                  onChange={(e) => setLicenseNo(e.target.value)}
                  placeholder="MUNI-LIC-2026-889"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-op-ward" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                PRIMARY OPERATING WARD
              </label>
              <Select
                id="profile-op-ward"
                value={operatingWard}
                onChange={(e) => setOperatingWard(e.target.value)}
                className="h-11 text-body-md rounded-xl"
              >
                {OPERATING_WARDS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </Select>
            </div>
          </>
        )}

        {/* ── GOVERNMENT_ANALYST: org + designation + region ──── */}
        {role === UserRole.GOVERNMENT_ANALYST && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-analyst-org" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  ORGANIZATION
                </label>
                <Input
                  id="profile-analyst-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Municipal Analytics Division"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>

              <div>
                <label htmlFor="profile-analyst-desig" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  DESIGNATION
                </label>
                <Input
                  id="profile-analyst-desig"
                  type="text"
                  {...register("designation")}
                  placeholder="Senior Data Analyst"
                  className="h-11 text-body-md rounded-xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-region" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                REGION
              </label>
              <Input
                id="profile-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="South Zone — Bengaluru"
                className="h-11 text-body-md rounded-xl"
              />
            </div>
          </>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-3 pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 font-bold rounded-xl shadow-md"
          >
            {isPending ? "Saving…" : "Save Changes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => reset()}
            className="rounded-xl font-semibold"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

/* ─── SecurityCard ────────────────────────────────────────────────────────── */

interface SecurityCardProps {
  isPending: boolean;
  onSubmit: (values: ChangePasswordFormValues) => void;
}

function SecurityCard({ isPending, onSubmit }: SecurityCardProps) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew,     setShowNew]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  });

  const newPassword = watch("newPassword") ?? "";
  const checks      = evaluatePassword(newPassword);
  const strength    = getStrength(checks);
  const strengthMeta = STRENGTH_META[strength];

  const handleFormSubmit = (values: ChangePasswordFormValues) => {
    onSubmit(values);
    reset();
  };

  return (
    <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md p-6 sm:p-8 space-y-6">
      <SectionHeader icon="lock" title="Security & Credentials" />

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Current Password */}
        <div>
          <label htmlFor="currentPassword" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CURRENT PASSWORD <span className="text-error">*</span>
          </label>
          <div className="relative">
            <Input
              id="currentPassword"
              type={showCurrent ? "text" : "password"}
              {...register("currentPassword")}
              placeholder="Enter current password"
              className="pr-10 h-11 text-body-md rounded-xl"
            />
            <button
              type="button"
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
              aria-label={showCurrent ? "Hide password" : "Show password"}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                {showCurrent ? "visibility_off" : "visibility"}
              </span>
            </button>
          </div>
          {errors.currentPassword && (
            <p className="text-caption text-error mt-1">{errors.currentPassword.message}</p>
          )}
        </div>

        {/* New Password & Confirm Password */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="newPassword" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              NEW PASSWORD <span className="text-error">*</span>
            </label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNew ? "text" : "password"}
                {...register("newPassword")}
                placeholder="At least 8 characters"
                className="pr-10 h-11 text-body-md rounded-xl"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
                aria-label={showNew ? "Hide password" : "Show password"}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showNew ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
            {errors.newPassword && (
              <p className="text-caption text-error mt-1">{errors.newPassword.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              CONFIRM PASSWORD <span className="text-error">*</span>
            </label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                {...register("confirmPassword")}
                placeholder="Re-enter new password"
                className="pr-10 h-11 text-body-md rounded-xl"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
                aria-label={showConfirm ? "Hide password" : "Show password"}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showConfirm ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-caption text-error mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>
        </div>

        {/* Strength Meter */}
        {newPassword && (
          <div className="p-3 rounded-2xl bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/40 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-on-surface-variant">Password Strength</span>
              <span className={`font-bold ${strengthMeta.color.replace("bg-", "text-")}`}>
                {strengthMeta.label}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className={`h-full ${strengthMeta.color} transition-all duration-300`}
                style={{
                  width:
                    strength === "weak" ? "25%" :
                    strength === "fair" ? "50%" :
                    strength === "good" ? "75%" : "100%",
                }}
              />
            </div>
          </div>
        )}

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 font-bold rounded-xl shadow-md"
          >
            {isPending ? "Updating…" : "Update Password"}
          </Button>
        </div>
      </form>
    </div>
  );
}

/* ─── NotificationCard ────────────────────────────────────────────────────── */

function NotificationCard() {
  const [emailNotifs,  setEmailNotifs]  = useState(true);
  const [smsNotifs,    setSmsNotifs]    = useState(true);
  const [inAppNotifs,  setInAppNotifs]  = useState(true);
  const [slaAlerts,    setSlaAlerts]    = useState(true);

  const handleToggle = (type: string, _val: boolean) => {
    toast.success(`${type} preference saved.`);
  };

  return (
    <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md p-6 sm:p-8 space-y-6">
      <SectionHeader icon="notifications" title="Notification Preferences" />

      <div className="space-y-3">
        {/* Email Notifications */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-low dark:bg-slate-800/60 border border-outline-variant/40">
          <div className="min-w-0 pr-4">
            <label htmlFor="switch-email" className="text-body-sm font-bold text-on-surface block cursor-pointer">
              Email Notifications
            </label>
            <p className="text-xs text-on-surface-variant mt-0.5 leading-snug">
              Receive updates on your reported complaints and city announcements via email.
            </p>
          </div>
          <Switch
            id="switch-email"
            checked={emailNotifs}
            onChange={(val) => { setEmailNotifs(val); handleToggle("Email", val); }}
          />
        </div>

        {/* SMS Notifications */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-low dark:bg-slate-800/60 border border-outline-variant/40">
          <div className="min-w-0 pr-4">
            <label htmlFor="switch-sms" className="text-body-sm font-bold text-on-surface block cursor-pointer">
              SMS Alerts
            </label>
            <p className="text-xs text-on-surface-variant mt-0.5 leading-snug">
              Get urgent SMS progress alerts for critical municipal issues.
            </p>
          </div>
          <Switch
            id="switch-sms"
            checked={smsNotifs}
            onChange={(val) => { setSmsNotifs(val); handleToggle("SMS", val); }}
          />
        </div>

        {/* In-App Push Notifications */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-low dark:bg-slate-800/60 border border-outline-variant/40">
          <div className="min-w-0 pr-4">
            <label htmlFor="switch-inapp" className="text-body-sm font-bold text-on-surface block cursor-pointer">
              In-App Push Notifications
            </label>
            <p className="text-xs text-on-surface-variant mt-0.5 leading-snug">
              Get real-time push notifications about your assignments and civic tasks.
            </p>
          </div>
          <Switch
            id="switch-inapp"
            checked={inAppNotifs}
            onChange={(val) => { setInAppNotifs(val); handleToggle("In-App Push", val); }}
          />
        </div>

        {/* SLA Breach Warnings */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-surface-container-low dark:bg-slate-800/60 border border-outline-variant/40">
          <div className="min-w-0 pr-4">
            <label htmlFor="switch-sla" className="text-body-sm font-bold text-on-surface block cursor-pointer">
              SLA Timeout & Escalation Warnings
            </label>
            <p className="text-xs text-on-surface-variant mt-0.5 leading-snug">
              Notify me when a complaint SLA enters critical 4-hour window.
            </p>
          </div>
          <Switch
            id="switch-sla"
            checked={slaAlerts}
            onChange={(val) => { setSlaAlerts(val); handleToggle("SLA Alert", val); }}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── ProfilePage ─────────────────────────────────────────────────────────── */

export function ProfilePage() {
  const { user: authUser } = useAuth();

  const { data: profileResponse, isLoading } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();

  const profile = profileResponse ?? authUser ?? null;

  const onProfileUpdate = (values: UpdateProfileFormValues) => {
    updateProfileMutation.mutate(values, {
      onSuccess: () => {
        toast.success("Profile updated successfully");
      },
      onError: (err: any) => {
        const msg = err.response?.data?.message || err.message || "Failed to update profile";
        toast.error(msg);
      },
    });
  };

  const onPasswordChange = (values: ChangePasswordFormValues) => {
    changePasswordMutation.mutate(values, {
      onSuccess: () => toast.success("Password changed successfully"),
      onError:   (err: any) => {
        const msg = err.response?.data?.message || err.message || "Failed to change password";
        toast.error(msg);
      },
    });
  };

  if (isLoading && !profile) {
    return (
      <div className="animate-pulse space-y-6 p-6" aria-busy="true" aria-label="Loading profile">
        <div className="h-8 w-40 bg-surface-variant rounded-lg" />
        <div className="flex gap-6">
          <div className="w-[30%] h-96 bg-surface-variant rounded-2xl" />
          <div className="flex-1 space-y-4">
            <div className="h-48 bg-surface-variant rounded-2xl" />
            <div className="h-48 bg-surface-variant rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 text-center space-y-3">
        <span className="material-symbols-outlined text-[48px] text-on-surface-variant/40" aria-hidden="true">
          account_circle
        </span>
        <p className="text-body-md text-on-surface-variant">Profile not found.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">My Profile</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Manage your account settings, personal details, and notification preferences.
          </p>
        </div>
      </header>

      {/* Main Layout: Left Sidebar + Right Content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* ── LEFT COLUMN: Profile Side Card ─────────────────────── */}
        <div className="w-full lg:w-[30%] shrink-0">
          <ProfileSideCard
            fullName={profile.fullName || ""}
            email={profile.email}
            phone={profile.phoneNumber ?? undefined}
            role={profile.role}
            status={profile.status}
            userId={profile.userId}
            avatarUrl={(profile as any).avatarUrl}
            onAvatarChange={(avatarUrl) => {
              updateProfileMutation.mutate({ fullName: profile.fullName, avatarUrl } as any);
            }}
          />
        </div>

        {/* ── RIGHT COLUMN: Three Cards ──────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Card 1 — Personal Information */}
          <PersonalInfoCard
            role={profile.role}
            defaultValues={{
              fullName: profile.fullName ?? "",
              phoneNumber: formatPhoneNumber(profile.phoneNumber ?? "+91 98765 43210"),
              address: profile.address ?? "",
              ward: profile.ward ?? "",
              city: profile.city ?? "Bengaluru",
              state: profile.state ?? "Karnataka",
              latitude: profile.latitude ?? undefined,
              longitude: profile.longitude ?? undefined,
              designation: profile.designation ?? "",
            }}
            isPending={updateProfileMutation.isPending}
            onSubmit={onProfileUpdate}
          />

          {/* Card 2 — Security */}
          <SecurityCard
            isPending={changePasswordMutation.isPending}
            onSubmit={onPasswordChange}
          />

          {/* Card 3 — Notification Preferences */}
          <NotificationCard />
        </div>
      </div>
    </div>
  );
}
