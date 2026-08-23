import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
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
import { isValidPhoneNumber, normalizePhoneNumber } from "@/lib/phoneValidation";
import { apiClient } from "@/lib/api-client";
import { ROUTES } from "@/config/routes";
import { PasswordStrengthIndicator } from "@/components/ui/PasswordStrengthIndicator";

const DRAFT_KEY = "civicsaathi_ep_registration_draft_v1";

const FALLBACK_SERVICE_CATEGORIES = [
  "Road Repair & Potholes",
  "Street Lighting & Electrical",
  "Sanitation & Solid Waste Management",
  "Water Supply & Pipeline Repairs",
  "Parks & Public Infrastructure",
];

interface FieldErrors {
  companyName?: string;
  licenseNumber?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  serviceCategory?: string;
  city?: string;
  stateVal?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export function ExecutionProviderRegistrationForm() {
  const navigate = useNavigate();

  const [companyName, setCompanyName]         = useState("");
  const [licenseNumber, setLicenseNumber]     = useState("");
  const [contactPerson, setContactPerson]     = useState("");
  const [email, setEmail]                     = useState("");
  const [phone, setPhone]                     = useState("");
  const [serviceCategory, setServiceCategory] = useState("Road Repair & Potholes");
  const [city, setCity]                       = useState("");
  const [stateVal, setStateVal]               = useState("");
  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword]       = useState(false);
  const [agreedToTerms, setAgreedToTerms]     = useState(false);

  const [categories, setCategories]           = useState<string[]>([...FALLBACK_SERVICE_CATEGORIES]);
  const [isLoadingDropdowns, setIsLoadingDropdowns] = useState(false);

  const [fieldErrors, setFieldErrors]         = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting]       = useState(false);
  const [errorMsg, setErrorMsg]               = useState<string | null>(null);

  const isSubmittingRef = useRef(false);

  // 1. Fetch Dynamic Service Categories from Backend
  useEffect(() => {
    let isMounted = true;
    async function fetchDropdownData() {
      setIsLoadingDropdowns(true);
      try {
        const catRes = await apiClient.get<{ data: Array<{ categoryName?: string; name?: string }> }>("/categories/public");

        if (!isMounted) return;

        if (catRes.data?.data && Array.isArray(catRes.data.data) && catRes.data.data.length > 0) {
          const names = catRes.data.data.map((c) => c.categoryName || c.name || "").filter(Boolean);
          if (names.length > 0) setCategories(names);
        }
      } catch (err) {
        // Soft fallback to static constants
      } finally {
        if (isMounted) setIsLoadingDropdowns(false);
      }
    }

    fetchDropdownData();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Draft Restoration on Component Mount
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === "object") {
          if (parsed.companyName) setCompanyName(parsed.companyName);
          if (parsed.licenseNumber) setLicenseNumber(parsed.licenseNumber);
          if (parsed.contactPerson) setContactPerson(parsed.contactPerson);
          if (parsed.email) setEmail(parsed.email);
          if (parsed.phone) setPhone(parsed.phone);
          if (parsed.serviceCategory) setServiceCategory(parsed.serviceCategory);
          if (parsed.city) setCity(parsed.city);
          if (parsed.stateVal) setStateVal(parsed.stateVal);
          if (parsed.agreedToTerms !== undefined) setAgreedToTerms(Boolean(parsed.agreedToTerms));
        }
      }
    } catch (e) {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, []);

  // 3. Draft Preservation (excluding sensitive fields)
  useEffect(() => {
    try {
      const draftData = {
        companyName,
        licenseNumber,
        contactPerson,
        email,
        phone,
        serviceCategory,
        city,
        stateVal,
        agreedToTerms,
      };
      if (companyName || licenseNumber || contactPerson || email || phone || city) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
      }
    } catch (e) {
      // Ignore localStorage errors
    }
  }, [companyName, licenseNumber, contactPerson, email, phone, serviceCategory, city, stateVal, agreedToTerms]);

  const validateForm = (): boolean => {
    const errors: FieldErrors = {};

    // 1. Company Name Validation
    const trimmedCompany = companyName.trim();
    if (!trimmedCompany) {
      errors.companyName = "Please enter your official company or agency name.";
    } else if (trimmedCompany.length < 2) {
      errors.companyName = "Company name must be at least 2 characters long.";
    } else if (!/[a-zA-Z]/.test(trimmedCompany)) {
      errors.companyName = "Company name must contain valid alphabetic letters.";
    }

    // 2. License Number Validation
    const trimmedLicense = licenseNumber.trim();
    if (!trimmedLicense) {
      errors.licenseNumber = "Please enter your municipal registration or license number.";
    } else if (trimmedLicense.length < 2) {
      errors.licenseNumber = "License number must be at least 2 characters long.";
    } else if (!/[a-zA-Z0-9]/.test(trimmedLicense)) {
      errors.licenseNumber = "License number must contain valid alphanumeric characters.";
    }

    // 3. Contact Person Validation
    const trimmedContact = contactPerson.trim();
    if (!trimmedContact) {
      errors.contactPerson = "Please enter the contact person's full name.";
    } else if (trimmedContact.length < 2) {
      errors.contactPerson = "Contact person name must be at least 2 characters long.";
    } else if (!/[a-zA-Z]/.test(trimmedContact)) {
      errors.contactPerson = "Contact person name must contain valid alphabetic letters.";
    }

    // 4. Official Email Validation
    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail) {
      errors.email = "Please enter your official email address.";
    } else if (!emailRegex.test(trimmedEmail)) {
      errors.email = "Please enter a valid official email address.";
    }

    // 5. Phone Number Validation
    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      errors.phone = "Please enter your official contact phone number.";
    } else if (!isValidPhoneNumber(trimmedPhone)) {
      errors.phone = "Please enter a valid 10 to 15-digit phone number.";
    }

    // 6. Service Category Validation
    if (!serviceCategory || !serviceCategory.trim()) {
      errors.serviceCategory = "Please select a valid service category.";
    }

    // 7. City Validation
    const trimmedCity = city.trim();
    if (!trimmedCity) {
      errors.city = "Please enter your operational city.";
    } else if (trimmedCity.length < 2) {
      errors.city = "City name must be at least 2 characters long.";
    }

    // 8. State / UT Validation
    const trimmedState = stateVal.trim();
    if (!trimmedState) {
      errors.stateVal = "Please select your state or union territory.";
    } else if (!ALL_INDIAN_STATES_AND_UTS.includes(trimmedState as any)) {
      errors.stateVal = "Please select a valid state or union territory.";
    }

    // 9. City ↔ State Consistency Validation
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

    // 10. Password Validation
    if (!password) {
      errors.password = "Please enter a password.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters long.";
    }

    // 11. Confirm Password Validation
    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match. Please re-enter.";
    }

    // 12. Terms Checkbox Validation
    if (!agreedToTerms) {
      errors.terms = "Please accept the Master Agreement and Compliance Standards to continue.";
    }

    setFieldErrors(errors);

    const errorKeys = Object.keys(errors);
    if (errorKeys.length > 0) {
      const FIELD_LABELS: Record<string, string> = {
        companyName: "company name",
        licenseNumber: "license number",
        contactPerson: "contact person",
        email: "official email",
        phone: "phone number",
        serviceCategory: "service category",
        city: "city",
        stateVal: "state/union territory",
        password: "password",
        confirmPassword: "confirm password",
        terms: "master agreement checkbox",
      };

      if (errorKeys.length > 1) {
        const labels = errorKeys.map((k) => FIELD_LABELS[k] || k);
        const summaryMsg = `Please correct the highlighted fields: ${labels.join(", ")}.`;
        setErrorMsg("Please correct the highlighted fields before submitting.");
        toast.error(summaryMsg);
      } else {
        const singleMsg = errors[errorKeys[0] as keyof FieldErrors];
        setErrorMsg(singleMsg || "Please correct the highlighted field.");
        toast.error(singleMsg || "Please correct the highlighted field.");
      }

      // Auto-focus first invalid field
      const firstKey = errorKeys[0];
      const elemId =
        firstKey === "companyName" ? "ep-companyName" :
        firstKey === "licenseNumber" ? "ep-licenseNumber" :
        firstKey === "contactPerson" ? "ep-contactPerson" :
        firstKey === "email" ? "ep-email" :
        firstKey === "phone" ? "ep-phone" :
        firstKey === "city" ? "ep-city" :
        firstKey === "stateVal" ? "ep-state" :
        firstKey === "password" ? "ep-password" :
        firstKey === "confirmPassword" ? "ep-confirmPassword" :
        "ep-agreedToTerms";

      document.getElementById(elemId)?.focus();
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isSubmittingRef.current || isSubmitting) return;

    if (!validateForm()) return;

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const normalizedPhone = normalizePhoneNumber(phone.trim());
      await apiClient.post("/users/register/execution-provider", {
        companyName: companyName.trim(),
        licenseNumber: licenseNumber.trim(),
        contactPerson: contactPerson.trim(),
        email: email.trim(),
        phoneNumber: normalizedPhone,
        serviceCategory,
        city: city.trim(),
        state: stateVal.trim(),
        password,
      });

      // Clear draft upon verified backend persistence
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch (e) {
        // Ignore
      }

      toast.success("Execution Provider application submitted successfully! You can now log in.");
      navigate("/login", { replace: true });
    } catch (err: any) {
      const isConflict = err.response?.status === 409;
      const detail =
        err.response?.data?.error?.message ||
        err.response?.data?.detail ||
        (isConflict
          ? "This email address is already registered as an execution provider."
          : "Registration failed. Please verify your details and try again.");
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

      {/* Organization / Company Name */}
      <div>
        <label htmlFor="ep-companyName" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
          AGENCY / COMPANY NAME <span className="text-error">*</span>
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
            apartment
          </span>
          <Input
            id="ep-companyName"
            type="text"
            required
            value={companyName}
            onChange={(e) => {
              setCompanyName(e.target.value);
              if (fieldErrors.companyName) setFieldErrors((p) => ({ ...p, companyName: undefined }));
            }}
            placeholder="e.g. Metro Infra Services Pvt Ltd"
            className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.companyName ? "border-red-500 focus:ring-red-500" : ""}`}
          />
        </div>
        {fieldErrors.companyName && (
          <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.companyName}
          </p>
        )}
      </div>

      {/* License Number & Contact Person Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ep-licenseNumber" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            REGISTRATION / LICENSE NO. <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              badge
            </span>
            <Input
              id="ep-licenseNumber"
              type="text"
              required
              value={licenseNumber}
              onChange={(e) => {
                setLicenseNumber(e.target.value);
                if (fieldErrors.licenseNumber) setFieldErrors((p) => ({ ...p, licenseNumber: undefined }));
              }}
              placeholder="e.g. MUNICIPAL-REG-9876"
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.licenseNumber ? "border-red-500 focus:ring-red-500" : ""}`}
            />
          </div>
          {fieldErrors.licenseNumber && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.licenseNumber}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="ep-contactPerson" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            PRIMARY CONTACT PERSON <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              person
            </span>
            <Input
              id="ep-contactPerson"
              type="text"
              required
              value={contactPerson}
              onChange={(e) => {
                setContactPerson(e.target.value);
                if (fieldErrors.contactPerson) setFieldErrors((p) => ({ ...p, contactPerson: undefined }));
              }}
              placeholder="e.g. Rajesh Sharma"
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.contactPerson ? "border-red-500 focus:ring-red-500" : ""}`}
            />
          </div>
          {fieldErrors.contactPerson && (
            <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">error</span>
              {fieldErrors.contactPerson}
            </p>
          )}
        </div>
      </div>

      {/* Official Email & Phone Number Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ep-email" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            OFFICIAL EMAIL <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              mail
            </span>
            <Input
              id="ep-email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="contact@metroinfra.in"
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
          <label htmlFor="ep-phone" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CONTACT PHONE <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              call
            </span>
            <Input
              id="ep-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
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

      {/* Service Category */}
      <div>
        <label htmlFor="ep-serviceCategory" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
          SERVICE CATEGORY <span className="text-error">*</span>
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none z-10" aria-hidden="true">
            handyman
          </span>
          <Select
            id="ep-serviceCategory"
            disabled={isLoadingDropdowns}
            value={serviceCategory}
            onChange={(e) => {
              setServiceCategory(e.target.value);
              if (fieldErrors.serviceCategory) setFieldErrors((p) => ({ ...p, serviceCategory: undefined }));
            }}
            className="pl-10 h-11 text-body-md rounded-xl"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
        </div>
        {fieldErrors.serviceCategory && (
          <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.serviceCategory}
          </p>
        )}
      </div>

      {/* Operational City & State Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ep-city" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            OPERATIONAL CITY <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              location_city
            </span>
            <Input
              id="ep-city"
              type="text"
              required
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                if (fieldErrors.city) setFieldErrors((p) => ({ ...p, city: undefined }));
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
          <label htmlFor="ep-state" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            STATE / UNION TERRITORY <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none z-10" aria-hidden="true">
              map
            </span>
            <Select
              id="ep-state"
              required
              value={stateVal}
              onChange={(e) => {
                setStateVal(e.target.value);
                if (fieldErrors.stateVal) setFieldErrors((p) => ({ ...p, stateVal: undefined }));
              }}
              className={`pl-10 h-11 text-body-md rounded-xl ${fieldErrors.stateVal ? "border-red-500 focus:ring-red-500" : ""}`}
            >
              <option value="" disabled hidden={Boolean(stateVal)}>
                Select state or union territory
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
          <label htmlFor="ep-password" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            PASSWORD <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              lock
            </span>
            <Input
              id="ep-password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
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
          <label htmlFor="ep-confirmPassword" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CONFIRM PASSWORD <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              lock
            </span>
            <Input
              id="ep-confirmPassword"
              type={showPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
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

      {/* Terms & Vendor Agreement Checkbox */}
      <div>
        <div className="flex items-start gap-2 pt-1">
          <input
            type="checkbox"
            id="ep-agreedToTerms"
            required
            checked={agreedToTerms}
            onChange={(e) => {
              setAgreedToTerms(e.target.checked);
              if (fieldErrors.terms) setFieldErrors((p) => ({ ...p, terms: undefined }));
            }}
            className="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4 mt-0.5 cursor-pointer"
          />
          <label htmlFor="ep-agreedToTerms" className="text-body-sm text-on-surface-variant cursor-pointer select-none leading-tight">
            I agree to the{" "}
            <Link to={ROUTES.EXEC_AGREEMENT} className="font-bold text-primary hover:underline">
              Execution Provider Master Agreement
            </Link>{" "}
            and{" "}
            <Link to={ROUTES.EXEC_COMPLIANCE} className="font-bold text-primary hover:underline">
              Municipal Compliance Standards
            </Link>.
          </label>
        </div>
        {fieldErrors.terms && (
          <p className="text-xs text-red-600 dark:text-red-400 font-semibold mt-1 flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">error</span>
            {fieldErrors.terms}
          </p>
        )}
      </div>

      {/* Submit Application Button */}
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
            Submitting Application…
          </>
        ) : (
          <>
            Submit Execution Provider Application
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_forward
            </span>
          </>
        )}
      </Button>
    </form>
  );
}
