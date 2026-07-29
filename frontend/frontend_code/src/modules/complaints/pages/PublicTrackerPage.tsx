import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useComplaintDetail } from "../hooks/useComplaintDetail";
import { Button } from "@/components/ui/Button";

export function PublicTrackerPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [docketInput, setDocketInput] = useState(id ?? "CS-2026-000501");
  const [searchedDocket, setSearchedDocket] = useState(id ?? "CS-2026-000501");

  // Extract numeric id if available, or pass 1 as fallback mock identifier
  const numericId = parseInt(searchedDocket.replace(/\D/g, ""), 10) || 1;
  const { complaint, history: _history } = useComplaintDetail(numericId);

  const handleTrackStatus = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (docketInput.trim()) {
      setSearchedDocket(docketInput.trim());
      navigate(`/track?docket=${encodeURIComponent(docketInput.trim())}`, { replace: true });
    }
  };

  const activeComplaint = complaint.data;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans text-on-surface">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="bg-surface border-b border-outline-variant/40 px-6 sm:px-12 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link to={ROUTES.LANDING} className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                account_balance
              </span>
            </div>
            <span className="text-xl font-extrabold tracking-tight text-primary">
              CivicSaathi
            </span>
          </Link>

          <div className="flex items-center gap-6">
            <Link to={ROUTES.LANDING} className="text-body-sm font-semibold text-on-surface hover:text-primary transition-colors">
              Home
            </Link>
            <a href="#help" onClick={(e) => e.preventDefault()} className="text-body-sm font-semibold text-on-surface hover:text-primary transition-colors">
              Help
            </a>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => navigate(ROUTES.LOGIN)}
              className="h-9 px-4 font-semibold border-outline-variant text-on-surface hover:bg-surface-container-low rounded-lg"
            >
              Login
            </Button>
          </div>
        </div>
      </header>

      {/* ── Main Content ────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        {/* Title */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
            Track Your Complaint
          </h1>
          <p className="text-body-md text-on-surface-variant max-w-md mx-auto">
            Enter your docket number to see the real-time status of your grievance.
          </p>
        </div>

        {/* Search Input Card */}
        <form onSubmit={handleTrackStatus} className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm p-6 max-w-xl mx-auto space-y-4">
          <div>
            <label htmlFor="docketNumber" className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block mb-1.5">
              COMPLAINT DOCKET NUMBER
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[20px] pointer-events-none" aria-hidden="true">
                search
              </span>
              <input
                id="docketNumber"
                type="text"
                value={docketInput}
                onChange={(e) => setDocketInput(e.target.value)}
                placeholder="e.g. CS-2026-000501"
                className="w-full pl-10 pr-4 h-12 text-body-md bg-surface-container-lowest border border-outline-variant rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md transition-colors"
          >
            Track Status
          </Button>
        </form>

        {/* Results Section (Matches Reference Image 1) */}
        {searchedDocket && (
          <div className="space-y-4">
            <div className="bg-surface rounded-2xl border border-outline-variant/50 shadow-sm overflow-hidden divide-y divide-outline-variant/30">
              {/* Docket Details Bar */}
              <div className="p-5 bg-slate-100/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    DOCKET DETAILS
                  </p>
                  <p className="text-body-md font-bold text-on-surface mt-0.5">
                    Docket No: <span className="font-extrabold text-primary">{searchedDocket}</span>
                    <span className="mx-2 text-on-surface-variant/40">|</span>
                    Category: <span className="text-on-surface font-semibold">{(activeComplaint as any)?.category ?? "Roads & Potholes"}</span>
                  </p>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-label-sm font-bold">
                    <span className="w-2 h-2 rounded-full bg-blue-600" />
                    IN_PROGRESS
                  </span>
                </div>
              </div>

              {/* Progress Timeline */}
              <div className="p-6">
                <div className="relative flex items-center justify-between max-w-2xl mx-auto">
                  <div className="absolute top-4 left-6 right-6 h-0.5 bg-outline-variant/40 -z-0" aria-hidden="true" />
                  
                  {/* Step 1: Submitted */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-body-sm shadow-sm">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </div>
                    <span className="text-label-sm font-bold text-blue-600 mt-2">Submitted</span>
                  </div>

                  {/* Step 2: Assigned */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-body-sm shadow-sm">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </div>
                    <span className="text-label-sm font-bold text-blue-600 mt-2">Assigned</span>
                  </div>

                  {/* Step 3: In Progress */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-blue-600 ring-4 ring-blue-100 text-white flex items-center justify-center font-bold text-body-sm shadow-md">
                      <span className="material-symbols-outlined text-[16px]">engineering</span>
                    </div>
                    <span className="text-label-sm font-bold text-blue-600 mt-2">In Progress</span>
                  </div>

                  {/* Step 4: Resolved */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-surface border-2 border-outline-variant/60 text-on-surface-variant/40 flex items-center justify-center font-bold text-body-sm">
                      <span className="material-symbols-outlined text-[16px]">check</span>
                    </div>
                    <span className="text-label-sm font-semibold text-on-surface-variant/50 mt-2">Resolved</span>
                  </div>
                </div>
              </div>

              {/* Assigned Authority & Last Update */}
              <div className="p-6 space-y-4">
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    ASSIGNED AUTHORITY
                  </p>
                  <p className="text-body-md font-bold text-on-surface mt-0.5">
                    BBMP Roads - Ward 142
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <div>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                      LAST UPDATE
                    </p>
                    <p className="text-body-sm text-on-surface-variant mt-0.5 max-w-lg leading-relaxed">
                      The assigned team is currently on-site for inspection and material staging. Repair work is scheduled to commence within 24 hours.
                    </p>
                  </div>

                  <Link
                    to={ROUTES.LOGIN}
                    className="inline-flex items-center gap-1.5 text-body-sm font-bold text-primary hover:underline shrink-0"
                  >
                    Login to view full history, location, and resolution photos
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Bottom 3 Info Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-surface p-4 rounded-2xl border border-outline-variant/50 shadow-sm flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-on-surface-variant flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">schedule</span>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    EST. RESOLUTION
                  </p>
                  <p className="text-body-sm font-bold text-on-surface mt-0.5">
                    Oct 24, 2026
                  </p>
                </div>
              </div>

              <div className="bg-surface p-4 rounded-2xl border border-outline-variant/50 shadow-sm flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">warning</span>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    PRIORITY
                  </p>
                  <p className="text-body-sm font-bold text-on-surface mt-0.5">
                    Medium
                  </p>
                </div>
              </div>

              <div className="bg-surface p-4 rounded-2xl border border-outline-variant/50 shadow-sm flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">report_problem</span>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">
                    ISSUE TYPE
                  </p>
                  <p className="text-body-sm font-bold text-on-surface mt-0.5">
                    Public Hazard
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="bg-surface border-t border-outline-variant/40 px-6 py-6 text-center text-xs text-on-surface-variant space-y-2">
        <p className="font-bold tracking-wider uppercase text-[10px]">
          CIVICSAATHI | MUNICIPAL GRIEVANCE REDRESSAL PLATFORM | &copy; 2026
        </p>
        <div className="flex items-center justify-center gap-4 text-on-surface-variant/80">
          <a href="#privacy" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">
            Privacy Policy
          </a>
          <span>•</span>
          <a href="#terms" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">
            Terms of Service
          </a>
          <span>•</span>
          <a href="#support" onClick={(e) => e.preventDefault()} className="hover:text-primary transition-colors">
            Contact Support
          </a>
        </div>
      </footer>
    </div>
  );
}
