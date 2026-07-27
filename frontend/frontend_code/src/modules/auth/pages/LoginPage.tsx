import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";
import { UserRole } from "@/types/enums";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const DEMO_USERS: Record<UserRole, { fullName: string; email: string }> = {
  [UserRole.CITIZEN]:            { fullName: "Arjun Sharma", email: "j.doe@city.gov" },
  [UserRole.DEPARTMENT_OFFICER]: { fullName: "Rajesh Kumar", email: "officer@city.gov" },
  [UserRole.EXECUTION_PROVIDER]: { fullName: "R. Sharma",    email: "vendor@city.gov" },
  [UserRole.GOVERNMENT_ANALYST]: { fullName: "Priya Nair",   email: "analyst@city.gov" },
};

export function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [role, setRole]                 = useState<UserRole>(UserRole.CITIZEN);
  const [email, setEmail]               = useState<string>(DEMO_USERS[UserRole.CITIZEN].email);
  const [password, setPassword]         = useState<string>("••••••••");
  const [rememberMe, setRememberMe]     = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    setEmail(DEMO_USERS[newRole].email);
  };

  const handleLogin = (e?: FormEvent) => {
    if (e) e.preventDefault();

    login("dev-token", "dev-refresh-token", {
      userId: 1,
      fullName: DEMO_USERS[role].fullName,
      email: email || DEMO_USERS[role].email,
      role,
      status: "ACTIVE",
    });

    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen bg-slate-100/90 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-4xl bg-surface rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 border border-outline-variant/40">
        {/* ========================================================================= */}
        {/* LEFT PANEL – Blue Gradient Hero & Security info                           */}
        {/* ========================================================================= */}
        <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Subtle background decoration circles */}
          <div aria-hidden="true" className="absolute -top-24 -left-24 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div aria-hidden="true" className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-900/30 rounded-full blur-2xl pointer-events-none" />

          {/* Top: Logo & Branding */}
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
                <span className="material-symbols-outlined text-white text-[24px]" aria-hidden="true">
                  account_balance
                </span>
              </div>
              <span className="text-2xl font-extrabold tracking-tight text-white">
                CivicSaathi
              </span>
            </div>
          </div>

          {/* Middle: Headline & Description */}
          <div className="relative z-10 my-10 md:my-auto">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
              Empowering City<br />Governance
            </h1>
            <p className="text-blue-100/90 text-body-md leading-relaxed max-w-sm">
              Access your secure portal to manage complaints, work orders, and analytics for a more efficient municipality.
            </p>
          </div>

          {/* Bottom: Security Card & Footer */}
          <div className="relative z-10 space-y-6">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/15 flex items-start gap-3.5 shadow-sm">
              <div className="p-2 rounded-lg bg-white/15 text-white shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  verified_user
                </span>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-wider text-blue-200 uppercase">
                  SECURITY
                </p>
                <p className="text-body-sm font-semibold text-white mt-0.5">
                  Bank-grade encryption for all data.
                </p>
              </div>
            </div>

            <p className="text-[11px] text-blue-200/80 tracking-wide">
              © 2024 CivicSaathi Government Systems. All Rights Reserved.
            </p>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT PANEL – Form & Credentials Input                                     */}
        {/* ========================================================================= */}
        <div className="bg-surface p-8 sm:p-10 flex flex-col justify-between">
          <div>
            {/* Header */}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
              Welcome Back
            </h2>
            <p className="text-body-sm text-on-surface-variant mt-1.5 mb-6">
              Please enter your credentials to continue.
            </p>

            {/* Developer Role Switcher (Preserves dev workflow seamlessly) */}
            <div className="mb-6 p-3 rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center justify-between gap-3">
              <label htmlFor="dev-role-select" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider shrink-0 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-primary" aria-hidden="true">
                  developer_mode
                </span>
                Dev Role:
              </label>
              <select
                id="dev-role-select"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="bg-surface border border-outline-variant rounded-md px-2.5 py-1 text-body-sm text-on-surface font-medium focus:outline-none focus:ring-2 focus:ring-primary"
              >
                {Object.values(UserRole).map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Login Form */}
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Email / Username Field */}
              <div>
                <label htmlFor="email" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-1.5 block">
                  EMAIL OR USERNAME
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                    person
                  </span>
                  <Input
                    id="email"
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. j.doe@city.gov"
                    className="pl-10 h-11 text-body-md rounded-lg"
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider block">
                    PASSWORD
                  </label>
                  <a
                    href="#forgot"
                    onClick={(e) => { e.preventDefault(); alert("Forgot Password clicked."); }}
                    className="text-label-sm font-semibold text-primary hover:underline"
                  >
                    Forgot Password?
                  </a>
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                    lock
                  </span>
                  <Input
                    id="password"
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-on-surface p-1 rounded-md transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Keep Me Signed In Checkbox */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4 cursor-pointer"
                />
                <label htmlFor="rememberMe" className="text-body-sm text-on-surface-variant cursor-pointer select-none">
                  Keep me signed in for 30 days
                </label>
              </div>

              {/* Primary Login Button */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full h-11 font-semibold text-body-md rounded-lg shadow-md bg-blue-600 hover:bg-blue-700 text-white transition-colors mt-2"
              >
                Login
              </Button>
            </form>

            {/* Divider */}
            <div className="relative flex items-center justify-center my-6">
              <div className="border-t border-outline-variant/60 w-full" />
              <span className="bg-surface px-3 text-[10px] font-bold tracking-wider text-on-surface-variant/70 uppercase absolute">
                OR CONTINUE WITH
              </span>
            </div>

            {/* Government Portal Button */}
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => handleLogin()}
              className="w-full h-11 font-semibold text-body-sm border-outline-variant text-on-surface hover:bg-surface-container-low rounded-lg flex items-center justify-center gap-2.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                account_balance
              </span>
              National Government Portal
            </Button>
          </div>

          {/* Footer & Registration Links */}
          <div className="mt-8 pt-6 border-t border-outline-variant/40 space-y-4">
            {/* Registration CTAs */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider text-center">
                New to CivicSaathi?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  to={`${ROUTES.REGISTER}?type=citizen`}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container hover:border-primary/40 text-body-sm font-semibold text-on-surface transition-all group"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary group-hover:scale-110 transition-transform" aria-hidden="true">
                    person_add
                  </span>
                  Create Citizen Account
                </Link>
                <Link
                  to={`${ROUTES.REGISTER}?type=execution-provider`}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-outline-variant/60 bg-surface-container-low hover:bg-surface-container hover:border-primary/40 text-body-sm font-semibold text-on-surface transition-all group"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary group-hover:scale-110 transition-transform" aria-hidden="true">
                    engineering
                  </span>
                  Register as Execution Provider
                </Link>
              </div>
            </div>

            {/* Municipal employee informational notice */}
            <p className="text-[11px] text-on-surface-variant/70 text-center leading-relaxed px-2">
              Municipal employees (Department Officers and Government Analysts) receive their accounts from their administrator.
            </p>

            {/* Utility links */}
            <div className="flex items-center justify-center gap-4 text-xs text-on-surface-variant/80">
              <a href="#support" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">
                Support
              </a>
              <span>•</span>
              <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

