import { Link, useSearchParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import type { RegistrationTabType } from "../types";
import { AccountTypeSelector } from "../components/AccountTypeSelector";
import { CitizenRegistrationForm } from "../components/CitizenRegistrationForm";
import { ExecutionProviderRegistrationForm } from "../components/ExecutionProviderRegistrationForm";

export function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial account type from URL param ?type=execution-provider or ?type=citizen
  const paramType = searchParams.get("type");
  const activeType: RegistrationTabType =
    paramType === "execution-provider" ? "execution-provider" : "citizen";

  const handleTypeChange = (newType: RegistrationTabType) => {
    setSearchParams({ type: newType });
  };

  return (
    <div className="w-full bg-surface dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl shadow-2xl grid grid-cols-1 md:grid-cols-12 border border-outline-variant/50 transition-all duration-300 animate-in fade-in zoom-in-95">
      {/* ========================================================================= */}
      {/* LEFT PANEL – Blue Gradient Hero & Dynamic Messaging                       */}
      {/* ========================================================================= */}
      <div className="md:col-span-5 lg:col-span-4 bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-900 dark:from-slate-950 dark:via-blue-950 dark:to-slate-900 text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative rounded-t-3xl md:rounded-l-3xl md:rounded-tr-none overflow-hidden">
        {/* Background glow animations */}
        <div aria-hidden="true" className="absolute -top-24 -left-24 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div aria-hidden="true" className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-900/40 rounded-full blur-2xl pointer-events-none" />

        {/* Top Branding */}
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

        {/* Middle Dynamic Headline & Description */}
        <div className="relative z-10 my-8 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-sm">
            <span className="material-symbols-outlined text-white text-[26px]" aria-hidden="true">
              {activeType === "citizen" ? "person_add" : "engineering"}
            </span>
          </div>

          {activeType === "citizen" ? (
            <>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight tracking-tight">
                Join the movement for a smarter city.
              </h1>
              <p className="text-blue-100/90 text-body-sm leading-relaxed">
                Empowering citizens to report, resolve, and reshape their local environment through transparent governance.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight tracking-tight">
                Partner with your city for civic delivery.
              </h1>
              <p className="text-blue-100/90 text-body-sm leading-relaxed">
                Connect your agency to municipal work orders, track execution milestones, and deliver quality public infrastructure.
              </p>
            </>
          )}
        </div>

        {/* Bottom Dynamic Trust Badge */}
        <div className="relative z-10 space-y-3">
          {activeType === "citizen" ? (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15 flex items-center gap-3 shadow-sm">
              <div className="flex -space-x-2 overflow-hidden shrink-0">
                <div className="inline-block h-7 w-7 rounded-full ring-2 ring-blue-600 bg-blue-300 flex items-center justify-center text-blue-900 font-bold text-xs">
                  JD
                </div>
                <div className="inline-block h-7 w-7 rounded-full ring-2 ring-blue-600 bg-amber-200 flex items-center justify-center text-amber-900 font-bold text-xs">
                  AS
                </div>
                <div className="inline-block h-7 w-7 rounded-full ring-2 ring-blue-600 bg-teal-200 flex items-center justify-center text-teal-900 font-bold text-xs">
                  RK
                </div>
              </div>
              <span className="text-xs font-bold text-white">
                Join 61,000+ active citizens
              </span>
            </div>
          ) : (
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15 flex items-center gap-3 shadow-sm">
              <span className="material-symbols-outlined text-[22px] text-blue-200 shrink-0" aria-hidden="true">
                verified
              </span>
              <span className="text-xs font-bold text-white">
                Verified Municipal Partner Portal
              </span>
            </div>
          )}

          <p className="text-[10px] text-blue-200/80 tracking-wide text-center sm:text-left">
            © 2026 CivicSaathi. All Rights Reserved.
          </p>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT PANEL – Account Type Switcher & Dynamic Form                        */}
      {/* ========================================================================= */}
      <div className="md:col-span-7 lg:col-span-8 bg-surface dark:bg-slate-900 p-6 sm:p-8 lg:p-10 flex flex-col justify-between rounded-b-3xl md:rounded-r-3xl md:rounded-bl-none">
        <div>
          {/* Header */}
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
              Create Account
            </h2>
            <p className="text-body-sm text-on-surface-variant mt-1">
              Please fill in your details to get started with your civic journey.
            </p>
          </div>

          {/* Account Type Segmented Selector */}
          <AccountTypeSelector value={activeType} onChange={handleTypeChange} />

          {/* Render selected registration form */}
          {activeType === "citizen" ? (
            <CitizenRegistrationForm />
          ) : (
            <ExecutionProviderRegistrationForm />
          )}
        </div>

        {/* Footer & Navigation Link */}
        <div className="mt-8 pt-6 border-t border-outline-variant/40 text-center">
          <p className="text-body-sm text-on-surface-variant">
            Already have an account?{" "}
            <Link to={ROUTES.LOGIN} className="font-extrabold text-primary hover:underline ml-1">
              Log in here &rsaquo;
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
