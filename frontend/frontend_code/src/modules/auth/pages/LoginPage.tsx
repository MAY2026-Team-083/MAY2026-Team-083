import { useState, useEffect, useCallback, type FormEvent } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { authApi } from "../api";
import { ROUTES } from "@/config/routes";
import { UserRole } from "@/types/enums";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function LoginPage() {
  const { user, isAuthenticated, login } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [searchParams] = useSearchParams();

  const paramRole = searchParams.get("role");
  const initialRole: UserRole =
    paramRole === "DEPARTMENT_OFFICER" ? UserRole.DEPARTMENT_OFFICER :
    paramRole === "EXECUTION_PROVIDER" ? UserRole.EXECUTION_PROVIDER :
    paramRole === "GOVERNMENT_ANALYST" ? UserRole.GOVERNMENT_ANALYST :
    UserRole.CITIZEN;

  const [role, setRole]                 = useState<UserRole>(initialRole);
  const [email, setEmail]               = useState<string>("");
  const [password, setPassword]         = useState<string>("");
  const [rememberMe, setRememberMe]     = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg]         = useState<string | null>(null);

  // Helper to extract full intended target URL (pathname + search + hash)
  const getRedirectTarget = useCallback((): string | null => {
    const fromState = (location.state as any)?.from;
    let target: string | null = null;

    if (fromState) {
      if (typeof fromState === "string") {
        target = fromState;
      } else if (fromState.pathname) {
        target = fromState.pathname + (fromState.search || "") + (fromState.hash || "");
      }
    }
    if (!target) {
      target = searchParams.get("redirect");
    }
    return (target && target !== ROUTES.LOGIN && target !== "/login") ? target : null;
  }, [location.state, searchParams]);

  // Redirect already authenticated users
  useEffect(() => {
    if (isAuthenticated) {
      const target = getRedirectTarget();
      if (target) {
        navigate(target, { replace: true });
      } else if (user?.role === UserRole.GOVERNMENT_ANALYST) {
        navigate(ROUTES.ANALYTICS, { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [isAuthenticated, user, getRedirectTarget, navigate]);

  const handleLogin = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (!email.trim()) {
      setErrorMsg("Please enter your email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setErrorMsg("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    try {
      const tokenData = await authApi.login({
        email: email.trim(),
        password,
      });

      login(tokenData.accessToken, tokenData.refreshToken, tokenData.user);
      toast.success(`Logged in as ${tokenData.user.role.replace("_", " ")}`);

      if (tokenData.user.mustChangePassword) {
        navigate(ROUTES.SET_PASSWORD, { replace: true });
        return;
      }

      const redirectTarget = getRedirectTarget();
      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else if (tokenData.user.role === UserRole.GOVERNMENT_ANALYST) {
        navigate(ROUTES.ANALYTICS, { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err: any) {
      const detail =
        err.response?.data?.error?.message ||
        err.response?.data?.detail ||
        "Invalid email or password. Please try again.";
      setErrorMsg(detail);
      toast.error(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full bg-surface dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-outline-variant/50 transition-all duration-300 animate-in fade-in zoom-in-95">
      {/* ========================================================================= */}
      {/* LEFT PANEL – Blue Gradient Hero & Security Info (5 Cols on Desktop)       */}
      {/* ========================================================================= */}
      <div className="md:col-span-5 bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
        {/* Background glow animations */}
        <div aria-hidden="true" className="absolute -top-24 -left-24 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div aria-hidden="true" className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-900/40 rounded-full blur-2xl pointer-events-none" />

        {/* Top: Logo & Branding */}
        <div className="relative z-10">
          <Link to={ROUTES.LANDING} className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-white text-[24px]" aria-hidden="true">
                account_balance
              </span>
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-white block leading-none">
                CivicSaathi
              </span>
              <span className="text-[10px] font-bold tracking-widest text-blue-200 uppercase mt-0.5 block">
                CITY GOVERNANCE
              </span>
            </div>
          </Link>
        </div>

        {/* Middle: Headline & Value Prop */}
        <div className="relative z-10 my-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-blue-100 shadow-inner">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Secure Governance Gateway</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-snug text-white">
            Empowering City Governance
          </h1>

          <p className="text-blue-100/90 text-body-sm sm:text-body-md leading-relaxed">
            Access your role portal to manage complaints, field work orders, and real-time municipal analytics.
          </p>
        </div>

        {/* Bottom: Security Badge & Platform Info */}
        <div className="relative z-10 space-y-3">
          <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-3 shadow-sm">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                security
              </span>
            </div>
            <div>
              <p className="text-xs font-bold text-white uppercase tracking-wider">SECURITY</p>
              <p className="text-xs text-blue-100 font-medium">Bank-grade 256-bit encryption for all data.</p>
            </div>
          </div>

          <p className="text-[11px] text-blue-200/80 tracking-wide text-center sm:text-left">
            © 2026 CivicSaathi. All Rights Reserved.
          </p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT PANEL – Role Selector & Login Form (7 Cols on Desktop)              */}
      {/* ========================================================================= */}
      <div className="md:col-span-7 bg-surface dark:bg-slate-900 p-8 sm:p-10 flex flex-col justify-between">
        <div>
          {/* Header */}
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
              Welcome Back
            </h2>
            <p className="text-body-sm text-on-surface-variant mt-1">
              Select your role portal and enter your credentials.
            </p>
          </div>

          {/* Segmented Role Selector */}
          <div className="mb-6 p-1.5 rounded-2xl bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/60 grid grid-cols-4 gap-1 shadow-inner">
            {[
              { r: UserRole.CITIZEN, label: "Citizen", icon: "groups" },
              { r: UserRole.DEPARTMENT_OFFICER, label: "Officer", icon: "assignment_ind" },
              { r: UserRole.EXECUTION_PROVIDER, label: "Vendor", icon: "engineering" },
              { r: UserRole.GOVERNMENT_ANALYST, label: "Analyst", icon: "analytics" },
            ].map(({ r, label, icon }) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`py-2 px-1.5 rounded-xl text-xs font-extrabold transition-all duration-200 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 select-none ${
                  role === r
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container/60"
                }`}
              >
                <span className="material-symbols-outlined text-[16px]">{icon}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            {errorMsg && (
              <div role="alert" className="p-3.5 rounded-xl bg-error-container text-on-error-container text-body-sm font-semibold flex items-center gap-2.5 animate-in fade-in duration-200">
                <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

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
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. j.doe@city.gov"
                  className="pl-10 h-11 text-body-md rounded-xl bg-surface-container-low dark:bg-slate-800/80 border-outline-variant/60 focus:ring-2 focus:ring-primary transition-all"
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
                  onClick={(e) => { e.preventDefault(); toast.info("Password reset instructions sent to your registered email."); }}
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
                  className="pl-10 pr-10 h-11 text-body-md rounded-xl bg-surface-container-low dark:bg-slate-800/80 border-outline-variant/60 focus:ring-2 focus:ring-primary transition-all"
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
              disabled={isSubmitting}
              className="w-full h-11 font-extrabold text-body-md rounded-xl shadow-lg bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white transition-all active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
                  Logging in…
                </>
              ) : (
                <>
                  Login
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </>
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center my-6">
            <div className="border-t border-outline-variant/60 w-full" />
            <span className="bg-surface dark:bg-slate-900 px-3 text-[10px] font-bold tracking-wider text-on-surface-variant/70 uppercase absolute">
              OR CONTINUE WITH
            </span>
          </div>

          {/* Government Portal Link */}
          <a
            href="https://www.india.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 font-bold text-body-sm border border-outline-variant/60 text-on-surface hover:bg-surface-container-low dark:hover:bg-slate-800 rounded-xl flex items-center justify-center gap-2.5 transition-all hover:border-primary/40 no-underline"
          >
            <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
              account_balance
            </span>
            National Government Portal (india.gov.in)
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant/60" aria-hidden="true">
              open_in_new
            </span>
          </a>
        </div>

        {/* Footer & Registration Links */}
        <div className="mt-8 pt-6 border-t border-outline-variant/40 space-y-4">
          <div className="space-y-2">
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider text-center">
              NEW TO CIVICSAATHI?
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Link
                to={`${ROUTES.REGISTER}?type=citizen`}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/60 bg-surface-container-low dark:bg-slate-800/80 hover:bg-surface-container hover:border-primary/40 text-body-sm font-bold text-on-surface transition-all group shadow-xs"
              >
                <span className="material-symbols-outlined text-[18px] text-primary group-hover:scale-110 transition-transform" aria-hidden="true">
                  person_add
                </span>
                Create Citizen Account
              </Link>

              <Link
                to={`${ROUTES.REGISTER}?type=execution-provider`}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/60 bg-surface-container-low dark:bg-slate-800/80 hover:bg-surface-container hover:border-primary/40 text-body-sm font-bold text-on-surface transition-all group shadow-xs"
              >
                <span className="material-symbols-outlined text-[18px] text-primary group-hover:scale-110 transition-transform" aria-hidden="true">
                  engineering
                </span>
                Register as Execution Provider
              </Link>
            </div>
          </div>

          {/* Municipal employee notice */}
          <p className="text-[11px] text-on-surface-variant/70 text-center leading-relaxed px-2">
            Municipal employees (Department Officers and Government Analysts) receive their accounts from their administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
