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
    <div className="w-full max-w-3xl mx-auto bg-surface dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10 border border-outline-variant/50 transition-all duration-300 animate-in fade-in zoom-in-95">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
          Create Account
        </h1>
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
