import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { authApi } from "../api";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

/**
 * // BACKEND INTEGRATION REQUIRED
 * // Endpoint: POST /api/v1/auth/reset-password
 * // Payload: { token: string, password: string }
 * // Response: { message: string }
 */
export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || !confirmPassword) {
      toast.error("Please fill in both password fields.");
      return;
    }
    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }
    if (!resetToken) {
      toast.error("Invalid or missing reset token.");
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ resetToken, newPassword: password });
      toast.success("Password reset successfully! Please login with your new password.");
      navigate(ROUTES.LOGIN);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to reset password.");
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
            Create a new strong password for your CivicSaathi account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rp-password" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
              NEW PASSWORD
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                lock
              </span>
              <Input
                id="rp-password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10 pr-10 h-11 text-body-md rounded-lg"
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
          </div>

          <div>
            <label htmlFor="rp-confirm" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
              CONFIRM NEW PASSWORD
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
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-10 pr-10 h-11 text-body-md rounded-lg"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={loading}
            className="w-full h-11 font-bold text-body-md rounded-lg shadow-md bg-blue-600 hover:bg-blue-700 text-white"
          >
            Update Password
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
