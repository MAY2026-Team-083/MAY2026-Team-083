import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { UserRole } from "@/types/enums";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { MUNICIPAL_WARDS } from "@/mocks/data/wards.data";

export function CitizenRegistrationForm() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [fullName, setFullName]                 = useState("Johnathan Doe");
  const [email, setEmail]                       = useState("john@example.com");
  const [phone, setPhone]                       = useState("+1 (555) 000-0000");
  const [ward, setWard]                         = useState<string>(MUNICIPAL_WARDS[0]);
  const [password, setPassword]                 = useState("••••••••••••");
  const [confirmPassword, setConfirmPassword]   = useState("••••••••••••");
  const [showPassword, setShowPassword]         = useState(false);
  const [agreedToTerms, setAgreedToTerms]       = useState(true);
  const [errorMsg, setErrorMsg]                 = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    // Authenticate citizen & navigate to dashboard
    login("dev-token", "dev-refresh-token", {
      userId: Math.floor(Math.random() * 1000) + 10,
      fullName: fullName || "Citizen User",
      email: email || "citizen@civicsaathi.gov",
      role: UserRole.CITIZEN,
      status: "ACTIVE",
    });

    navigate("/dashboard");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div className="p-3 rounded-lg bg-error-container text-on-error-container text-body-sm font-medium">
          {errorMsg}
        </div>
      )}

      {/* Full Name */}
      <div>
        <label htmlFor="citizen-fullName" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
          FULL NAME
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
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Johnathan Doe"
            className="pl-10 h-11 text-body-md rounded-lg"
          />
        </div>
      </div>

      {/* Email & Phone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="citizen-email" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            EMAIL ADDRESS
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
              placeholder="john@example.com"
              className="pl-10 h-11 text-body-md rounded-lg"
            />
          </div>
        </div>

        <div>
          <label htmlFor="citizen-phone" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            PHONE NUMBER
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
              placeholder="+1 (555) 000-0000"
              className="pl-10 h-11 text-body-md rounded-lg"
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
            className="pl-10 h-11 text-body-md rounded-lg"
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
            PASSWORD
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
          <label htmlFor="citizen-confirmPassword" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
            CONFIRM PASSWORD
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
              placeholder="••••••••••••"
              className="pl-10 h-11 text-body-md rounded-lg"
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
        className="w-full h-11 font-semibold text-body-md rounded-lg shadow-md bg-blue-600 hover:bg-blue-700 text-white transition-colors mt-3 flex items-center justify-center gap-2"
      >
        Register as Citizen
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          arrow_forward
        </span>
      </Button>
    </form>
  );
}
