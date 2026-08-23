import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import { formatPhoneNumber } from "@/lib/phoneValidation";
import { authApi } from "@/modules/auth/api";
import { useProfile, useUpdateProfile } from "../hooks/useProfile";
import {
  updateProfileSchema,
  type UpdateProfileFormValues,
} from "../schemas";
import type { UpdateProfileRequest } from "../types";
import { UserRole } from "@/types/enums";
import { OPERATING_WARDS } from "@/constants/wards";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Switch } from "@/components/ui/Switch";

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
}

function ProfileSideCard({ fullName, email, phone, role, status, userId }: ProfileSideCardProps) {
  const initials = getInitials(fullName || "User");

  const handlePhotoClick = () => {
    toast.info("Profile photo upload is currently disabled in this environment.", {
      description: "Avatar images use default initials generated from user full name.",
    });
  };

  return (
    <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md overflow-hidden">
      {/* Avatar block */}
      <div className="bg-gradient-to-br from-blue-50/80 to-blue-100/60 dark:from-slate-800 dark:to-slate-900/90 px-6 pt-8 pb-6 flex flex-col items-center text-center border-b border-outline-variant/30">
        <div className="relative group">
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center text-3xl font-black uppercase select-none shadow-lg">
            {initials}
          </div>

          <button
            type="button"
            onClick={handlePhotoClick}
            className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-surface dark:bg-slate-800 text-primary border border-outline-variant/60 flex items-center justify-center shadow-md cursor-pointer hover:scale-110 transition-transform"
            title="Upload photo disabled"
          >
            <span className="material-symbols-outlined text-[16px]">photo_camera</span>
          </button>
        </div>

        <h2 className="mt-4 text-title-lg font-black text-on-surface leading-tight">{fullName}</h2>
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
    designation?: string;
  };
  isPending: boolean;
  onSubmit: (values: UpdateProfileFormValues) => void;
}

function PersonalInfoCard({ role, defaultValues, isPending, onSubmit }: PersonalInfoCardProps) {
  const {
    register,
    handleSubmit,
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
              className={`h-11 text-body-md rounded-xl ${errors.fullName ? "border-red-500 focus:ring-red-500" : ""}`}
            />
            {errors.fullName && (
              <p className="text-xs text-red-600 font-semibold mt-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">error</span>
                {errors.fullName.message}
              </p>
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
              className={`h-11 text-body-md rounded-xl ${errors.phoneNumber ? "border-red-500 focus:ring-red-500" : ""}`}
            />
            {errors.phoneNumber && (
              <p className="text-xs text-red-600 font-semibold mt-1 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">error</span>
                {errors.phoneNumber.message}
              </p>
            )}
          </div>
        </div>

        {/* ── CITIZEN: address ────────────────────── */}
        {role === UserRole.CITIZEN && (
          <div className="space-y-4">
            <div>
              <label htmlFor="profile-address" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                RESIDENTIAL ADDRESS
              </label>
              <Input
                id="profile-address"
                type="text"
                {...register("address")}
                placeholder="123, 4th Cross, Koramangala, Bengaluru"
                className={`h-11 text-body-md rounded-xl ${errors.address ? "border-red-500 focus:ring-red-500" : ""}`}
              />
              {errors.address && (
                <p className="text-xs text-red-600 font-semibold mt-1 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">error</span>
                  {errors.address.message}
                </p>
              )}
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
                {errors.designation && (
                  <p className="text-xs text-red-600 font-semibold mt-1">{errors.designation.message}</p>
                )}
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
                {errors.designation && (
                  <p className="text-xs text-red-600 font-semibold mt-1">{errors.designation.message}</p>
                )}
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
            disabled={isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-60"
          >
            {isPending ? "Saving…" : "Save Changes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => reset()}
            disabled={isPending}
            className="rounded-xl font-semibold cursor-pointer"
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
  userEmail: string;
}

function SecurityCard({ userEmail }: SecurityCardProps) {
  const [sending, setSending] = useState(false);
  const [sent, setSent]       = useState(false);

  const handleSendResetLink = async () => {
    setSending(true);
    try {
      await authApi.forgotPassword({ email: userEmail });
      setSent(true);
      toast.success("Password reset instructions sent to your email!");
    } catch (err: any) {
      toast.error(err.message || "Failed to send password reset email.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md p-6 sm:p-8 space-y-6">
      <SectionHeader icon="lock" title="Security & Credentials" />

      <div className="space-y-4">
        <div>
          <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest mb-1">
            REGISTERED EMAIL ADDRESS
          </p>
          <div className="flex items-center gap-2 text-body-md font-semibold text-on-surface">
            <span className="material-symbols-outlined text-[18px] text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true">
              mail
            </span>
            <span>{userEmail}</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/60 space-y-2">
          <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200 font-bold text-body-sm">
            <span className="material-symbols-outlined text-[18px] text-blue-600 dark:text-blue-400">
              shield
            </span>
            <span>Secure Email Password Reset</span>
          </div>
          <p className="text-xs text-blue-800/90 dark:text-blue-300/90 leading-relaxed">
            To protect your account, password changes are completed through a secure email verification link.
          </p>
        </div>

        {sent ? (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-start gap-2.5 animate-in fade-in">
            <span className="material-symbols-outlined text-[20px] text-emerald-600 shrink-0">
              mark_email_read
            </span>
            <div>
              <p className="font-bold">Password reset instructions sent!</p>
              <p className="text-emerald-800 dark:text-emerald-300 mt-0.5">
                Password reset instructions have been sent to your registered email address (<strong className="font-bold">{userEmail}</strong>). Please check your inbox.
              </p>
            </div>
          </div>
        ) : (
          <div className="pt-2">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={handleSendResetLink}
              disabled={sending}
              isLoading={sending}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-60 flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              {sending ? "Sending Link…" : "Send Password Reset Link"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── NotificationCard ────────────────────────────────────────────────────── */

interface NotificationCardProps {
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  slaWarnings?: boolean;
  isPending: boolean;
  onToggle: (req: UpdateProfileRequest, label: string) => void;
}

function NotificationCard({
  emailNotifications = true,
  pushNotifications = true,
  slaWarnings = true,
  isPending,
  onToggle,
}: NotificationCardProps) {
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
            checked={emailNotifications}
            disabled={isPending}
            onChange={(val) => onToggle({ emailNotifications: val }, "Email Notifications")}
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
            checked={pushNotifications}
            disabled={isPending}
            onChange={(val) => onToggle({ pushNotifications: val }, "In-App Push Notifications")}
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
            checked={slaWarnings}
            disabled={isPending}
            onChange={(val) => onToggle({ slaWarnings: val }, "SLA Escalation Warnings")}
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

  const onTogglePreference = (req: UpdateProfileRequest, label: string) => {
    updateProfileMutation.mutate(req, {
      onSuccess: () => {
        toast.success(`${label} preference updated`);
      },
      onError: (err: any) => {
        const msg = err.response?.data?.message || err.message || `Failed to update ${label}`;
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
              designation: profile.designation ?? "",
            }}
            isPending={updateProfileMutation.isPending}
            onSubmit={onProfileUpdate}
          />

          {/* Card 2 — Security & Credentials */}
          <SecurityCard userEmail={profile.email} />

          {/* Card 3 — Notification Preferences */}
          <NotificationCard
            emailNotifications={profile.emailNotifications ?? true}
            pushNotifications={profile.pushNotifications ?? true}
            slaWarnings={profile.slaWarnings ?? true}
            isPending={updateProfileMutation.isPending}
            onToggle={onTogglePreference}
          />
        </div>
      </div>
    </div>
  );
}
