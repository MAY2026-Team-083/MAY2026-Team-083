import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { isValidPhoneNumber, normalizePhoneNumber } from "@/lib/phoneValidation";
import { apiClient } from "@/lib/api-client";
import { ROUTES } from "@/config/routes";
import { PasswordStrengthIndicator } from "@/components/ui/PasswordStrengthIndicator";

const DRAFT_KEY = "civicsaathi_ep_registration_draft_v1";

interface FieldErrors {
  companyName?: string;
  licenseNumber?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  serviceCategory?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
}

export interface CategoryItem {
  value: string;
  label: string;
}

export function ExecutionProviderRegistrationForm() {
  const [companyName, setCompanyName]         = useState("");
  const [licenseNumber, setLicenseNumber]     = useState("");
  const [contactPerson, setContactPerson]     = useState("");
  const [email, setEmail]                     = useState("");
  const [phone, setPhone]                     = useState("");
  const [serviceCategory, setServiceCategory] = useState("");
  const [password, setPassword]               = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword]       = useState(false);
  const [agreedToTerms, setAgreedToTerms]     = useState(false);

  const [categories, setCategories]                     = useState<CategoryItem[]>([]);
  const [categoryLoadingState, setCategoryLoadingState] = useState<"loading" | "success" | "empty" | "error">("loading");
  const [categoryErrorMessage, setCategoryErrorMessage] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors]         = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting]       = useState(false);
  const [errorMsg, setErrorMsg]               = useState<string | null>(null);
  const [successMsg, setSuccessMsg]           = useState<string | null>(null);
  const [isDraftRestored, setIsDraftRestored] = useState(false);

  const isSubmittingRef = useRef(false);

  // 1. Fetch Dynamic Service Categories from Backend
  useEffect(() => {
    let isMounted = true;
    async function fetchCategories() {
      setCategoryLoadingState("loading");
      setCategoryErrorMessage(null);
      try {
        const catRes = await apiClient.get<{
          data: Array<{ categoryId?: number; categoryName?: string; name?: string; value?: string; label?: string }>;
        }>("/categories/public");

        if (!isMounted) return;

        if (catRes.data?.data && Array.isArray(catRes.data.data)) {
          const items: CategoryItem[] = [];
          const seenValues = new Set<string>();

          for (const raw of catRes.data.data) {
            const val = (raw.value || raw.categoryName || raw.name || "").trim();
            const lbl = (raw.label || raw.categoryName || raw.name || "").trim();
            if (val && lbl && !seenValues.has(val)) {
              seenValues.add(val);
              items.push({ value: val, label: lbl });
            }
          }

          if (items.length > 0) {
            setCategories(items);
            setServiceCategory((prev) => (prev && seenValues.has(prev) ? prev : items[0].value));
            setCategoryLoadingState("success");
          } else {
            setCategories([]);
            setServiceCategory("");
            setCategoryLoadingState("empty");
          }
        } else {
          setCategories([]);
          setServiceCategory("");
          setCategoryLoadingState("empty");
        }
      } catch (err) {
        if (!isMounted) return;
        setCategories([]);
        setServiceCategory("");
        setCategoryLoadingState("error");
        setCategoryErrorMessage("Failed to load service categories. Please try again or refresh the page.");
      }
    }

    fetchCategories();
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
          if (parsed.agreedToTerms !== undefined) setAgreedToTerms(Boolean(parsed.agreedToTerms));
          setIsDraftRestored(true);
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
        agreedToTerms,
      };
      if (companyName || licenseNumber || contactPerson || email || phone) {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
      }
    } catch (e) {
      // Ignore localStorage errors
    }
  }, [companyName, licenseNumber, contactPerson, email, phone, serviceCategory, agreedToTerms]);

  const handleClearDraft = () => {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch (e) {
      // Ignore
    }
    setCompanyName("");
    setLicenseNumber("");
    setContactPerson("");
    setEmail("");
    setPhone("");
    setServiceCategory(categories[0]?.value || "");
    setPassword("");
    setConfirmPassword("");
    setAgreedToTerms(false);
    setFieldErrors({});
    setIsDraftRestored(false);
    toast.info("Registration draft cleared.");
  };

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
    if (categoryLoadingState === "error") {
      errors.serviceCategory = categoryErrorMessage || "Failed to load service categories. Please resolve errors before submitting.";
    } else if (categoryLoadingState === "empty") {
      errors.serviceCategory = "No service categories are currently available.";
    } else if (!serviceCategory || !serviceCategory.trim()) {
      errors.serviceCategory = "Please select a valid service category.";
    }

    // 7. Password Validation
    if (!password) {
      errors.password = "Please enter a password.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters long.";
    }

    // 8. Confirm Password Validation
    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match. Please re-enter.";
    }

    // 9. Terms Checkbox Validation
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
        operatingWards: "operating ward",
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
        firstKey === "operatingWards" ? "ep-operatingWards" :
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
    setSuccessMsg(null);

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
        password,
      });

      // Clear draft upon verified backend persistence
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch (e) {
        // Ignore
      }

      const successNotice = "Application submitted successfully. Your application is pending Municipal Department Administrator verification.";
      setSuccessMsg(successNotice);
      toast.success(successNotice);

      // Reset form
      setCompanyName("");
      setLicenseNumber("");
      setContactPerson("");
      setEmail("");
      setPhone("");
      setPassword("");
      setConfirmPassword("");
      setAgreedToTerms(false);
      setFieldErrors({});
      setIsDraftRestored(false);
    } catch (err: any) {
      const isConflict = err.response?.status === 409;
      if (isConflict) {
        const conflictMsg = "An account or application with this email address already exists. Please log in or contact your department administrator.";
        setErrorMsg(conflictMsg);
        toast.error(conflictMsg);
        setFieldErrors((prev) => ({ ...prev, email: "Email is already registered." }));
      } else {
        const genMsg = err.response?.data?.error?.message || "Failed to submit execution provider application. Please try again.";
        setErrorMsg(genMsg);
        toast.error(genMsg);
      }
    } finally {
      setIsSubmitting(false);
      isSubmittingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Notice Banner */}
      <div className="p-3.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-body-sm flex items-start gap-2.5">
        <span className="material-symbols-outlined text-[20px] text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true">
          info
        </span>
        <p className="leading-snug font-semibold">
          Execution Provider applications are reviewed by Municipal Department Administrators. Approved providers are verified and onboarded before receiving municipal work assignments.
        </p>
      </div>

      {/* Draft Restored Banner */}
      {isDraftRestored && (
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-700/50 text-blue-900 dark:text-blue-200 text-body-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-blue-600 dark:text-blue-400">restore</span>
            <span className="font-bold">Your previous form details were restored.</span>
          </div>
          <button
            type="button"
            onClick={handleClearDraft}
            className="font-bold text-blue-700 dark:text-blue-300 hover:underline uppercase text-[10px] tracking-wider"
          >
            Clear Draft
          </button>
        </div>
      )}

      {/* Global Error Banner */}
      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-600 text-white text-body-sm font-semibold flex items-center gap-2.5 shadow-md animate-in fade-in duration-200">
          <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Global Success Banner */}
      {successMsg && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-600 text-white text-body-sm font-semibold flex items-center gap-2.5 shadow-md animate-in fade-in duration-200">
          <span className="material-symbols-outlined text-[20px] shrink-0">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}

      {/* Company Name & License Number */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label htmlFor="ep-companyName" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            COMPANY NAME <span className="text-error">*</span>
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              domain
            </span>
            <Input
              id="ep-companyName"
              type="text"
              required
              autoFocus
              value={companyName}
              onChange={(e) => {
                setCompanyName(e.target.value);
                if (fieldErrors.companyName) setFieldErrors((p) => ({ ...p, companyName: undefined }));
              }}
              placeholder="e.g. Apex Infra Ltd"
              className={`pl-10 pr-4 h-11 text-body-sm sm:text-body-md rounded-xl ${fieldErrors.companyName ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.companyName)}
              aria-describedby={fieldErrors.companyName ? "ep-companyName-error" : undefined}
            />
          </div>
          {fieldErrors.companyName && (
            <p id="ep-companyName-error" className="text-body-xs font-semibold text-red-600 mt-1">
              {fieldErrors.companyName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="ep-licenseNumber" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            REGISTRATION / LICENSE # <span className="text-error">*</span>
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
              placeholder="MUNI-LIC-2026-889"
              className={`pl-10 pr-4 h-11 text-body-sm sm:text-body-md rounded-xl ${fieldErrors.licenseNumber ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.licenseNumber)}
              aria-describedby={fieldErrors.licenseNumber ? "ep-licenseNumber-error" : undefined}
            />
          </div>
          {fieldErrors.licenseNumber && (
            <p id="ep-licenseNumber-error" className="text-body-xs font-semibold text-red-600 mt-1">
              {fieldErrors.licenseNumber}
            </p>
          )}
        </div>
      </div>

      {/* Contact Person & Email */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label htmlFor="ep-contactPerson" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CONTACT PERSON <span className="text-error">*</span>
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
              className={`pl-10 pr-4 h-11 text-body-sm sm:text-body-md rounded-xl ${fieldErrors.contactPerson ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.contactPerson)}
              aria-describedby={fieldErrors.contactPerson ? "ep-contactPerson-error" : undefined}
            />
          </div>
          {fieldErrors.contactPerson && (
            <p id="ep-contactPerson-error" className="text-body-xs font-semibold text-red-600 mt-1">
              {fieldErrors.contactPerson}
            </p>
          )}
        </div>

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
              placeholder="vendor@company.gov"
              className={`pl-10 pr-4 h-11 text-body-sm sm:text-body-md rounded-xl ${fieldErrors.email ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "ep-email-error" : undefined}
            />
          </div>
          {fieldErrors.email && (
            <p id="ep-email-error" className="text-body-xs font-semibold text-red-600 mt-1">
              {fieldErrors.email}
            </p>
          )}
        </div>
      </div>

      {/* Phone Number & Service Category */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label htmlFor="ep-phone" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            PHONE NUMBER <span className="text-error">*</span>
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
              placeholder="+91 98765 43210"
              className={`pl-10 pr-4 h-11 text-body-sm sm:text-body-md rounded-xl ${fieldErrors.phone ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? "ep-phone-error" : undefined}
            />
          </div>
          {fieldErrors.phone && (
            <p id="ep-phone-error" className="text-body-xs font-semibold text-red-600 mt-1">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="ep-serviceCategory" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1 block">
            SERVICE CATEGORY <span className="text-error">*</span>
          </label>
          <p className="text-[11px] text-on-surface-variant/70 mb-1.5 font-medium">
            Select the types of municipal services your organization is equipped to deliver.
          </p>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none z-10" aria-hidden="true">
              handyman
            </span>
            <Select
              id="ep-serviceCategory"
              disabled={categoryLoadingState === "loading" || categoryLoadingState === "empty" || categoryLoadingState === "error"}
              value={serviceCategory}
              onChange={(e) => {
                setServiceCategory(e.target.value);
                if (fieldErrors.serviceCategory) setFieldErrors((p) => ({ ...p, serviceCategory: undefined }));
              }}
              className={`pl-10 pr-10 h-11 text-body-sm sm:text-body-md rounded-xl truncate text-ellipsis ${fieldErrors.serviceCategory || categoryLoadingState === "error" ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.serviceCategory || categoryLoadingState === "error")}
              aria-describedby={fieldErrors.serviceCategory ? "ep-serviceCategory-error" : undefined}
            >
              {categoryLoadingState === "loading" && (
                <option value="" disabled>
                  Loading available service categories...
                </option>
              )}
              {categoryLoadingState === "empty" && (
                <option value="" disabled>
                  No service categories are currently available.
                </option>
              )}
              {categoryLoadingState === "error" && (
                <option value="" disabled>
                  Failed to load categories
                </option>
              )}
              {categoryLoadingState === "success" &&
                categories.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
            </Select>
          </div>
          {categoryLoadingState === "empty" && (
            <p className="text-body-xs font-semibold text-amber-700 dark:text-amber-400 mt-1">
              No service categories are currently available.
            </p>
          )}
          {categoryLoadingState === "error" && (
            <p className="text-body-xs font-semibold text-red-600 mt-1">
              {categoryErrorMessage || "Failed to load service categories. Please refresh."}
            </p>
          )}
          {fieldErrors.serviceCategory && categoryLoadingState === "success" && (
            <p id="ep-serviceCategory-error" className="text-body-xs font-semibold text-red-600 mt-1">
              {fieldErrors.serviceCategory}
            </p>
          )}
        </div>
      </div>

      {/* Password & Confirm Password */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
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
              className={`pl-10 pr-10 h-11 text-body-sm sm:text-body-md rounded-xl ${fieldErrors.password ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? "ep-password-error" : undefined}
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
            <p id="ep-password-error" className="text-body-xs font-semibold text-red-600 mt-1">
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
              className={`pl-10 pr-4 h-11 text-body-sm sm:text-body-md rounded-xl ${fieldErrors.confirmPassword ? "border-red-500 focus:ring-red-500" : ""}`}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={fieldErrors.confirmPassword ? "ep-confirmPassword-error" : undefined}
            />
          </div>
          {fieldErrors.confirmPassword && (
            <p id="ep-confirmPassword-error" className="text-body-xs font-semibold text-red-600 mt-1">
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>
      </div>

      {/* Terms & Vendor Agreement Checkbox */}
      <div className="space-y-1 pt-1">
        <div className="flex items-start gap-2">
          <input
            type="checkbox"
            id="ep-agreedToTerms"
            required
            checked={agreedToTerms}
            onChange={(e) => {
              setAgreedToTerms(e.target.checked);
              if (fieldErrors.terms) setFieldErrors((p) => ({ ...p, terms: undefined }));
            }}
            className={`rounded border-outline-variant text-primary focus:ring-primary h-4 w-4 mt-0.5 cursor-pointer ${fieldErrors.terms ? "ring-2 ring-red-500" : ""}`}
            aria-invalid={Boolean(fieldErrors.terms)}
            aria-describedby={fieldErrors.terms ? "ep-terms-error" : undefined}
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
          <p id="ep-terms-error" className="text-body-xs font-semibold text-red-600 pl-6">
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
