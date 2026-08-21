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
    <div className="w-full max-w-2xl mx-auto bg-surface dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10 border border-outline-variant/50 transition-all duration-300 animate-in fade-in zoom-in-95">
      {/* Top Branding Header */}
      <div className="flex flex-col items-center text-center mb-6">
        <Link to={ROUTES.LANDING} className="flex items-center gap-2.5 group mb-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 dark:bg-blue-600 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              account_balance
            </span>
          </div>
          <div className="text-left">
            <span className="text-2xl font-black tracking-tight text-on-surface block leading-none">
              CivicSaathi
            </span>
            <span className="text-[10px] font-bold tracking-widest text-primary uppercase mt-0.5 block">
              CITY GOVERNANCE
            </span>
          </div>
        </Link>

        <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight mt-1">
          Create Account
        </h1>
        <p className="text-body-sm text-on-surface-variant mt-1 max-w-md">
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
  );
}
