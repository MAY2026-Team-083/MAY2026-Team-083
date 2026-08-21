import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useComplaintDashboardSummary, useRecentComplaints } from "@/modules/complaints/hooks/useComplaints";
import { ROUTES } from "@/config/routes";
import { timeAgo } from "@/lib/utils";
import { ComplaintStatus } from "@/types/enums";

import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ComplaintStatusBadge } from "@/modules/complaints/components/ComplaintStatusBadge";
import { LoadingSpinner } from "@/components/feedback/LoadingSpinner";
import { EmptyState } from "@/components/feedback/EmptyState";

import { ActiveComplaintCard } from "@/modules/dashboard/components/ActiveComplaintCard";
import { RecentUpdatesPanel } from "@/modules/dashboard/components/RecentUpdatesPanel";
import { WardInfoCard } from "@/modules/dashboard/components/WardInfoCard";
import { LocationMap } from "@/modules/complaints/components/LocationMap";

const CATEGORY_ICONS: Record<string, string> = {
  "Broken Streetlight":  "light_mode",
  "Water leakage":       "water_drop",
  "Garbage Pileup":      "delete",
  "Pot-hole repair":     "build",
  "Sewage Leak":         "water_damage",
  "Street Light Outage": "light_mode",
  "Illegal Dumping":     "delete",
};

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 22) return "Good Evening";
  return "Good Night";
}

export function CitizenDashboardPage() {
  const { user }   = useAuth();
  const navigate   = useNavigate();

  // Runtime GPS state for on-demand weather lookup (never persisted)
  const [runtimeCoords, setRuntimeCoords] = useState<{ latitude?: number; longitude?: number } | undefined>(undefined);
  const [isLocating, setIsLocating] = useState(false);

  const summary    = useComplaintDashboardSummary(runtimeCoords);
  const complaints = useRecentComplaints({ limit: 5 });

  const activeComplaint =
    complaints.data?.data.find(
      (c) =>
        c.status === ComplaintStatus.IN_PROGRESS ||
        c.status === ComplaintStatus.SUBMITTED ||
        c.status === ComplaintStatus.ASSIGNED
    ) ?? complaints.data?.data[0];

  const firstName = user?.fullName?.split(" ")[0] ?? "Citizen";
  const greeting  = getTimeGreeting();

  // Location display resolution (NO FAKE FALLBACKS):
  const city = summary.data?.location?.city || user?.city || null;
  const state = summary.data?.location?.state || user?.state || null;
  const ward = summary.data?.location?.ward || user?.ward || null;

  const locationText = city && state
    ? `${city} • ${state}`
    : city
    ? city
    : state
    ? state
    : "Location unavailable";

  const locationLabel = ward ? `${locationText} (${ward})` : locationText;

  // Active reports in city/area:
  const activeCount = summary.data?.activeInArea ?? summary.data?.inProgress ?? 0;
  const activeAreaText = city ? `in ${city}` : "in your city";

  // Weather display resolution:
  const weather = summary.data?.weather;

  const handleFetchRuntimeWeather = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setRuntimeCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setIsLocating(false);
        toast.success("Updated local weather using your current GPS location.");
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          toast.error("Location permission was denied.");
        } else if (err.code === err.TIMEOUT) {
          toast.error("Location request timed out.");
        } else {
          toast.error("Position unavailable.");
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* ── Rich Welcome Header ─────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-800 dark:from-slate-900 dark:via-blue-950 dark:to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-white/10">
        <div aria-hidden="true" className="absolute -top-24 -right-24 w-72 h-72 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div aria-hidden="true" className="absolute -bottom-24 -left-24 w-72 h-72 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-blue-100">
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center gap-1.5 shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {locationLabel}
              </span>

              {/* Dynamic Weather Pill with Runtime GPS Refresh */}
              <button
                type="button"
                onClick={handleFetchRuntimeWeather}
                disabled={isLocating}
                title="Click to refresh weather with current GPS position"
                className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isLocating ? (
                  <>
                    <span className="material-symbols-outlined text-[14px] animate-spin">sync</span>
                    <span>Locating…</span>
                  </>
                ) : weather ? (
                  <>
                    <span>{weather.icon}</span>
                    <span>{weather.temperature}{weather.unit} • {weather.condition}</span>
                    <span className="material-symbols-outlined text-[13px] opacity-70 ml-0.5">my_location</span>
                  </>
                ) : (
                  <>
                    <span>🌤️ Weather unavailable</span>
                    <span className="material-symbols-outlined text-[13px] opacity-70 ml-0.5">my_location</span>
                  </>
                )}
              </button>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight">
              {greeting}, {firstName} 👋
            </h1>

            <p className="text-blue-100/90 text-body-sm sm:text-body-md max-w-xl">
              {activeCount} active municipal report{activeCount === 1 ? "" : "s"} {activeAreaText}. Track real-time progress and resolution milestones.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              variant="primary"
              size="lg"
              onClick={() => navigate(ROUTES.SUBMIT_COMPLAINT)}
              className="bg-white hover:bg-blue-50 text-blue-900 font-extrabold shadow-lg hover:shadow-white/20 h-12 px-6 rounded-2xl flex items-center justify-center gap-2.5 transition-all active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-[22px] text-blue-600" aria-hidden="true">
                add_circle
              </span>
              Report a Complaint
            </Button>
          </div>
        </div>
      </div>

      {/* ── Quick Discoverability Guide ─────────────────────────────────── */}
      <div className="bg-blue-50/70 dark:bg-slate-800/60 rounded-2xl p-4 border border-blue-200/60 dark:border-blue-900/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-medium">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[18px]">lightbulb</span>
          </div>
          <div>
            <p className="font-bold text-on-surface">Quick Tip: How CivicSaathi Works</p>
            <p className="text-on-surface-variant text-[11px]">Submit grievances with photos/geotags, track live progress, and receive automated SMS/email alerts when officers update your ticket.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate(ROUTES.TRACK_COMPLAINT)}
          className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 font-bold border border-blue-200 dark:border-slate-600 hover:bg-blue-50 transition-colors shrink-0 text-xs shadow-2xs"
        >
          Track Existing Docket →
        </button>
      </div>

      {/* ── Statistics Cards Grid (Interactive KPI Shortcuts) ─────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Complaints */}
        <Card
          onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
          className="p-5 bg-surface dark:bg-slate-900/90 rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-blue-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/50 dark:border-blue-800/50 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                assignment
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <span>↑ +12%</span>
              <span className="font-medium text-emerald-600/80">vs last month</span>
            </span>
          </div>
          <div className="mt-5">
            <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest group-hover:text-primary transition-colors">
              TOTAL COMPLAINTS
            </p>
            <p className="text-3xl font-black text-on-surface mt-1">
              {summary.data?.total ?? 12}
            </p>
          </div>
        </Card>

        {/* Resolved */}
        <Card
          onClick={() => navigate(`${ROUTES.COMPLAINT_LIST}?status=RESOLVED`)}
          className="p-5 bg-surface dark:bg-slate-900/90 rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-emerald-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/50 dark:border-emerald-800/50 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                check_circle
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              <span>{summary.data?.resolutionRatePct ?? 80}%</span>
              <span className="font-medium text-emerald-600/80">SLA Success</span>
            </span>
          </div>
          <div className="mt-5">
            <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest group-hover:text-emerald-600 transition-colors">
              RESOLVED
            </p>
            <p className="text-3xl font-black text-on-surface mt-1">
              {String(summary.data?.resolved ?? 8).padStart(2, "0")}
            </p>
          </div>
        </Card>

        {/* In Progress */}
        <Card
          onClick={() => navigate(`${ROUTES.COMPLAINT_LIST}?status=IN_PROGRESS`)}
          className="p-5 bg-surface dark:bg-slate-900/90 rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-blue-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200/50 dark:border-blue-800/50 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                sync
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              Avg {summary.data?.avgResolutionDays ?? 3} Days
            </span>
          </div>
          <div className="mt-5">
            <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest group-hover:text-blue-600 transition-colors">
              IN PROGRESS
            </p>
            <p className="text-3xl font-black text-on-surface mt-1">
              {String(summary.data?.inProgress ?? 3).padStart(2, "0")}
            </p>
          </div>
        </Card>

        {/* Pending Action */}
        <Card
          onClick={() => navigate(`${ROUTES.COMPLAINT_LIST}?status=SUBMITTED`)}
          className="p-5 bg-surface dark:bg-slate-900/90 rounded-2xl border border-outline-variant/50 shadow-sm hover:shadow-lg hover:border-amber-500/50 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200/50 dark:border-amber-800/50 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                schedule
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-800">
              Action Required
            </span>
          </div>
          <div className="mt-5">
            <p className="text-[10px] font-extrabold text-on-surface-variant uppercase tracking-widest group-hover:text-amber-600 transition-colors">
              PENDING
            </p>
            <p className="text-3xl font-black text-on-surface mt-1">
              {String(summary.data?.pending ?? 1).padStart(2, "0")}
            </p>
          </div>
        </Card>
      </div>

      {/* ── Main Section: 70/30 Split Layout ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-10 gap-6 items-start">
        {/* ── Left Column (70% - 7 cols) ────────────────────────────────── */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active Complaint Status Card */}
          <ActiveComplaintCard
            complaintId={activeComplaint?.complaintId ?? 1}
            docketNumber={activeComplaint?.docketNumber}
            title={activeComplaint ? `${activeComplaint.category} on ${activeComplaint.location}` : undefined}
            location={activeComplaint?.location ? `Reported near ${activeComplaint.location}` : undefined}
            status={activeComplaint?.status}
          />

          {/* Recent Complaints Table */}
          <Card className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 shadow-md overflow-hidden">
            <div className="p-6 border-b border-outline-variant/40 flex items-center justify-between">
              <div>
                <h3 className="text-title-md font-black text-on-surface">Recent Complaints</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">Live status feed of your reported civic issues</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.COMPLAINT_LIST)}
                className="text-body-sm font-extrabold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 transition-colors"
              >
                <span>View All History</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>
            </div>

            {complaints.isLoading && (
              <div className="p-8 flex justify-center">
                <LoadingSpinner />
              </div>
            )}

            {complaints.data && complaints.data.data.length === 0 && (
              <EmptyState
                title="No complaints yet"
                description="Complaints you submit will show up here."
              />
            )}

            {complaints.data && complaints.data.data.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-container-low dark:bg-slate-800/60 border-b border-outline-variant/30">
                    <tr>
                      <th className="px-6 py-4 text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                        Type
                      </th>
                      <th className="px-6 py-4 text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-4 text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">
                        Last Update
                      </th>
                      <th className="px-4 py-4" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/30">
                    {complaints.data.data.slice(0, 5).map((c) => (
                      <tr
                        key={c.complaintId}
                        onClick={() => navigate(`/complaints/${c.complaintId}`)}
                        className="hover:bg-surface-container-low/80 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/40">
                              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                                {CATEGORY_ICONS[c.category ?? ""] ?? "assignment"}
                              </span>
                            </div>
                            <span className="text-body-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                              {c.category}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-body-sm text-on-surface-variant">
                          {typeof c.location === "string" ? c.location : (c.location as any)?.address}
                        </td>
                        <td className="px-6 py-4">
                          <ComplaintStatusBadge status={c.status} />
                        </td>
                        <td className="px-6 py-4 text-body-sm text-on-surface-variant/80 font-medium">
                          {timeAgo(c.updatedAt || c.submissionDate)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span
                            className="material-symbols-outlined text-[20px] text-on-surface-variant/40 group-hover:text-primary group-hover:translate-x-1 transition-all"
                            aria-hidden="true"
                          >
                            chevron_right
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* ── Right Column (30% - 3 cols) ───────────────────────────────── */}
        <div className="lg:col-span-3 space-y-6">
          {/* Location Map Card */}
          <LocationMap
            latitude={runtimeCoords?.latitude ?? summary.data?.location?.latitude ?? user?.latitude ?? null}
            longitude={runtimeCoords?.longitude ?? summary.data?.location?.longitude ?? user?.longitude ?? null}
            address={locationText !== "Location unavailable" ? locationText : user?.address || null}
            title="Geospatial Map"
            badgeText={runtimeCoords ? "Using your current location" : "Registered location"}
            heightClass="h-56"
          />

          {/* Recent Updates Panel */}
          <RecentUpdatesPanel />

          {/* Ward Information Card */}
          <WardInfoCard />
        </div>
      </div>
    </div>
  );
}
