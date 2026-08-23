import { useState, useRef, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { isValidPhoneNumber, normalizePhoneNumber } from "@/lib/phoneValidation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import {
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
  ALL_INDIAN_STATES_AND_UTS,
  isCityInState,
  normalizeCityName,
} from "@/constants/locations";
import { ROUTES } from "@/config/routes";
import { PasswordStrengthIndicator } from "@/components/ui/PasswordStrengthIndicator";

export function CitizenRegistrationForm() {
  const navigate = useNavigate();
  const isSubmittingRef = useRef(false);

  const [fullName, setFullName]               = useState("");
  const [email, setEmail]                     = useState("");
  const [phone, setPhone]                     = useState("");
  const [address, setAddress]                 = useState("");
  const [city, setCity]                       = useState("");
  const [stateVal, setStateVal]               = useState("");
  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword]       = useState(false);
  const [agreedToTerms, setAgreedToTerms]     = useState(false);

  const [isSubmitting, setIsSubmitting]       = useState(false);
  const [errorMsg, setErrorMsg]               = useState<string | null>(null);
  const [fieldErrors, setFieldErrors]         = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const trimmedName = fullName.trim();

    // 1. Full Name Validation
    if (!trimmedName) {
      errors.fullName = "Please enter your full name.";
    } else if (trimmedName.length < 2) {
      errors.fullName = "Full name must be at least 2 characters long.";
    } else if (!/[A-Za-z]/.test(trimmedName)) {
      errors.fullName = "Full name must contain valid name letters.";
    }

    // 2. Email Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = "Please enter your email address.";
    } else if (!emailRegex.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address.";
    }

    // 3. Phone Number Validation
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      errors.phone = "Please enter your phone number.";
    } else if (!isValidPhoneNumber(trimmedPhone, true)) {
      errors.phone = "Phone number must contain between 10 and 15 valid digits.";
    }

    // 4. City Validation
    const trimmedCity = city.trim();
    if (!trimmedCity) {
      errors.city = "Please enter your city.";
    } else if (trimmedCity.length < 2) {
      errors.city = "City name must be at least 2 characters long.";
    }

    // 5. State / UT Validation
    const trimmedState = stateVal.trim();
    if (!trimmedState) {
      errors.stateVal = "Please select your state or union territory.";
    } else if (!ALL_INDIAN_STATES_AND_UTS.includes(trimmedState as any)) {
      errors.stateVal = "Please select a valid state or union territory.";
    }

    // 6. City ↔ State Consistency Validation
    if (trimmedCity && trimmedCity.length >= 2 && trimmedState && ALL_INDIAN_STATES_AND_UTS.includes(trimmedState as any)) {
      const check = isCityInState(trimmedCity, trimmedState);
      if (!check.valid) {
        if (check.isUnknownCity) {
          errors.city = `Please enter a recognized Indian city.`;
        } else if (check.actualState) {
          const normCity = normalizeCityName(trimmedCity);
          errors.city = `City "${normCity}" does not belong to "${trimmedState}" (it is in ${check.actualState}).`;
        }
      }
    }

    // 7. Password Validation
    if (!password) {
      errors.password = "Please enter a password.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }

    // 8. Confirm Password Validation
    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    // 9. Terms Checkbox Validation
    if (!agreedToTerms) {
      errors.terms = "Please accept the Terms and Conditions and Privacy Policy to continue.";
    }

    setFieldErrors(errors);

    const errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      const FIELD_LABELS: Record<string, string> = {
        fullName: "full name",
        email: "email address",
        phone: "phone number",
        city: "city",
        stateVal: "state/union territory",
        password: "password",
        confirmPassword: "confirm password",
        terms: "terms and conditions",
      };

      if (errorKeys.length > 1) {
        const labels = errorKeys.map((k) => FIELD_LABELS[k] || k);
        const summaryMsg = `Please correct the highlighted fields: ${labels.join(", ")}.`;
        setErrorMsg("Please correct the highlighted fields before continuing.");
        toast.error(summaryMsg);
      } else {
        const singleMsg = errors[errorKeys[0]];
        setErrorMsg(singleMsg);
        toast.error(singleMsg);
      }

      // Focus first invalid element
      const firstKey = errorKeys[0];
      const elemId =
        firstKey === "fullName" ? "citizen-fullName" :
        firstKey === "email" ? "citizen-email" :
        firstKey === "phone" ? "citizen-phone" :
        firstKey === "city" ? "citizen-city" :
        firstKey === "stateVal" ? "citizen-state" :
        firstKey === "password" ? "citizen-password" :
        firstKey === "confirmPassword" ? "citizen-confirmPassword" :
        "citizen-agreedToTerms";

      document.getElementById(elemId)?.focus();
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current || isSubmitting) return;

    setErrorMsg(null);
    setFieldErrors({});

    if (!validateForm()) {
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const normalizedPhone = normalizePhoneNumber(phone.trim());
      await apiClient.post("/users/register", {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phoneNumber: normalizedPhone,
        password,
        address: address.trim() || undefined,
        city: city.trim(),
        state: stateVal.trim(),
      });

      toast.success("Account created successfully! You can now log in with your new account.");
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
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-100 dark:bg-red-950/80 border border-red-300 dark:border-red-800 text-red-900 dark:text-red-200 text-body-sm font-semibold flex items-center justify-between gap-2.5 animate-in fade-in duration-200"
        >
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[20px] text-red-600 dark:text-red-400 shrink-0">
              error
            </span>
            <p className="leading-snug">{errorMsg}</p>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-700 dark:text-red-300 hover:opacity-80 p-0.5 rounded-lg shrink-0"
            aria-label="Dismiss error"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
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
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: "" }));
            }}
            placeholder="e.g. Ramesh Kumar"
            className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.fullName ? "border-red-500 focus:ring-red-500" : ""}`}
          />
        </div>
        {fieldErrors.fullName && (
          <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.fullName}
          </p>
        )}
      </div>

      {/* Email & Phone Grid */}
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
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: "" }));
              }}
              placeholder="ramesh@example.com"
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.email ? "border-red-500 focus:ring-red-500" : ""}`}
            />
          </div>
          {fieldErrors.email && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.email}
            </p>
          )}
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
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: "" }));
              }}
              placeholder="10-digit mobile number"
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.phone ? "border-red-500 focus:ring-red-500" : ""}`}
            />
          </div>
          {fieldErrors.phone && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.phone}
            </p>
          )}
        </div>
      </div>

      {/* Residential Address (Optional) */}
      <div>
        <label htmlFor="citizen-address" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
          RESIDENTIAL ADDRESS <span className="text-on-surface-variant/60 font-normal lowercase">(optional)</span>
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
            home
          </span>
          <Input
            id="citizen-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House/Flat No., Street, Area"
            className="pl-10 h-11 text-body-md rounded-xl"
          />
        </div>
      </div>

      {/* City & State Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="citizen-city" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CITY <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              location_city
            </span>
            <Input
              id="citizen-city"
              type="text"
              required
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (fieldErrors.city) setFieldErrors((prev) => ({ ...prev, city: "" }));
              }}
              placeholder="e.g. Mumbai, Bengaluru, Delhi"
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.city ? "border-red-500 focus:ring-red-500" : ""}`}
            />
          </div>
          {fieldErrors.city && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.city}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="citizen-state" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            STATE / UNION TERRITORY <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none z-10" aria-hidden="true">
              map
            </span>
            <Select
              id="citizen-state"
              required
              value={stateVal}
              onChange={(e) => {
                setStateVal(e.target.value);
                if (fieldErrors.stateVal) setFieldErrors((prev) => ({ ...prev, stateVal: "" }));
              }}
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.stateVal ? "border-red-500 focus:ring-red-500" : ""}`}
            >
              <option value="" disabled hidden={Boolean(stateVal)}>
                Select your state or union territory
              </option>
              <optgroup label="States">
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Union Territories">
                {INDIAN_UNION_TERRITORIES.map((ut) => (
                  <option key={ut} value={ut}>
                    {ut}
                  </option>
                ))}
              </optgroup>
            </Select>
          </div>
          {fieldErrors.stateVal && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.stateVal}
            </p>
          )}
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
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: "" }));
              }}
              placeholder="Minimum 8 characters"
              className={`pl-10 pr-10 h-11 text-body-md rounded-xl ${fieldErrors.password ? "border-red-500 focus:ring-red-500" : ""}`}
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
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.password}
            </p>
          )}
          {password && !fieldErrors.password && <PasswordStrengthIndicator password={password} />}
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
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
              }}
              placeholder="Re-enter password"
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.confirmPassword ? "border-red-500 focus:ring-red-500" : ""}`}
            />
          </div>
          {fieldErrors.confirmPassword && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>
      </div>

      {/* Terms Agreement Checkbox */}
      <div>
        <div className="flex items-start gap-2 pt-1">
          <input
            type="checkbox"
            id="citizen-agreedToTerms"
            required
            checked={agreedToTerms}
            onChange={(e) => {
              setAgreedToTerms(e.target.checked);
              if (fieldErrors.terms) setFieldErrors((prev) => ({ ...prev, terms: "" }));
            }}
            className="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4 mt-0.5 cursor-pointer"
          />
          <label htmlFor="citizen-agreedToTerms" className="text-body-sm text-on-surface-variant cursor-pointer select-none leading-tight">
            I agree to the{" "}
            <Link to={ROUTES.TERMS} className="font-bold text-primary hover:underline">
              Terms and Conditions
            </Link>{" "}
            and the{" "}
            <Link to={ROUTES.PRIVACY} className="font-bold text-primary hover:underline">
              Privacy Policy
            </Link>{" "}
            of CivicSaathi.
          </label>
        </div>
        {fieldErrors.terms && (
          <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.terms}
          </p>
        )}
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
