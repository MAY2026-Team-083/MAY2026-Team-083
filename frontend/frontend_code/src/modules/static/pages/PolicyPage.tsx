import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";

type PolicyType = "terms" | "privacy" | "agreement" | "compliance";

const POLICY_TITLES: Record<PolicyType, { title: string; subtitle: string; icon: string }> = {
  terms: {
    title: "Citizen Terms & Conditions",
    subtitle: "Terms of service governing citizen participation and complaint reporting on CivicSaathi.",
    icon: "gavel",
  },
  privacy: {
    title: "Privacy Policy & Data Governance",
    subtitle: "How CivicSaathi collects, protects, and handles personal data and civic telemetry.",
    icon: "shield_lock",
  },
  agreement: {
    title: "Execution Provider Master Agreement",
    subtitle: "Standard operating terms, SLA compliance, and work order execution contracts for municipal vendors.",
    icon: "contract",
  },
  compliance: {
    title: "Municipal Compliance & Safety Standards",
    subtitle: "Mandatory safety, quality audit, and environmental compliance standards for contractors.",
    icon: "verified_user",
  },
};

export function PolicyPage({ type }: { type: PolicyType }) {
  const policyInfo = POLICY_TITLES[type] || POLICY_TITLES.terms;

  return (
    <div className="w-full max-w-4xl mx-auto my-8 p-6 sm:p-10 bg-surface dark:bg-slate-900 rounded-3xl shadow-2xl border border-outline-variant/50 transition-all duration-300">
      {/* Top Banner */}
      <div className="mb-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 flex items-start gap-3">
        <span className="material-symbols-outlined text-amber-700 dark:text-amber-400 text-[24px] shrink-0 mt-0.5" aria-hidden="true">
          info
        </span>
        <div>
          <h4 className="text-body-sm font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wider">
            Draft / Placeholder Document Notice
          </h4>
          <p className="text-body-xs text-amber-800 dark:text-amber-300/90 mt-0.5 leading-relaxed">
            This document represents a working placeholder draft for municipal governance review. Final legal terms are subject to formal ratification by the Municipal Corporation Authority.
          </p>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center gap-4 mb-8 pb-6 border-b border-outline-variant/40">
        <div className="w-14 h-14 rounded-2xl bg-blue-600/10 dark:bg-blue-500/20 flex items-center justify-center text-primary shrink-0 border border-primary/20">
          <span className="material-symbols-outlined text-[32px]">{policyInfo.icon}</span>
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-on-surface tracking-tight">
            {policyInfo.title}
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-1">
            {policyInfo.subtitle}
          </p>
          <p className="text-[11px] font-bold text-on-surface-variant/70 uppercase tracking-widest mt-2">
            Effective Date: May 1, 2026 • Version 1.0 (Draft)
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-6 text-on-surface-variant text-body-md leading-relaxed">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-on-surface tracking-tight">1. Purpose & Scope</h2>
          <p>
            CivicSaathi operates as a public municipal governance platform connecting citizens, municipal department officers, and execution contractors. All users participating on the platform must adhere to transparent, lawful, and accountable conduct.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-on-surface tracking-tight">2. User Responsibilities</h2>
          <p>
            Users are required to submit accurate, non-misleading information during account creation, complaint reporting, and work order dispatch. False reporting, fraudulent license submissions, or unauthorized data access will result in immediate account suspension and municipal investigation.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-on-surface tracking-tight">3. Data Integrity & Verification</h2>
          <p>
            All submitted evidence, location coordinates, and completion proofs are logged with cryptographic verification timestamps. Execution Providers are subject to random municipal quality audits and SLA compliance evaluations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-on-surface tracking-tight">4. Modifications & Notices</h2>
          <p>
            The Municipal Corporation reserves the right to update these compliance standards and operating terms periodically. Registered users will receive advance notification of significant policy changes.
          </p>
        </section>
      </div>

      {/* Navigation Footer */}
      <div className="mt-10 pt-6 border-t border-outline-variant/40 flex items-center justify-between">
        <Link
          to={ROUTES.REGISTER}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-variant hover:bg-outline-variant/40 text-on-surface font-semibold text-body-sm transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back to Registration
        </Link>
        <Link
          to={ROUTES.LANDING}
          className="text-body-sm font-bold text-primary hover:underline"
        >
          Go to Home Page
        </Link>
      </div>
    </div>
  );
}
