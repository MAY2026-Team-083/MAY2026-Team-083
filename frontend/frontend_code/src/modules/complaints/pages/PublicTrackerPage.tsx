import { useState, useEffect, useRef, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";
import { useComplaintByDocket } from "../hooks/useComplaintDetail";
import { useRecentComplaints } from "../hooks/useComplaints";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Badge } from "@/components/ui/Badge";
import { ComplaintStatus, UserRole } from "@/types/enums";
import { formatDateTime, formatDate, timeAgo } from "@/lib/utils";

export function PublicTrackerPage() {
  const { isAuthenticated, user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const recentComplaints = useRecentComplaints({ limit: 3 });
  const recentDockets = recentComplaints.data?.data?.map((c) => c.docketNumber) || [];

  const initialDocket = searchParams.get("docket") || "";

  // Parse origin complaint navigation parameters
  const rawFrom = searchParams.get("from") || "";
  const rawComplaint = searchParams.get("complaint") || searchParams.get("fromDocket") || "";
  const cleanComplaint = rawComplaint.trim();
  const isValidOriginDocket = /^[A-Za-z0-9\-_]+$/.test(cleanComplaint);
  const isFromComplaint = rawFrom.toLowerCase() === "complaint" && isValidOriginDocket;
  const originComplaint = isFromComplaint ? cleanComplaint : null;

  const [docketInput, setDocketInput] = useState(initialDocket);
  const [searchedDocket, setSearchedDocket] = useState(initialDocket);

  useEffect(() => {
    const docketParam = searchParams.get("docket") || "";
    setDocketInput(docketParam);
    setSearchedDocket(docketParam);
  }, [searchParams]);

  const handleBack = () => {
    if (isFromComplaint && originComplaint) {
      navigate(`/complaints/${encodeURIComponent(originComplaint)}`);
    } else {
      if (window.history.length > 1 && document.referrer && document.referrer.includes(window.location.host)) {
        navigate(-1);
      } else {
        navigate(isAuthenticated ? ROUTES.CITIZEN_DASHBOARD : ROUTES.LANDING);
      }
    }
  };

  const searchParamsToKeep = originComplaint
    ? `&from=complaint&complaint=${encodeURIComponent(originComplaint)}`
    : "";

  // Live polling (15s interval configured in useComplaintByDocket)
  const { complaint, history } = useComplaintByDocket(searchedDocket);
  const isLoading = complaint.isLoading;
  const activeComplaint = complaint.data;

  // Track previous status to notify user of live backend changes
  const prevStatusRef = useRef<ComplaintStatus | undefined>(undefined);
  useEffect(() => {
    if (activeComplaint?.status) {
      if (prevStatusRef.current && prevStatusRef.current !== activeComplaint.status) {
        toast.info(`Live Update: Docket status transitioned to ${activeComplaint.status}`);
      }
      prevStatusRef.current = activeComplaint.status;
    }
  }, [activeComplaint?.status]);

  // Dynamic seconds ago counter for live poll timestamp
  const [secondsAgo, setSecondsAgo] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      if (complaint.dataUpdatedAt) {
        setSecondsAgo(Math.max(0, Math.floor((Date.now() - complaint.dataUpdatedAt) / 1000)));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [complaint.dataUpdatedAt]);

  const handleTrackStatus = (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!docketInput.trim()) {
      toast.error("Please enter a valid docket number");
      return;
    }
    const clean = docketInput.trim().toUpperCase();
    setSearchedDocket(clean);
    navigate(`/track?docket=${encodeURIComponent(clean)}${searchParamsToKeep}`, { replace: true });
  };

  const handleCopyDocket = () => {
    navigator.clipboard.writeText(searchedDocket);
    toast.success("Docket ID copied to clipboard!");
  };

  const getStepIndex = (status?: ComplaintStatus): number => {
    switch (status) {
      case ComplaintStatus.SUBMITTED: return 0;
      case ComplaintStatus.CONFIRMED:
      case ComplaintStatus.ASSIGNED: return 1;
      case ComplaintStatus.IN_PROGRESS:
      case ComplaintStatus.REOPENED: return 2;
      case ComplaintStatus.RESOLVED:
      case ComplaintStatus.VERIFIED:
      case ComplaintStatus.CLOSED: return 3;
      default: return 0;
    }
  };

  const activeStep = activeComplaint ? getStepIndex(activeComplaint.status) : 0;
  const historyItems = history.data || [];
  const latestHistory = historyItems[historyItems.length - 1];

  const timelineSteps = [
    { id: "submitted", label: "Submitted", date: activeComplaint ? formatDateTime(activeComplaint.submissionDate) : "—", icon: "assignment_turned_in", desc: "Grievance logged & ticket generated" },
    { id: "assigned", label: "Assigned", date: historyItems.find((h) => h.newStatus === ComplaintStatus.ASSIGNED || h.newStatus === ComplaintStatus.CONFIRMED) ? formatDateTime(historyItems.find((h) => h.newStatus === ComplaintStatus.ASSIGNED || h.newStatus === ComplaintStatus.CONFIRMED)?.updatedAt) : activeStep >= 1 ? "In Verification" : "Pending Assignment", icon: "badge", desc: activeComplaint?.ward ? `Municipal Ward: ${activeComplaint.ward}` : "Assigned to Municipal Department" },
    { id: "in_progress", label: "In Progress", date: historyItems.find((h) => h.newStatus === ComplaintStatus.IN_PROGRESS) ? formatDateTime(historyItems.find((h) => h.newStatus === ComplaintStatus.IN_PROGRESS)?.updatedAt) : activeStep >= 2 ? "In Progress" : "Pending Work Order", icon: "engineering", desc: "On-site inspection & resolution active" },
    { id: "resolved", label: "Resolved", date: activeComplaint?.resolutionDate ? formatDate(activeComplaint.resolutionDate) : historyItems.find((h) => h.newStatus === ComplaintStatus.RESOLVED || h.newStatus === ComplaintStatus.CLOSED) ? formatDateTime(historyItems.find((h) => h.newStatus === ComplaintStatus.RESOLVED || h.newStatus === ComplaintStatus.CLOSED)?.updatedAt) : "Pending Completion", icon: "task_alt", desc: "Final verification & closure" },
  ];

  return (
    <div className="min-h-screen bg-background dark:bg-slate-950 flex flex-col justify-between font-sans text-on-surface transition-colors duration-200">
      <header className="sticky top-0 z-40 bg-surface/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-outline-variant/50 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link to={isAuthenticated ? "/dashboard" : ROUTES.LANDING} className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-bold shadow-md group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[22px]">account_balance</span>
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-on-surface block leading-none">CivicSaathi</span>
              <span className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 tracking-widest uppercase mt-0.5 block">{isAuthenticated ? "GOVERNANCE TRACKER" : "PUBLIC TRACKER"}</span>
            </div>
          </Link>
          <div className="flex items-center gap-3 sm:gap-4">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        {/* Navigation / Return Control */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            aria-label={isFromComplaint && originComplaint ? `Back to Complaint ${originComplaint}` : "Go back to previous page"}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface dark:bg-slate-900 border border-outline-variant/60 text-xs font-extrabold text-on-surface hover:text-blue-600 dark:hover:text-blue-400 hover:bg-surface-container-low dark:hover:bg-slate-800 transition-all shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/40 active:scale-98"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            {isFromComplaint && originComplaint ? (
              <span>Back to Complaint <strong className="font-mono text-blue-600 dark:text-blue-400">{originComplaint}</strong></span>
            ) : (
              <span>Back</span>
            )}
          </button>
        </div>

        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-on-surface tracking-tight">Track Grievance Status</h1>
          <p className="text-body-md text-on-surface-variant max-w-lg mx-auto leading-relaxed">Enter your unique complaint docket number to inspect real-time progress.</p>
        </div>

        <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-xl p-6 sm:p-8 max-w-2xl mx-auto space-y-4 relative overflow-hidden">
          <form onSubmit={handleTrackStatus} className="space-y-4 relative z-10">
            <div>
              <label htmlFor="docketNumber" className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-2 block">COMPLAINT DOCKET NUMBER <span className="text-error">*</span></label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/60 text-[22px] pointer-events-none">search</span>
                <input id="docketNumber" type="text" value={docketInput} onChange={(e) => setDocketInput(e.target.value)} placeholder="e.g. CS-2026-100001" className="w-full pl-12 pr-10 h-12 text-body-md font-semibold bg-surface-container-low dark:bg-slate-800/80 border border-outline-variant/60 rounded-xl text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-on-surface-variant/40 uppercase tracking-wide" />
                {docketInput && (
                  <button type="button" onClick={() => setDocketInput("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50 hover:text-on-surface p-1 rounded-md">
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              {isAuthenticated && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-on-surface-variant/70 font-semibold text-[11px]">Your Recent:</span>
                  {recentDockets.length === 0 ? <span className="text-xs text-on-surface-variant/60 italic">No recent complaints</span> : recentDockets.map((doc) => (
                    <button key={doc} type="button" onClick={() => { setDocketInput(doc); setSearchedDocket(doc); navigate(`/track?docket=${encodeURIComponent(doc)}${searchParamsToKeep}`, { replace: true }); }} className="px-2.5 py-1 rounded-lg bg-surface-container-low hover:bg-surface-container dark:bg-slate-800 dark:hover:bg-slate-700 text-on-surface-variant hover:text-on-surface font-mono font-bold transition-colors border border-outline-variant/40">{doc}</button>
                  ))}
                </div>
              )}
              <Button type="submit" variant="primary" size="md" isLoading={isLoading} className="w-full sm:w-auto h-11 px-8 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl shadow-md transition-all shrink-0">Track Grievance</Button>
            </div>
          </form>
        </div>

        {searchedDocket && complaint.isError && (
          <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-red-500/40 p-6 sm:p-8 shadow-lg text-center space-y-3 max-w-2xl mx-auto animate-in fade-in duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto border border-red-200/50">
              <span className="material-symbols-outlined text-[24px]">{(complaint.error as any)?.response?.status === 403 ? "lock" : "search_off"}</span>
            </div>
            <h3 className="text-title-md font-bold text-on-surface">{(complaint.error as any)?.response?.status === 403 ? "Access Restricted" : "Complaint Docket Not Found"}</h3>
            <p className="text-body-sm text-on-surface-variant max-w-md mx-auto">{(complaint.error as any)?.response?.status === 403 ? "You do not have authorization to view this complaint docket." : `No complaint record matches docket number "${searchedDocket}". Please check the number and try again.`}</p>
          </div>
        )}

        {searchedDocket && activeComplaint && !complaint.isError && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-lg overflow-hidden divide-y divide-outline-variant/40">
              {/* Read-Only Notice Banner */}
              <div className="bg-blue-50/80 dark:bg-slate-800/80 px-6 py-3 border-b border-blue-200/50 dark:border-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs font-medium">
                <div className="flex items-center gap-2 text-blue-900 dark:text-blue-200">
                  <span className="material-symbols-outlined text-[18px] text-blue-600 dark:text-blue-400">visibility</span>
                  <span><strong>Read-Only Tracker:</strong> Showing live status by docket number. For full case management or reports, view full Complaint Detail.</span>
                </div>
                {isAuthenticated && activeComplaint.complaintId && (
                  <button
                    type="button"
                    onClick={() => navigate(`/complaints/${activeComplaint.complaintId}`)}
                    className="text-blue-700 dark:text-blue-300 font-extrabold hover:underline flex items-center gap-1 shrink-0 text-xs"
                  >
                    <span>Full Case File</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </button>
                )}
              </div>

              <div className="p-6 bg-gradient-to-r from-blue-50/80 via-surface to-blue-50/50 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-widest">DOCKET DETAILS</span>
                    <button type="button" onClick={handleCopyDocket} className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1" title="Copy Docket ID">
                      <span className="material-symbols-outlined text-[14px]">content_copy</span>Copy
                    </button>
                  </div>
                  <p className="text-body-sm text-on-surface-variant font-medium flex items-center flex-wrap gap-2">
                    <span>Category: <strong className="text-on-surface font-bold">{activeComplaint.category || "Civic Grievance"}</strong></span>
                    {activeComplaint.issueType && (
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-200 text-xs font-extrabold border border-blue-200 dark:border-blue-800">
                        {activeComplaint.issueType}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 text-[11px] font-extrabold shadow-2xs">
                    <span className={`w-2 h-2 rounded-full bg-emerald-500 ${complaint.isFetching ? "animate-ping" : "animate-pulse"}`} />
                    <span>{complaint.isFetching ? "Refreshing..." : `Live • ${secondsAgo === 0 ? "Just now" : `${secondsAgo}s ago`}`}</span>
                  </div>
                  <Badge tone="blue" className="px-3.5 py-1.5 text-xs font-black tracking-wide uppercase shadow-2xs">
                    {activeComplaint.status}
                  </Badge>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between max-w-3xl mx-auto">
                  <h3 className="text-title-sm font-bold text-on-surface">Resolution Progress</h3>
                  <span className="text-xs font-semibold text-on-surface-variant">Step {activeStep + 1} of 4</span>
                </div>
                <div className="relative flex items-center justify-between max-w-3xl mx-auto">
                  <div className="absolute top-5 left-8 right-8 h-1 bg-outline-variant/40 -z-0 rounded-full" aria-hidden="true" />
                  <div className="absolute top-5 left-8 h-1 bg-blue-600 -z-0 rounded-full transition-all duration-500" style={{ width: `${(activeStep / (timelineSteps.length - 1)) * 100}%` }} aria-hidden="true" />
                  {timelineSteps.map((step, idx) => {
                    const isPassed = idx < activeStep;
                    const isCurrent = idx === activeStep;
                    return (
                      <div key={step.id} className="relative z-10 flex flex-col items-center text-center group">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-body-sm font-extrabold transition-all duration-300 ${isPassed ? "bg-blue-600 text-white shadow-md" : isCurrent ? "bg-blue-600 text-white ring-4 ring-blue-100 dark:ring-blue-900/80 shadow-lg scale-110" : "bg-surface dark:bg-slate-800 border-2 border-outline-variant/60 text-on-surface-variant/40"}`}>
                          {isPassed ? <span className="material-symbols-outlined text-[18px]">check</span> : <span className="material-symbols-outlined text-[18px]">{step.icon}</span>}
                        </div>
                        <span className={`text-xs font-extrabold mt-2.5 ${isPassed || isCurrent ? "text-on-surface" : "text-on-surface-variant/50"}`}>{step.label}</span>
                        <span className="text-[10px] font-semibold text-on-surface-variant/70 mt-0.5">{step.date}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="max-w-3xl mx-auto p-4 rounded-2xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/60 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-[18px]">info</span></div>
                  <div>
                    <p className="text-body-sm font-bold text-on-surface">Current Milestone: {timelineSteps[activeStep].label}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{timelineSteps[activeStep].desc}</p>
                  </div>
                </div>
              </div>

              {/* Information Grid */}
              <div className="p-6 sm:p-8 space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <p className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1">
                      ASSIGNED MUNICIPAL WARD / JURISDICTION
                    </p>
                    <p className="text-body-md font-bold text-on-surface flex items-center gap-2">
                      <span className="material-symbols-outlined text-blue-600 text-[18px]">corporate_fare</span>
                      {activeComplaint.ward || "Municipal Ward: Not Assigned"}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1">
                      INCIDENT LOCATION / ADDRESS
                    </p>
                    <p className="text-body-md font-bold text-on-surface flex items-center gap-2">
                      <span className="material-symbols-outlined text-red-500 text-[18px]">location_on</span>
                      {typeof activeComplaint.location === "string" ? activeComplaint.location : (activeComplaint.location as any)?.address || activeComplaint.ward || "Registered Incident Location"}
                    </p>
                  </div>
                </div>

                {latestHistory && (
                  <div className="pt-2 border-t border-outline-variant/30">
                    <p className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider mb-1">
                      LATEST STATUS REMARKS
                    </p>
                    <p className="text-body-sm text-on-surface-variant leading-relaxed bg-surface-container-low dark:bg-slate-800/60 p-4 rounded-2xl border border-outline-variant/40 italic">
                      "{latestHistory.remarks || `Status transitioned to ${latestHistory.newStatus}`}"
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom 3 Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-surface dark:bg-slate-900/90 p-5 rounded-3xl border border-outline-variant/60 shadow-md flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/50">
                  <span className="material-symbols-outlined text-[22px]">event</span>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                    SUBMISSION DATE
                  </p>
                  <p className="text-body-md font-extrabold text-on-surface mt-0.5">
                    {formatDateTime(activeComplaint.submissionDate)}
                  </p>
                </div>
              </div>

              <div className="bg-surface dark:bg-slate-900/90 p-5 rounded-3xl border border-outline-variant/60 shadow-md flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-200/50">
                  <span className="material-symbols-outlined text-[22px]">update</span>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                    LAST DOCKET ACTIVITY
                  </p>
                  <p className="text-body-md font-extrabold text-on-surface mt-0.5">
                    {timeAgo(latestHistory?.updatedAt || activeComplaint.submissionDate)}
                  </p>
                </div>
              </div>

              <div className="bg-surface dark:bg-slate-900/90 p-5 rounded-3xl border border-outline-variant/60 shadow-md flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-200/50">
                  <span className="material-symbols-outlined text-[22px]">task_alt</span>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                    RESOLUTION STATUS
                  </p>
                  <p className="text-body-md font-extrabold text-on-surface mt-0.5">
                    {activeComplaint.resolutionDate
                      ? formatDate(activeComplaint.resolutionDate)
                      : activeComplaint.status === ComplaintStatus.RESOLVED || activeComplaint.status === ComplaintStatus.CLOSED
                      ? "Resolved"
                      : "Pending Resolution"}
                  </p>
                </div>
              </div>
            </div>

            {/* Session-Aware Action Banner — fully role-scoped */}
            <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-800 dark:from-slate-900 dark:via-blue-950 dark:to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6 border border-white/10">
              {isAuthenticated && user ? (
                <>
                  {/* ── Officer ──────────────────────────────────────────── */}
                  {user.role === UserRole.DEPARTMENT_OFFICER && (
                    <>
                      <div className="space-y-1 text-center sm:text-left">
                        <p className="text-[10px] font-extrabold text-blue-200 uppercase tracking-widest mb-1">Signed in as Department Officer</p>
                        <h4 className="text-title-lg font-black text-white">Welcome back, {user.fullName}</h4>
                        <p className="text-blue-100/90 text-xs sm:text-body-sm max-w-xl">
                          Return to your operations dashboard to action complaints, manage field teams, and update assignment queues.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Button type="button" variant="primary" size="md"
                          onClick={() => navigate(ROUTES.OFFICER_DASHBOARD)}
                          className="bg-white hover:bg-blue-50 text-blue-950 font-black px-6 rounded-xl shadow-lg transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">dashboard</span>
                          Officer Dashboard
                        </Button>
                        <Button type="button" variant="outline" size="md"
                          onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
                          className="border-white/40 text-white hover:bg-white/10 font-bold px-6 rounded-xl transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">assignment</span>
                          Open Work Queue
                        </Button>
                      </div>
                    </>
                  )}

                  {/* ── Execution Provider ───────────────────────────────── */}
                  {user.role === UserRole.EXECUTION_PROVIDER && (
                    <>
                      <div className="space-y-1 text-center sm:text-left">
                        <p className="text-[10px] font-extrabold text-blue-200 uppercase tracking-widest mb-1">Signed in as Execution Provider</p>
                        <h4 className="text-title-lg font-black text-white">Welcome back, {user.fullName}</h4>
                        <p className="text-blue-100/90 text-xs sm:text-body-sm max-w-xl">
                          Head to your execution dashboard to view assigned work orders, upload completion proof, and report field progress.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Button type="button" variant="primary" size="md"
                          onClick={() => navigate(ROUTES.EXEC_DASHBOARD)}
                          className="bg-white hover:bg-blue-50 text-blue-950 font-black px-6 rounded-xl shadow-lg transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">construction</span>
                          Execution Dashboard
                        </Button>
                        <Button type="button" variant="outline" size="md"
                          onClick={() => navigate(ROUTES.WORK_ORDER_LIST)}
                          className="border-white/40 text-white hover:bg-white/10 font-bold px-6 rounded-xl transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">list_alt</span>
                          View Assigned Tasks
                        </Button>
                      </div>
                    </>
                  )}

                  {/* ── Government Analyst ───────────────────────────────── */}
                  {user.role === UserRole.GOVERNMENT_ANALYST && (
                    <>
                      <div className="space-y-1 text-center sm:text-left">
                        <p className="text-[10px] font-extrabold text-blue-200 uppercase tracking-widest mb-1">Signed in as Government Analyst</p>
                        <h4 className="text-title-lg font-black text-white">Welcome back, {user.fullName}</h4>
                        <p className="text-blue-100/90 text-xs sm:text-body-sm max-w-xl">
                          Review city-wide performance metrics, SLA compliance, escalation trends, and generate governance reports.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Button type="button" variant="primary" size="md"
                          onClick={() => navigate(ROUTES.ANALYTICS)}
                          className="bg-white hover:bg-blue-50 text-blue-950 font-black px-6 rounded-xl shadow-lg transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">analytics</span>
                          Analytics Dashboard
                        </Button>
                        <Button type="button" variant="outline" size="md"
                          onClick={() => navigate(ROUTES.REPORTS)}
                          className="border-white/40 text-white hover:bg-white/10 font-bold px-6 rounded-xl transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">summarize</span>
                          View Reports
                        </Button>
                      </div>
                    </>
                  )}

                  {/* ── Citizen (default authenticated) ──────────────────── */}
                  {(user.role === UserRole.CITIZEN || !user.role || (
                    user.role !== UserRole.DEPARTMENT_OFFICER &&
                    user.role !== UserRole.EXECUTION_PROVIDER &&
                    user.role !== UserRole.GOVERNMENT_ANALYST
                  )) && (
                    <>
                      <div className="space-y-1 text-center sm:text-left">
                        <p className="text-[10px] font-extrabold text-blue-200 uppercase tracking-widest mb-1">Signed in as Citizen</p>
                        <h4 className="text-title-lg font-black text-white">Welcome back, {user.fullName}</h4>
                        <p className="text-blue-100/90 text-xs sm:text-body-sm max-w-xl">
                          Track your complaints in real time, receive SMS &amp; email alerts, and submit new civic grievances directly from your dashboard.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Button type="button" variant="primary" size="md"
                          onClick={() => navigate(ROUTES.CITIZEN_DASHBOARD)}
                          className="bg-white hover:bg-blue-50 text-blue-950 font-black px-6 rounded-xl shadow-lg transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">home</span>
                          Go to Dashboard
                        </Button>
                        <Button type="button" variant="outline" size="md"
                          onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}
                          className="border-white/40 text-white hover:bg-white/10 font-bold px-6 rounded-xl transition-all">
                          <span className="material-symbols-outlined text-[18px] mr-1.5">add_circle</span>
                          Submit New Complaint
                        </Button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                /* ── Not Logged In ─────────────────────────────────────── */
                <>
                  <div className="space-y-1 text-center sm:text-left">
                    <h4 className="text-title-lg font-black text-white">Want real-time SMS &amp; Email updates on your grievances?</h4>
                    <p className="text-blue-100/90 text-xs sm:text-body-sm max-w-xl">
                      Sign in or create a free CivicSaathi Citizen Account to receive progress alerts, chat with officers, and upload resolution feedback.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Button type="button" variant="primary" size="md"
                      onClick={() => navigate(ROUTES.LOGIN)}
                      className="bg-white hover:bg-blue-50 text-blue-950 font-black px-6 rounded-xl shadow-lg transition-all">
                      <span className="material-symbols-outlined text-[18px] mr-1.5">login</span>
                      Log In
                    </Button>
                    <Button type="button" variant="outline" size="md"
                      onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}
                      className="border-white/40 text-white hover:bg-white/10 font-bold px-6 rounded-xl transition-all">
                      <span className="material-symbols-outlined text-[18px] mr-1.5">add_circle</span>
                      File a Grievance
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="bg-surface dark:bg-slate-900/90 border-t border-outline-variant/40 px-6 py-6 text-center text-xs text-on-surface-variant space-y-2">
        <p className="font-extrabold tracking-wider uppercase text-[10px] text-on-surface-variant/80">
          CIVICSAATHI | MUNICIPAL GRIEVANCE REDRESSAL PLATFORM | &copy; 2026
        </p>
        <div className="flex items-center justify-center gap-4 text-on-surface-variant/70 font-semibold">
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
