import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { authApi } from "../api";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

/**
 * // BACKEND INTEGRATION REQUIRED
 * // Endpoint: POST /api/v1/auth/forgot-password
 * // Payload: { email: string }
 * // Response: { message: string }
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your registered email address.");
      return;
    }
    setLoading(true);
    try {
      await authApi.forgotPassword({ email: email.trim() });
      setSubmitted(true);
      toast.success("Password reset link sent to your email!");
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to process forgot password request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/90 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md bg-surface rounded-2xl shadow-2xl p-8 border border-outline-variant/40 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto shadow-sm">
            <span className="material-symbols-outlined text-[28px]">lock_reset</span>
          </div>
          <h1 className="text-2xl font-extrabold text-on-surface">Forgot Password?</h1>
          <p className="text-body-sm text-on-surface-variant leading-relaxed">
            Enter your registered email address and we'll send you instructions to reset your password.
          </p>
        </div>

        {submitted ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-4">
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
              <span className="material-symbols-outlined text-[20px]">mark_email_read</span>
            </div>
            <div>
              <p className="text-body-sm font-bold text-emerald-900">Check your inbox</p>
              <p className="text-xs text-emerald-800 mt-1">
                We sent a password reset link to <strong className="font-semibold">{email}</strong>.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setSubmitted(false)}
              className="w-full text-xs font-semibold rounded-lg border-emerald-300 text-emerald-800 hover:bg-emerald-100"
            >
              Resend Email
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="fp-email" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                REGISTERED EMAIL
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                  mail
                </span>
                <Input
                  id="fp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. j.doe@city.gov"
                  className="pl-10 h-11 text-body-md rounded-lg"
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
              Send Reset Link
            </Button>
          </form>
        )}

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
