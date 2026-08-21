import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { authApi } from "../api";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordStrengthIndicator } from "@/components/ui/PasswordStrengthIndicator";

interface FieldErrors {
  password?: string;
  confirmPassword?: string;
  token?: string;
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token") || "";

  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword]       = useState(false);
  const [loading, setLoading]                 = useState(false);
  const [fieldErrors, setFieldErrors]         = useState<FieldErrors>({});
  const [errorMsg, setErrorMsg]               = useState<string | null>(null);

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};

    if (!resetToken) {
      errors.token = "Reset link is missing a security token. Please request a new link.";
    }

    if (!password) {
      errors.password = "Please enter a new password.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters long.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please re-enter your new password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match. Please re-enter.";
    }

    setFieldErrors(errors);

    const errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      const firstMsg = errors[errorKeys[0] as keyof FieldErrors] || "Please correct the highlighted fields.";
      setErrorMsg(firstMsg);
      toast.error(firstMsg);

      const firstId = errorKeys[0] === "password" ? "rp-password" : "rp-confirm";
      document.getElementById(firstId)?.focus();
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!validateForm()) return;

    setLoading(true);
    try {
      await authApi.resetPassword({ resetToken, newPassword: password });
      toast.success("Your password has been changed successfully. You can now log in!");
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err: any) {
      const genMsg = err.response?.data?.error?.message || err.response?.data?.detail || "Reset token is invalid, expired, or already used. Please request a new reset link.";
      setErrorMsg(genMsg);
      toast.error(genMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/90 dark:bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md bg-surface dark:bg-slate-900 rounded-2xl shadow-2xl p-8 border border-outline-variant/40 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-sm">
            <span className="material-symbols-outlined text-[28px]">key</span>
          </div>
          <h1 className="text-2xl font-extrabold text-on-surface">Reset Password</h1>
          <p className="text-body-sm text-on-surface-variant leading-relaxed">
            Create a new password for your CivicSaathi account.
          </p>
        </div>

        {!resetToken && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-body-xs font-semibold flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[20px] shrink-0 text-amber-600">warning</span>
            <span>No reset token detected in URL. Please use the exact link sent to your email.</span>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="p-3.5 rounded-xl bg-red-600 text-white text-body-sm font-semibold flex items-center gap-2.5 shadow-md animate-in fade-in duration-200">
            <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="rp-password" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
              NEW PASSWORD <span className="text-error">*</span>
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                lock
              </span>
              <Input
                id="rp-password"
                type={showPassword ? "text" : "password"}
                required
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                placeholder="Minimum 8 characters"
                className={`pl-10 pr-10 h-11 text-body-md rounded-lg ${fieldErrors.password ? "border-red-500 focus:ring-red-500" : ""}`}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "rp-password-error" : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors z-10"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
            {fieldErrors.password && (
              <p id="rp-password-error" className="text-body-xs font-semibold text-red-600 mt-1">
                {fieldErrors.password}
              </p>
            )}
            {password && !fieldErrors.password && <PasswordStrengthIndicator password={password} />}
          </div>

          <div>
            <label htmlFor="rp-confirm" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
              CONFIRM NEW PASSWORD <span className="text-error">*</span>
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                lock_clock
              </span>
              <Input
                id="rp-confirm"
                type={showPassword ? "text" : "password"}
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                }}
                placeholder="Re-enter new password"
                className={`pl-10 pr-10 h-11 text-body-md rounded-lg ${fieldErrors.confirmPassword ? "border-red-500 focus:ring-red-500" : ""}`}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={fieldErrors.confirmPassword ? "rp-confirm-error" : undefined}
              />
            </div>
            {fieldErrors.confirmPassword && (
              <p id="rp-confirm-error" className="text-body-xs font-semibold text-red-600 mt-1">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={loading}
            className="w-full h-11 font-bold text-body-md rounded-lg shadow-md bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
                Updating Password…
              </>
            ) : (
              "Update Password"
            )}
          </Button>
        </form>

        <div className="pt-4 border-t border-outline-variant/40 text-center">
          <Link
            to={ROUTES.LOGIN}
            className="text-body-sm font-bold text-primary hover:underline inline-flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
