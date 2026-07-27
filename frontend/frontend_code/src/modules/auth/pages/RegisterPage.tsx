import { Link, useSearchParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import type { AccountType } from "../types";
import { AccountTypeSelector } from "../components/AccountTypeSelector";
import { CitizenRegistrationForm } from "../components/CitizenRegistrationForm";
import { ExecutionProviderRegistrationForm } from "../components/ExecutionProviderRegistrationForm";

export function RegisterPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial account type from URL param ?type=execution-provider or ?type=citizen
  const paramType = searchParams.get("type");
  const activeType: AccountType =
    paramType === "execution-provider" ? "execution-provider" : "citizen";

  const handleTypeChange = (newType: AccountType) => {
    setSearchParams({ type: newType });
  };

  return (
    <div className="min-h-screen bg-slate-100/90 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-4xl bg-surface rounded-2xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2 border border-outline-variant/40">
        {/* ========================================================================= */}
        {/* LEFT PANEL – Blue Gradient Hero & Dynamic Messaging                         */}
        {/* ========================================================================= */}
        <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-blue-800 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          {/* Background decoration blur elements */}
          <div aria-hidden="true" className="absolute -top-24 -left-24 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div aria-hidden="true" className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-900/30 rounded-full blur-2xl pointer-events-none" />

          {/* Top Branding */}
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 shadow-inner">
                <span className="material-symbols-outlined text-white text-[24px]" aria-hidden="true">
                  account_balance
                </span>
              </div>
              <div>
                <span className="text-2xl font-extrabold tracking-tight text-white block leading-none">
                  CivicSaathi
                </span>
                <span className="text-[10px] font-bold tracking-widest text-blue-200 uppercase mt-0.5 block">
                  CITY GOVERNANCE
                </span>
              </div>
            </div>
          </div>

          {/* Middle Dynamic Headline & Description */}
          <div className="relative z-10 my-10 md:my-auto">
            <div className="w-12 h-12 rounded-xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 mb-6 shadow-sm">
              <span className="material-symbols-outlined text-white text-[28px]" aria-hidden="true">
                {activeType === "citizen" ? "person_add" : "engineering"}
              </span>
            </div>

            {activeType === "citizen" ? (
              <>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
                  Join the movement<br />for a smarter city.
                </h1>
                <p className="text-blue-100/90 text-body-md leading-relaxed max-w-sm">
                  Empowering citizens to report, resolve, and reshape their local environment through transparent governance.
                </p>
              </>
            ) : (
              <>
                <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
                  Partner with your city<br />for civic delivery.
                </h1>
                <p className="text-blue-100/90 text-body-md leading-relaxed max-w-sm">
                  Connect your agency to municipal work orders, track execution milestones, and deliver quality public infrastructure.
                </p>
              </>
            )}
          </div>

          {/* Bottom Dynamic Trust Badge */}
          <div className="relative z-10">
            {activeType === "citizen" ? (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/15 flex items-center gap-3 shadow-sm max-w-fit">
                <div className="flex -space-x-2 overflow-hidden">
                  <div className="inline-block h-8 w-8 rounded-full ring-2 ring-blue-600 bg-blue-300 flex items-center justify-center text-blue-900 font-bold text-xs">
                    JD
                  </div>
                  <div className="inline-block h-8 w-8 rounded-full ring-2 ring-blue-600 bg-amber-200 flex items-center justify-center text-amber-900 font-bold text-xs">
                    AS
                  </div>
                  <div className="inline-block h-8 w-8 rounded-full ring-2 ring-blue-600 bg-teal-200 flex items-center justify-center text-teal-900 font-bold text-xs">
                    RK
                  </div>
                </div>
                <span className="text-body-sm font-semibold text-white pr-2">
                  Join 12,000+ active citizens
                </span>
              </div>
            ) : (
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-3.5 border border-white/15 flex items-center gap-3 shadow-sm max-w-fit">
                <span className="material-symbols-outlined text-[24px] text-blue-200" aria-hidden="true">
                  verified
                </span>
                <span className="text-body-sm font-semibold text-white pr-2">
                  Verified Municipal Partner Portal
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* RIGHT PANEL – Account Type Switcher & Dynamic Registration Form            */}
        {/* ========================================================================= */}
        <div className="bg-surface p-8 sm:p-10 flex flex-col justify-between overflow-y-auto max-h-[90vh]">
          <div>
            {/* Header */}
            <h2 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
              Create Account
            </h2>
            <p className="text-body-sm text-on-surface-variant mt-1.5 mb-6">
              Please fill in your details to get started with your civic journey.
            </p>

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
              <Link to={ROUTES.LOGIN} className="font-bold text-primary hover:underline ml-0.5">
                Log in here
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Footer Trust Badges */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-on-surface-variant/80">
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant/70" aria-hidden="true">
            verified_user
          </span>
          <span>Secure Encryption</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant/70" aria-hidden="true">
            policy
          </span>
          <span>GDPR Compliant</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px] text-on-surface-variant/70" aria-hidden="true">
            support_agent
          </span>
          <span>24/7 Helpline</span>
        </div>
      </div>
    </div>
  );
}
