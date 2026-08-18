/**
 * FirstLoginPasswordPage
 *
 * Presented when a user logs in with a temporary administrator-issued password
 * and is required to set a permanent one before proceeding.
 *
 * Architecture
 * ────────────
 * FirstLoginPasswordPage
 *   ├── PasswordStrengthMeter   (pure UI – no side-effects)
 *   ├── PasswordRequirements    (pure UI – no side-effects)
 *   └── PasswordForm            (form state + submit handler)
 *
 * Integration note
 * ────────────────
 * The submit handler currently simulates success in the UI only.
 * When the backend exposes a "change-temporary-password" endpoint, replace
 * the TODO block inside `handleSubmit` with the real API call.
 * Do NOT add new AuthContext methods or hooks until the endpoint is ready.
 */

import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { changePassword } from "@/modules/profile/api";

/* ─── Types ─────────────────────────────────────────────────────────────── */

interface PasswordChecks {
  minLength:   boolean;
  hasUpper:    boolean;
  hasLower:    boolean;
  hasNumber:   boolean;
  hasSpecial:  boolean;
}

type StrengthLevel = "weak" | "fair" | "good" | "strong";

/* ─── Helpers ────────────────────────────────────────────────────────────── */

function evaluatePassword(password: string): PasswordChecks {
  return {
    minLength:  password.length >= 12,
    hasUpper:   /[A-Z]/.test(password),
    hasLower:   /[a-z]/.test(password),
    hasNumber:  /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

function getStrength(checks: PasswordChecks): StrengthLevel {
  const score = Object.values(checks).filter(Boolean).length;
  if (score <= 1) return "weak";
  if (score === 2) return "fair";
  if (score === 3 || score === 4) return "good";
  return "strong";
}

const STRENGTH_META: Record<StrengthLevel, { label: string; color: string; width: string }> = {
  weak:   { label: "Weak",   color: "bg-red-500",    width: "w-1/4" },
  fair:   { label: "Fair",   color: "bg-amber-400",  width: "w-2/4" },
  good:   { label: "Good",   color: "bg-blue-500",   width: "w-3/4" },
  strong: { label: "Strong", color: "bg-emerald-500", width: "w-full" },
};

/* ─── PasswordStrengthMeter ──────────────────────────────────────────────── */

interface StrengthMeterProps {
  password: string;
}

function PasswordStrengthMeter({ password }: StrengthMeterProps) {
  if (!password) return null;
  const checks   = evaluatePassword(password);
  const strength = getStrength(checks);
  const meta     = STRENGTH_META[strength];

  return (
    <div className="mt-2 space-y-1.5" aria-live="polite" aria-label={`Password strength: ${meta.label}`}>
      {/* Segmented bar */}
      <div className="flex gap-1 h-1.5">
        {(["weak", "fair", "good", "strong"] as StrengthLevel[]).map((level, i) => {
          const scores: Record<StrengthLevel, number> = { weak: 1, fair: 2, good: 3, strong: 4 };
          const currentScore = scores[strength];
          const filled = i < currentScore;
          const colors: Record<StrengthLevel, string> = {
            weak:   "bg-red-500",
            fair:   "bg-amber-400",
            good:   "bg-blue-500",
            strong: "bg-emerald-500",
          };
          return (
            <div
              key={level}
              className={`flex-1 rounded-full transition-all duration-300 ${
                filled ? colors[strength] : "bg-outline-variant/30"
              }`}
            />
          );
        })}
      </div>
      <p className={`text-[11px] font-semibold ${
        strength === "weak"   ? "text-red-600" :
        strength === "fair"   ? "text-amber-600" :
        strength === "good"   ? "text-blue-600" :
        "text-emerald-600"
      }`}>
        Strength: {meta.label}
      </p>
    </div>
  );
}

/* ─── PasswordRequirements ───────────────────────────────────────────────── */

interface RequirementsProps {
  checks: PasswordChecks;
  show: boolean;
}

const REQUIREMENTS: Array<{ key: keyof PasswordChecks; label: string }> = [
  { key: "minLength",  label: "Minimum 12 characters"    },
  { key: "hasUpper",   label: "One uppercase letter"     },
  { key: "hasLower",   label: "One lowercase letter"     },
  { key: "hasNumber",  label: "One number"               },
  { key: "hasSpecial", label: "One special character"    },
];

function PasswordRequirements({ checks, show }: RequirementsProps) {
  if (!show) return null;
  return (
    <div className="mt-4 p-4 rounded-xl bg-surface-container-low border border-outline-variant/50">
      <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-3">
        Requirements
      </p>
      <ul className="space-y-2" aria-label="Password requirements">
        {REQUIREMENTS.map(({ key, label }) => (
          <li key={key} className="flex items-center gap-2.5">
            {checks[key] ? (
              <span
                className="material-symbols-outlined text-[18px] text-emerald-600 shrink-0"
                aria-hidden="true"
              >
                check_circle
              </span>
            ) : (
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-variant/40 shrink-0"
                aria-hidden="true"
              >
                radio_button_unchecked
              </span>
            )}
            <span
              className={`text-body-sm transition-colors ${
                checks[key] ? "text-emerald-700 font-medium" : "text-on-surface-variant"
              }`}
            >
              {label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─── PasswordForm ───────────────────────────────────────────────────────── */

interface PasswordFormProps {
  onSuccess: () => void;
}

function PasswordForm({ onSuccess }: PasswordFormProps) {
  const { user, updateUser } = useAuth();
  const [tempPassword,    setTempPassword]    = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showTemp,        setShowTemp]        = useState(false);
  const [showNew,         setShowNew]         = useState(false);
  const [showConfirm,     setShowConfirm]     = useState(false);
  const [errorMsg,        setErrorMsg]        = useState<string | null>(null);
  const [isSubmitting,    setIsSubmitting]    = useState(false);

  const checks   = evaluatePassword(newPassword);
  const allMet   = Object.values(checks).every(Boolean);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!tempPassword) {
      setErrorMsg("Please enter your temporary password.");
      return;
    }
    if (!newPassword) {
      setErrorMsg("Please enter a new password.");
      return;
    }
    if (!allMet) {
      setErrorMsg("Your new password does not meet all requirements.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (!user?.userId) {
        throw new Error("User session not found. Please log in first.");
      }
      await changePassword(user.userId, {
        currentPassword: tempPassword,
        newPassword,
      });
      updateUser({ mustChangePassword: false });
      setIsSubmitting(false);
      onSuccess();
    } catch (err: any) {
      setIsSubmitting(false);
      const message =
        err?.response?.data?.error?.message ||
        err?.message ||
        "Failed to set new password. Please check your temporary password.";
      setErrorMsg(message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {/* Error banner */}
      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-error-container text-on-error-container text-body-sm font-medium flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            error
          </span>
          {errorMsg}
        </div>
      )}

      {/* ── Temporary Password ─────────────────────────────────────── */}
      <div>
        <label
          htmlFor="temp-password"
          className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block"
        >
          Temporary Password
        </label>
        <div className="relative">
          <span
            className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none"
            aria-hidden="true"
          >
            key
          </span>
          <Input
            id="temp-password"
            type={showTemp ? "text" : "password"}
            required
            autoComplete="current-password"
            value={tempPassword}
            onChange={(e) => setTempPassword(e.target.value)}
            placeholder="Enter temporary code"
            className="pl-10 pr-11 h-11 text-body-md rounded-lg"
            aria-describedby="temp-password-hint"
          />
          <button
            type="button"
            onClick={() => setShowTemp(!showTemp)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
            aria-label={showTemp ? "Hide temporary password" : "Show temporary password"}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {showTemp ? "visibility_off" : "visibility"}
            </span>
          </button>
        </div>
        <p id="temp-password-hint" className="text-[11px] text-on-surface-variant/70 mt-1 ml-0.5">
          Provided by your system administrator.
        </p>
      </div>

      {/* ── New Password ───────────────────────────────────────────── */}
      <div>
        <label
          htmlFor="new-password"
          className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block"
        >
          New Password
        </label>
        <div className="relative">
          <span
            className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none"
            aria-hidden="true"
          >
            lock
          </span>
          <Input
            id="new-password"
            type={showNew ? "text" : "password"}
            required
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Create secure password"
            className="pl-10 pr-11 h-11 text-body-md rounded-lg"
            aria-describedby="new-password-strength"
          />
          <button
            type="button"
            onClick={() => setShowNew(!showNew)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
            aria-label={showNew ? "Hide new password" : "Show new password"}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {showNew ? "visibility_off" : "visibility"}
            </span>
          </button>
        </div>

        {/* Live strength meter */}
        <div id="new-password-strength">
          <PasswordStrengthMeter password={newPassword} />
        </div>
      </div>

      {/* ── Confirm Password ───────────────────────────────────────── */}
      <div>
        <label
          htmlFor="confirm-password"
          className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block"
        >
          Confirm New Password
        </label>
        <div className="relative">
          <span
            className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none"
            aria-hidden="true"
          >
            lock
          </span>
          <Input
            id="confirm-password"
            type={showConfirm ? "text" : "password"}
            required
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat new password"
            className={`pl-10 pr-11 h-11 text-body-md rounded-lg ${
              confirmPassword && confirmPassword !== newPassword
                ? "border-error focus-visible:ring-error"
                : ""
            }`}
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
        {confirmPassword && confirmPassword !== newPassword && (
          <p className="text-[11px] text-error mt-1 ml-0.5" role="alert">
            Passwords do not match.
          </p>
        )}
      </div>

      {/* ── Requirements checklist ─────────────────────────────────── */}
      <PasswordRequirements checks={checks} show={newPassword.length > 0} />

      {/* ── Submit ─────────────────────────────────────────────────── */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isSubmitting}
        className="w-full h-11 font-semibold text-body-md rounded-lg shadow-md bg-blue-600 hover:bg-blue-700 text-white transition-colors mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <span className="material-symbols-outlined text-[20px] animate-spin" aria-hidden="true">
              progress_activity
            </span>
            Setting Password…
          </>
        ) : (
          <>
            Set Password &amp; Continue
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </>
        )}
      </Button>
    </form>
  );
}

/* ─── Success Screen ─────────────────────────────────────────────────────── */

function SuccessScreen({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="text-center space-y-5 py-4">
      <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
        <span className="material-symbols-outlined text-[36px]" aria-hidden="true">
          check_circle
        </span>
      </div>
      <div>
        <h3 className="text-title-lg font-bold text-on-surface">Password Updated</h3>
        <p className="text-body-sm text-on-surface-variant mt-1.5 max-w-xs mx-auto">
          Your permanent password has been set. You can now access your account.
        </p>
      </div>
      <Button
        variant="primary"
        size="lg"
        onClick={onContinue}
        className="w-full h-11 font-semibold text-body-md rounded-lg shadow-md bg-blue-600 hover:bg-blue-700 text-white transition-colors flex items-center justify-center gap-2"
      >
        Continue to Dashboard
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          arrow_forward
        </span>
      </Button>
    </div>
  );
}

/* ─── Page ───────────────────────────────────────────────────────────────── */

export function FirstLoginPasswordPage() {
  const navigate  = useNavigate();
  const [done, setDone] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100/90 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      {/* Card */}
      <div className="w-full max-w-md bg-surface rounded-2xl shadow-2xl border border-outline-variant/40 overflow-hidden">

        {/* ── Card Header ─────────────────────────────────────────── */}
        <div className="px-8 pt-8 pb-5 text-center border-b border-outline-variant/30">
          {/* Logo */}
          <div className="flex items-center justify-center gap-2.5 mb-1">
            <span className="material-symbols-outlined text-[28px] text-primary" aria-hidden="true">
              account_balance
            </span>
            <span className="text-2xl font-extrabold tracking-tight text-primary">
              CivicSaathi
            </span>
          </div>
          <p className="text-[10px] font-bold tracking-widest text-on-surface-variant uppercase">
            City Governance Portal
          </p>
        </div>

        {/* ── Card Body ───────────────────────────────────────────── */}
        <div className="px-8 py-7">
          {!done ? (
            <>
              {/* Security notice */}
              <div className="mb-6 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[22px] text-amber-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  security
                </span>
                <div>
                  <p className="text-body-sm font-bold text-amber-800">First-time login detected</p>
                  <p className="text-body-sm text-amber-700 mt-0.5 leading-snug">
                    For your security, you must replace the temporary password provided by your administrator.
                  </p>
                </div>
              </div>

              <PasswordForm onSuccess={() => setDone(true)} />
            </>
          ) : (
            <SuccessScreen onContinue={() => navigate("/dashboard")} />
          )}
        </div>

        {/* ── Card Footer ─────────────────────────────────────────── */}
        {!done && (
          <div className="px-8 py-4 bg-surface-container-low border-t border-outline-variant/30 flex flex-col items-center gap-1.5">
            <a
              href="#support"
              onClick={(e) => e.preventDefault()}
              className="flex items-center gap-1.5 text-body-sm font-semibold text-primary hover:underline"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                headset_mic
              </span>
              Contact IT Support
            </a>
            <p className="text-[10px] text-on-surface-variant/60 text-center">
              Official Municipal Gateway • Auth System v4.2
            </p>
          </div>
        )}
      </div>

      {/* Back to login link */}
      {!done && (
        <Link
          to={ROUTES.LOGIN}
          className="mt-5 flex items-center gap-1.5 text-body-sm text-on-surface-variant hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          Back to Login
        </Link>
      )}
    </div>
  );
}
