import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { isValidPhoneNumber } from "@/lib/phoneValidation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { MUNICIPAL_WARDS } from "@/constants/wards";

function checkPasswordStrength(password: string): { label: string; color: string; percent: number } {
  if (!password) return { label: "", color: "bg-slate-200", percent: 0 };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { label: "Weak", color: "bg-red-500", percent: 25 };
  if (score === 2) return { label: "Fair", color: "bg-amber-500", percent: 50 };
  if (score === 3) return { label: "Good", color: "bg-blue-500", percent: 75 };
  return { label: "Strong", color: "bg-emerald-500", percent: 100 };
}

export function CitizenRegistrationForm() {
  const navigate  = useNavigate();

  const [fullName, setFullName]               = useState("");
  const [email, setEmail]                     = useState("");
  const [phone, setPhone]                     = useState("");
  const [ward, setWard]                       = useState<string>(MUNICIPAL_WARDS[0]);
  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword]       = useState(false);
  const [agreedToTerms, setAgreedToTerms]     = useState(false);

  const [isSubmitting, setIsSubmitting]       = useState(false);
  const [errorMsg, setErrorMsg]               = useState<string | null>(null);

  const passwordStrength = checkPasswordStrength(password);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Form validations
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMsg("Please enter your full name (minimum 2 characters).");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMsg("Please enter a valid email address (e.g. name@domain.com).");
      return;
    }

    if (!phone.trim() || !isValidPhoneNumber(phone.trim(), true)) {
      setErrorMsg("Please enter a valid phone number (minimum 10 digits).");
      return;
    }

    if (!password || password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please verify your password confirmation.");
      return;
    }

    if (!agreedToTerms) {
      setErrorMsg("You must agree to the Terms and Conditions to create an account.");
      return;
    }

    setIsSubmitting(true);
    try {
      await apiClient.post("/users/register", {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: phone.trim(),
        password,
        ward,
      });

      // Auto-login after successful registration or redirect to login
      toast.success("Account created successfully! Please log in.");
      navigate("/login", { replace: true });
    } catch (err: any) {
      const isConflict = err.response?.status === 409;
      const detail =
        err.response?.data?.error?.message ||
        err.response?.data?.detail ||
        (isConflict
          ? "This email address is already registered."
          : "Registration failed. Please try again.");
      setErrorMsg(detail);
      toast.error(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-error-container text-on-error-container text-body-sm font-semibold flex items-center justify-between gap-2.5 animate-in fade-in duration-200"
        >
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
            <span>{errorMsg}</span>
          </div>
          {(errorMsg.toLowerCase().includes("already registered") || errorMsg.toLowerCase().includes("conflict")) && (
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="px-3 py-1 bg-primary text-on-primary rounded-lg text-xs font-bold shrink-0 hover:underline"
            >
              Log In &rsaquo;
            </button>
          )}
        </div>
      )}

      {/* Full Name */}
      <div>
        <label htmlFor="citizen-fullName" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
          FULL NAME <span className="text-error">*</span>
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
            person
          </span>
          <Input
            id="citizen-fullName"
            type="text"
            required
            autoFocus
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Aarav Sharma"
            className="pl-10 h-11 text-body-md rounded-xl"
          />
        </div>
      </div>

      {/* Email & Phone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="citizen-email" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            EMAIL ADDRESS <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              mail
            </span>
            <Input
              id="citizen-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
        </div>

        <div>
          <label htmlFor="citizen-phone" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            PHONE NUMBER <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              call
            </span>
            <Input
              id="citizen-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Ward Selection */}
      <div>
        <label htmlFor="citizen-ward" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
          MUNICIPALITY WARD
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none z-10" aria-hidden="true">
            domain
          </span>
          <Select
            id="citizen-ward"
            value={ward}
            onChange={(e) => setWard(e.target.value)}
            className="pl-10 h-11 text-body-md rounded-xl"
          >
            {MUNICIPAL_WARDS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Password & Confirm Password */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="citizen-password" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            PASSWORD <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              lock
            </span>
            <Input
              id="citizen-password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="pl-10 pr-10 h-11 text-body-md rounded-xl"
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
          {password && (
            <div className="mt-1.5 space-y-1">
              <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div className={`h-full ${passwordStrength.color} transition-all duration-300`} style={{ width: `${passwordStrength.percent}%` }} />
              </div>
              <p className="text-[10px] font-semibold text-on-surface-variant text-right">
                Strength: {passwordStrength.label}
              </p>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="citizen-confirmPassword" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CONFIRM PASSWORD <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              lock
            </span>
            <Input
              id="citizen-confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Terms Agreement Checkbox */}
      <div className="flex items-start gap-2 pt-1">
        <input
          type="checkbox"
          id="citizen-agreedToTerms"
          required
          checked={agreedToTerms}
          onChange={(e) => setAgreedToTerms(e.target.checked)}
          className="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4 mt-0.5 cursor-pointer"
        />
        <label htmlFor="citizen-agreedToTerms" className="text-body-sm text-on-surface-variant cursor-pointer select-none leading-tight">
          I agree to the{" "}
          <a href="#terms" onClick={(e) => e.preventDefault()} className="font-bold text-primary hover:underline">
            Terms and Conditions
          </a>{" "}
          and the{" "}
          <a href="#privacy" onClick={(e) => e.preventDefault()} className="font-bold text-primary hover:underline">
            Privacy Policy
          </a>{" "}
          of CivicSaathi.
        </label>
      </div>

      {/* Register Button */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isSubmitting}
        className="w-full h-11 font-semibold text-body-md rounded-xl shadow-md bg-blue-600 hover:bg-blue-700 text-white transition-all mt-3 flex items-center justify-center gap-2 disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
            Creating Account…
          </>
        ) : (
          <>
            Register as Citizen
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </>
        )}
      </Button>
    </form>
  );
}
