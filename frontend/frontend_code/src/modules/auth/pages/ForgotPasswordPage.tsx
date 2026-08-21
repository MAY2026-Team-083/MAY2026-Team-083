import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { authApi } from "../api";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

interface FieldErrors {
  email?: string;
}

export function ForgotPasswordPage() {
  const [email, setEmail]             = useState("");
  const [submitted, setSubmitted]     = useState(false);
  const [loading, setLoading]         = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMsg, setErrorMsg]       = useState<string | null>(null);

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Please enter your registered email address.";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        errors.email = "Please enter a valid email address format.";
      }
    }

    setFieldErrors(errors);

    if (errors.email) {
      setErrorMsg(errors.email);
      toast.error(errors.email);
      document.getElementById("fp-email")?.focus();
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
      await authApi.forgotPassword({ email: email.trim() });
      setSubmitted(true);
      toast.success("Password reset request received. Check your inbox!");
    } catch (err: any) {
      // Always show generic success notice to prevent account enumeration
      setSubmitted(true);
      toast.success("Password reset request received. Check your inbox!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/90 dark:bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md bg-surface dark:bg-slate-900 rounded-2xl shadow-2xl p-8 border border-outline-variant/40 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto shadow-sm">
            <span className="material-symbols-outlined text-[28px]">lock_reset</span>
          </div>
          <h1 className="text-2xl font-extrabold text-on-surface">Forgot Password?</h1>
          <p className="text-body-sm text-on-surface-variant leading-relaxed">
            Enter your registered email address and we'll send you instructions to reset your password.
          </p>
        </div>

        {submitted ? (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/60 rounded-xl p-5 text-center space-y-4 animate-in fade-in">
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-sm">
              <span className="material-symbols-outlined text-[20px]">mark_email_read</span>
            </div>
            <div>
              <p className="text-body-sm font-bold text-emerald-900 dark:text-emerald-200">Check your email</p>
              <p className="text-xs text-emerald-800 dark:text-emerald-300 mt-1 leading-relaxed">
                If an account exists for <strong className="font-bold">{email}</strong>, a password reset link has been sent.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => {
                setSubmitted(false);
                setEmail("");
              }}
              className="w-full text-xs font-bold rounded-lg border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
            >
              Reset Another Email
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {errorMsg && (
              <div role="alert" className="p-3.5 rounded-xl bg-red-600 text-white text-body-sm font-semibold flex items-center gap-2.5 shadow-md animate-in fade-in duration-200">
                <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label htmlFor="fp-email" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block mb-1.5">
                REGISTERED EMAIL <span className="text-error">*</span>
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                  mail
                </span>
                <Input
                  id="fp-email"
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="e.g. j.doe@city.gov"
                  className={`pl-10 h-11 text-body-md rounded-lg ${fieldErrors.email ? "border-red-500 focus:ring-red-500" : ""}`}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? "fp-email-error" : undefined}
                />
              </div>
              {fieldErrors.email && (
                <p id="fp-email-error" className="text-body-xs font-semibold text-red-600 mt-1">
                  {fieldErrors.email}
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
                  Sending Reset Link…
                </>
              ) : (
                "Send Reset Link"
              )}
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
