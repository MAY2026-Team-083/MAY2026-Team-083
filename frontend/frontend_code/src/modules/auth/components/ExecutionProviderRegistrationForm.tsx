import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { OPERATING_WARDS } from "@/mocks/data/wards.data";
import { isValidPhoneNumber } from "@/lib/phoneValidation";

const SERVICE_CATEGORIES = [
  "Road Repair & Potholes",
  "Street Lighting & Electrical",
  "Sanitation & Solid Waste Management",
  "Water Supply & Pipeline Repairs",
  "Parks & Public Infrastructure",
];

export function ExecutionProviderRegistrationForm() {
  const [companyName, setCompanyName]           = useState("");
  const [licenseNumber, setLicenseNumber]       = useState("");
  const [contactPerson, setContactPerson]       = useState("");
  const [email, setEmail]                       = useState("");
  const [phone, setPhone]                       = useState("");
  const [serviceCategory, setServiceCategory]   = useState("Road Repair & Potholes");
  const [operatingWards, setOperatingWards]     = useState<string>(OPERATING_WARDS[0]);
  const [password, setPassword]                 = useState("");
  const [confirmPassword, setConfirmPassword]   = useState("");
  const [showPassword, setShowPassword]         = useState(false);
  const [agreedToTerms, setAgreedToTerms]       = useState(false);
  const [submitted, setSubmitted]               = useState(false);
  const [isSubmitting, setIsSubmitting]         = useState(false);
  const [errorMsg, setErrorMsg]                 = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!companyName.trim()) {
      setErrorMsg("Please enter your official company or agency name.");
      return;
    }
    if (!licenseNumber.trim()) {
      setErrorMsg("Please enter your municipal registration or license number.");
      return;
    }
    if (!contactPerson.trim()) {
      setErrorMsg("Please enter the contact person's full name.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMsg("Please enter a valid official email address.");
      return;
    }

    if (!isValidPhoneNumber(phone.trim())) {
      setErrorMsg("Please enter a valid phone number (minimum 10 digits).");
      return;
    }

    if (!password || password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please check password confirmation.");
      return;
    }

    if (!agreedToTerms) {
      setErrorMsg("You must accept the Execution Provider Master Agreement.");
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 600));

    setIsSubmitting(false);
    setSubmitted(true);
    toast.success("Application submitted for municipal verification.");
  };

  if (submitted) {
    return (
      <div className="p-6 rounded-2xl bg-surface-container-low border border-outline-variant/60 text-center space-y-4 animate-in fade-in duration-300">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 mx-auto flex items-center justify-center border border-emerald-500/20 shadow-xs">
          <span className="material-symbols-outlined text-[32px]">verified</span>
        </div>
        <h3 className="text-title-lg font-extrabold text-on-surface">Application Received</h3>
        <p className="text-body-sm text-on-surface-variant max-w-sm mx-auto leading-relaxed">
          Your Execution Provider registration has been logged under <strong>Pending Approval</strong>.
          A municipal officer will review your organization license credentials before account activation.
        </p>
        <div className="pt-2">
          <Button variant="outline" size="md" onClick={() => setSubmitted(false)} className="rounded-xl px-6 font-bold">
            Register Another Organization
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* Notice Banner */}
      <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 text-blue-900 text-body-sm flex items-start gap-2.5">
        <span className="material-symbols-outlined text-[20px] text-blue-700 shrink-0 mt-0.5" aria-hidden="true">
          info
        </span>
        <p className="leading-snug font-medium">
          Execution Provider accounts require municipal verification before activation.
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3.5 rounded-xl bg-error-container text-on-error-container text-body-sm font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
          <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Company Name & License Number */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Apex Infra Ltd"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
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
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder="MUNI-LIC-2026-889"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Contact Person & Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="e.g. Rajesh Sharma"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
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
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vendor@company.gov"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Phone Number & Service Category */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ep-serviceCategory" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            SERVICE CATEGORY
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none z-10" aria-hidden="true">
              handyman
            </span>
            <Select
              id="ep-serviceCategory"
              value={serviceCategory}
              onChange={(e) => setServiceCategory(e.target.value)}
              className="pl-10 h-11 text-body-md rounded-xl"
            >
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* Operating Wards */}
      <div>
        <label htmlFor="ep-operatingWards" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
          OPERATING WARDS
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none z-10" aria-hidden="true">
            map
          </span>
          <Select
            id="ep-operatingWards"
            value={operatingWards}
            onChange={(e) => setOperatingWards(e.target.value)}
            className="pl-10 h-11 text-body-md rounded-xl"
          >
            {OPERATING_WARDS.map((w) => (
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
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="pl-10 h-11 text-body-md rounded-xl"
            />
          </div>
        </div>
      </div>

      {/* Terms & Vendor Agreement Checkbox */}
      <div className="flex items-start gap-2 pt-1">
        <input
          type="checkbox"
          id="ep-agreedToTerms"
          required
          checked={agreedToTerms}
          onChange={(e) => setAgreedToTerms(e.target.checked)}
          className="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4 mt-0.5 cursor-pointer"
        />
        <label htmlFor="ep-agreedToTerms" className="text-body-sm text-on-surface-variant cursor-pointer select-none leading-tight">
          I agree to the{" "}
          <a href="#terms" onClick={(e) => e.preventDefault()} className="font-bold text-primary hover:underline">
            Execution Provider Master Agreement
          </a>{" "}
          and Municipal Compliance Standards.
        </label>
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
