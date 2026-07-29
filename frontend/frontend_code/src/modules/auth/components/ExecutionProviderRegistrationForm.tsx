import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { OPERATING_WARDS } from "@/mocks/data/wards.data";

const SERVICE_CATEGORIES = [
  "Road Repair & Potholes",
  "Street Lighting & Electrical",
  "Sanitation & Solid Waste Management",
  "Water Supply & Pipeline Repairs",
  "Parks & Public Infrastructure",
];

export function ExecutionProviderRegistrationForm() {
  const [companyName, setCompanyName]           = useState("Apex Infra Solutions Ltd");
  const [licenseNumber, setLicenseNumber]       = useState("MUNI-LIC-2026-889");
  const [contactPerson, setContactPerson]       = useState("Rajesh V. Sharma");
  const [email, setEmail]                       = useState("vendor@apexinfra.gov");
  const [phone, setPhone]                       = useState("+1 (555) 987-6543");
  const [serviceCategory, setServiceCategory]   = useState("Road Repair & Potholes");
  const [operatingWards, setOperatingWards]     = useState<string>(OPERATING_WARDS[0]);
  const [password, setPassword]                 = useState("••••••••••••");
  const [confirmPassword, setConfirmPassword]   = useState("••••••••••••");
  const [showPassword, setShowPassword]         = useState(false);
  const [agreedToTerms, setAgreedToTerms]       = useState(true);
  const [submitted, setSubmitted]               = useState(false);
  const [errorMsg, setErrorMsg]                 = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="p-6 rounded-xl bg-surface-container-low border border-outline-variant/60 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
          <span className="material-symbols-outlined text-[28px]">verified</span>
        </div>
        <h3 className="text-title-md font-bold text-on-surface">Application Submitted</h3>
        <p className="text-body-sm text-on-surface-variant max-w-sm mx-auto">
          Your Execution Provider registration has been received. Your account is currently in a <strong>Pending Approval</strong> state.
          A municipal officer will review your organization credentials before account activation.
        </p>
        <div className="pt-2">
          <Button variant="outline" size="md" onClick={() => setSubmitted(false)}>
            Back to Form
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Notice Banner */}
      <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-body-sm flex items-start gap-2.5">
        <span className="material-symbols-outlined text-[20px] text-blue-700 shrink-0 mt-0.5" aria-hidden="true">
          info
        </span>
        <p className="leading-snug">
          Execution Provider accounts require municipal approval before activation.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-error-container text-on-error-container text-body-sm font-medium">
          {errorMsg}
        </div>
      )}

      {/* Company Name & License Number */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ep-companyName" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            COMPANY NAME
          </label>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
              domain
            </span>
            <Input
              id="ep-companyName"
              type="text"
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Apex Infra Solutions Ltd"
              className="pl-10 h-11 text-body-md rounded-lg"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ep-licenseNumber" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            REGISTRATION / LICENSE #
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
              className="pl-10 h-11 text-body-md rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Contact Person & Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ep-contactPerson" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CONTACT PERSON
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
              placeholder="Rajesh V. Sharma"
              className="pl-10 h-11 text-body-md rounded-lg"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ep-email" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            OFFICIAL EMAIL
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
              placeholder="vendor@apexinfra.gov"
              className="pl-10 h-11 text-body-md rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Phone Number & Service Category */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ep-phone" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            PHONE NUMBER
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
              placeholder="+1 (555) 987-6543"
              className="pl-10 h-11 text-body-md rounded-lg"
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
              className="pl-10 h-11 text-body-md rounded-lg"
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
            className="pl-10 h-11 text-body-md rounded-lg"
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
            PASSWORD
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
              placeholder="••••••••••••"
              className="pl-10 pr-10 h-11 text-body-md rounded-lg"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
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
            CONFIRM PASSWORD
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
              placeholder="••••••••••••"
              className="pl-10 h-11 text-body-md rounded-lg"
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
        className="w-full h-11 font-semibold text-body-md rounded-lg shadow-md bg-blue-600 hover:bg-blue-700 text-white transition-colors mt-3 flex items-center justify-center gap-2"
      >
        Submit Execution Provider Application
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          arrow_forward
        </span>
      </Button>
    </form>
  );
}
