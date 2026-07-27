/**
 * ProfilePage — modernized presentation layer.
 *
 * Architecture
 * ────────────
 * ProfilePage
 *   ├── ProfileSideCard      (avatar, name, role badge, IDs, read-only fields, edit photo)
 *   ├── PersonalInfoCard     (editable fields, role-aware, uses existing useUpdateProfile)
 *   ├── SecurityCard         (password change, strength meter, uses existing useChangePassword)
 *   └── NotificationCard     (email + in-app switches, isolated TODO for backend)
 *
 * Business logic UNCHANGED
 * ────────────────────────
 * - useProfile / useUpdateProfile / useChangePassword hooks — identical
 * - updateProfileSchema / changePasswordSchema — identical
 * - toast.success / toast.error from sonner — identical
 * - AuthContext not modified
 * - API contracts not modified
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import { useProfile, useUpdateProfile, useChangePassword } from "../hooks/useProfile";
import {
  updateProfileSchema,
  changePasswordSchema,
  type UpdateProfileFormValues,
  type ChangePasswordFormValues,
} from "../schemas";
import { UserRole } from "@/types/enums";
import { MUNICIPAL_WARDS, OPERATING_WARDS } from "@/mocks/data/wards.data";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Switch } from "@/components/ui/Switch";

/* ─── Password strength helpers (same logic as FirstLoginPasswordPage) ──── */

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
  }
}

function getRoleLabel(role: UserRole): string {
  switch (role) {
    case UserRole.CITIZEN:            return "Citizen";
    case UserRole.DEPARTMENT_OFFICER: return "Department Officer";
    case UserRole.EXECUTION_PROVIDER: return "Execution Provider";
    case UserRole.GOVERNMENT_ANALYST: return "Government Analyst";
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
      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">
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
      <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
        {label}
      </p>
      <div className="flex items-center gap-2 text-body-sm text-on-surface">
        <span className="material-symbols-outlined text-[16px] text-on-surface-variant/60 shrink-0" aria-hidden="true">
          {icon}
        </span>
        <span>{value}</span>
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
}

function ProfileSideCard({ fullName, email, phone, role, status, userId }: ProfileSideCardProps) {
  const initials = getInitials(fullName);

  return (
    <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden">
      {/* Avatar block */}
      <div className="bg-gradient-to-br from-blue-50 to-blue-100/60 px-6 pt-8 pb-6 flex flex-col items-center text-center border-b border-outline-variant/30">
        {/* Custom avatar with 2-letter initials */}
        <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center text-on-primary text-2xl font-extrabold uppercase select-none shadow-md">
          {initials}
        </div>
        <h2 className="mt-4 text-title-lg font-bold text-on-surface leading-tight">{fullName}</h2>
        <div className="mt-2">
          <Badge tone={getRoleBadgeTone(role)}>
            {getRoleLabel(role)}
          </Badge>
        </div>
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
        <div>
          <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
            Account Status
          </p>
          <div className="flex items-center gap-2">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                status === "ACTIVE" ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span className={`text-body-sm font-semibold ${status === "ACTIVE" ? "text-emerald-700" : "text-amber-700"}`}>
              {status === "ACTIVE" ? "Active" : status}
            </span>
          </div>
        </div>
      </div>

      {/* Edit photo */}
      <div className="px-6 py-4">
        <Button
          variant="outline"
          size="md"
          className="w-full border-outline-variant/60 text-on-surface hover:bg-surface-container-low gap-2"
          onClick={() => {
            // TODO: Implement photo upload when backend endpoint is available.
            // Example: await profileApi.uploadAvatar(file);
          }}
        >
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
            photo_camera
          </span>
          Edit Photo
        </Button>
      </div>
    </div>
  );
}

/* ─── PersonalInfoCard ────────────────────────────────────────────────────── */

interface PersonalInfoCardProps {
  role:         UserRole;
  defaultValues: UpdateProfileFormValues;
  isPending:    boolean;
  onSubmit:     (values: UpdateProfileFormValues) => void;
}

function PersonalInfoCard({ role, defaultValues, isPending, onSubmit }: PersonalInfoCardProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    values: defaultValues,
  });

  // Role-specific extra fields (local state — isolated from the existing API contract)
  const [address,        setAddress]        = useState("");
  const [ward,           setWard]           = useState(MUNICIPAL_WARDS[0]);
  const [organization,   setOrganization]   = useState("");
  const [serviceCategory, setServiceCategory] = useState("Road Repair & Potholes");
  const [operatingWards, setOperatingWards] = useState(OPERATING_WARDS[0]);
  const [department,     setDepartment]     = useState("");
  const [designation,    setDesignation]    = useState("");
  const [officePhone,    setOfficePhone]    = useState("");
  const [region,         setRegion]         = useState("");

  const SERVICE_CATEGORIES = [
    "Road Repair & Potholes",
    "Street Lighting & Electrical",
    "Sanitation & Solid Waste Management",
    "Water Supply & Pipeline Repairs",
    "Parks & Public Infrastructure",
  ];

  return (
    <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6">
      <SectionHeader icon="person" title="Personal Information" />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {/* Full Name & Phone — common to all roles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-fullName" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              Full Name
            </label>
            <Input
              id="profile-fullName"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              error={!!errors.fullName}
              {...register("fullName")}
              className="h-11 text-body-md rounded-lg"
            />
            {errors.fullName && (
              <p className="text-[11px] text-error mt-1">{errors.fullName.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="profile-phone" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              Phone Number
            </label>
            <Input
              id="profile-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              error={!!errors.phone}
              {...register("phone")}
              className="h-11 text-body-md rounded-lg"
            />
            {errors.phone && (
              <p className="text-[11px] text-error mt-1">{errors.phone.message}</p>
            )}
          </div>
        </div>

        {/* ── CITIZEN: address + ward ──────────────────────────── */}
        {role === UserRole.CITIZEN && (
          <>
            <div>
              <label htmlFor="profile-address" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                Residential Address
              </label>
              <textarea
                id="profile-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={3}
                placeholder="123, 4th Cross, Koramangala, Bengaluru"
                className="flex w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-body-md text-on-surface placeholder:text-on-surface-variant/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary resize-none"
              />
              {/* TODO: wire to backend UpdateProfileRequest when 'address' field is added to the DTO */}
            </div>

            <div>
              <label htmlFor="profile-ward" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                Administrative Ward
              </label>
              <Select
                id="profile-ward"
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="h-11 text-body-md rounded-lg"
              >
                {MUNICIPAL_WARDS.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </Select>
              {/* TODO: wire to backend UpdateProfileRequest when 'ward' field is added to the DTO */}
            </div>
          </>
        )}

        {/* ── EXECUTION_PROVIDER: org + service + operating wards ── */}
        {role === UserRole.EXECUTION_PROVIDER && (
          <>
            <div>
              <label htmlFor="profile-org" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                Organization / Company
              </label>
              <Input
                id="profile-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="Apex Infra Solutions Ltd"
                className="h-11 text-body-md rounded-lg"
              />
              {/* TODO: wire to backend when org field added */}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-service-cat" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Service Category
                </label>
                <Select
                  id="profile-service-cat"
                  value={serviceCategory}
                  onChange={(e) => setServiceCategory(e.target.value)}
                  className="h-11 text-body-md rounded-lg"
                >
                  {SERVICE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>

              <div>
                <label htmlFor="profile-op-wards" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Operating Wards
                </label>
                <Select
                  id="profile-op-wards"
                  value={operatingWards}
                  onChange={(e) => setOperatingWards(e.target.value)}
                  className="h-11 text-body-md rounded-lg"
                >
                  {OPERATING_WARDS.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                </Select>
              </div>
            </div>
          </>
        )}

        {/* ── DEPARTMENT_OFFICER: department + designation + office phone ── */}
        {role === UserRole.DEPARTMENT_OFFICER && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-dept" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Department
                </label>
                <Input
                  id="profile-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Public Works Department"
                  className="h-11 text-body-md rounded-lg"
                />
                {/* TODO: wire to backend when 'department' field added */}
              </div>

              <div>
                <label htmlFor="profile-desig" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Designation
                </label>
                <Input
                  id="profile-desig"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Senior Field Officer"
                  className="h-11 text-body-md rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-office-phone" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                Office Phone
              </label>
              <Input
                id="profile-office-phone"
                type="tel"
                value={officePhone}
                onChange={(e) => setOfficePhone(e.target.value)}
                placeholder="+91 80 2356 7890"
                className="h-11 text-body-md rounded-lg"
              />
            </div>
          </>
        )}

        {/* ── GOVERNMENT_ANALYST: org + designation + region ──── */}
        {role === UserRole.GOVERNMENT_ANALYST && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-analyst-org" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Organization
                </label>
                <Input
                  id="profile-analyst-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Municipal Analytics Division"
                  className="h-11 text-body-md rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="profile-analyst-desig" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  Designation
                </label>
                <Input
                  id="profile-analyst-desig"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Senior Data Analyst"
                  className="h-11 text-body-md rounded-lg"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-region" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                Region
              </label>
              <Input
                id="profile-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="South Zone — Bengaluru"
                className="h-11 text-body-md rounded-lg"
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
            className="bg-blue-600 hover:bg-blue-700 text-white px-6"
          >
            {isPending ? "Saving…" : "Save Changes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => reset()}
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
  onSubmit:  (values: ChangePasswordFormValues) => void;
}

function SecurityCard({ isPending, onSubmit }: SecurityCardProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  });

  const [showNew,     setShowNew]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const newPasswordValue = watch("newPassword") ?? "";
  const checks           = evaluatePassword(newPasswordValue);
  const strength         = getStrength(checks);
  const meta             = STRENGTH_META[strength];

  const strengthPercent: Record<StrengthLevel, number> = {
    weak: 25, fair: 50, good: 75, strong: 100,
  };

  return (
    <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6">
      <SectionHeader icon="shield" title="Security" />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* New password */}
          <div>
            <label htmlFor="sec-newPassword" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              New Password
            </label>
            <div className="relative">
              <Input
                id="sec-newPassword"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create secure password"
                error={!!errors.newPassword}
                {...register("newPassword")}
                className="h-11 text-body-md rounded-lg pr-11"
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
              <p className="text-[11px] text-error mt-1">{errors.newPassword.message}</p>
            )}

            {/* Strength meter */}
            {newPasswordValue && (
              <div className="mt-2 space-y-1.5" aria-live="polite">
                <div className="h-1.5 rounded-full bg-outline-variant/30 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${meta.color}`}
                    style={{ width: `${strengthPercent[strength]}%` }}
                  />
                </div>
                <p className={`text-[11px] font-semibold ${
                  strength === "weak"  ? "text-red-600"    :
                  strength === "fair"  ? "text-amber-600"  :
                  strength === "good"  ? "text-blue-600"   :
                  "text-emerald-600"
                }`}>
                  Password Strength: {meta.label}
                </p>
                <p className="text-[10px] text-on-surface-variant/70">Must be 8+ characters</p>
              </div>
            )}
          </div>

          {/* Confirm password */}
          <div>
            <label htmlFor="sec-confirmPassword" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
              Confirm Password
            </label>
            <div className="relative">
              <Input
                id="sec-confirmPassword"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat new password"
                error={!!errors.confirmPassword}
                {...register("confirmPassword")}
                className="h-11 text-body-md rounded-lg pr-11"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showConfirm ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-[11px] text-error mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>
        </div>

        <div className="pt-1">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6"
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
  const [inAppNotifs,  setInAppNotifs]  = useState(true);

  // TODO: Load/save notification preferences via backend endpoint when available.
  // Example: await profileApi.updateNotificationPreferences({ emailNotifs, inAppNotifs });

  return (
    <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6">
      <SectionHeader icon="notifications" title="Notification Preferences" />

      <div className="space-y-3">
        {/* Email Notifications */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
          <div className="min-w-0 pr-4">
            <label htmlFor="switch-email" className="text-body-sm font-semibold text-on-surface block cursor-pointer">
              Email Notifications
            </label>
            <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">
              Receive updates on your reported complaints and city news via email.
            </p>
          </div>
          <Switch
            id="switch-email"
            checked={emailNotifs}
            onChange={setEmailNotifs}
          />
        </div>

        {/* In-App Notifications */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-surface-container-low border border-outline-variant/40">
          <div className="min-w-0 pr-4">
            <label htmlFor="switch-inapp" className="text-body-sm font-semibold text-on-surface block cursor-pointer">
              In-App Notifications
            </label>
            <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">
              Get real-time push notifications about your assignments and civic tasks.
            </p>
          </div>
          <Switch
            id="switch-inapp"
            checked={inAppNotifs}
            onChange={setInAppNotifs}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── ProfilePage ─────────────────────────────────────────────────────────── */

export function ProfilePage() {
  const { user: authUser } = useAuth();

  // ── Existing hooks — unchanged ──────────────────────────────────────────
  const { data: profileResponse, isLoading } = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();

  // Prefer API profile data; fall back to AuthContext for display while loading
  const profile = profileResponse?.data ?? authUser ?? null;

  // ── Existing submit handlers — unchanged ────────────────────────────────
  const onProfileUpdate = (values: UpdateProfileFormValues) => {
    updateProfileMutation.mutate(values, {
      onSuccess: () => toast.success("Profile updated successfully"),
      onError:   () => toast.error("Failed to update profile"),
    });
  };

  const onPasswordChange = (values: ChangePasswordFormValues) => {
    changePasswordMutation.mutate(values, {
      onSuccess: () => toast.success("Password changed successfully"),
      onError:   () => toast.error("Failed to change password"),
    });
  };

  // ── Loading skeleton ─────────────────────────────────────────────────────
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
    <div className="space-y-6 pb-10">
      {/* Page header */}
      <header>
        <h1 className="text-title-xl font-bold text-on-surface">My Profile</h1>
        <p className="text-body-md text-on-surface-variant mt-0.5">
          Manage your account settings and preferences.
        </p>
      </header>

      {/* Main layout: left sidebar + right content */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* ── LEFT COLUMN: Profile Side Card ─────────────────────── */}
        <div className="w-full lg:w-[30%] shrink-0">
          <ProfileSideCard
            fullName={profile.fullName}
            email={profile.email}
            phone={profile.phone}
            role={profile.role}
            status={profile.status}
            userId={profile.userId}
          />
        </div>

        {/* ── RIGHT COLUMN: Three cards ──────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Card 1 — Personal Information */}
          <PersonalInfoCard
            role={profile.role}
            defaultValues={{
              fullName: profile.fullName ?? "",
              phone:    profile.phone    ?? "",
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
