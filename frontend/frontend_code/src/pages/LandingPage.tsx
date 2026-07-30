/**
 * Public Landing Page — CivicSaathi
 * Production-ready, fully responsive, interactive, and connected to all application routes.
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ROUTES } from "@/config/routes";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

// ── Types & Interfaces ────────────────────────────────────────────────────────

interface StatItem {
  value: string;
  label: string;
  sub: string;
  icon: string;
}

interface StepItem {
  step: number;
  title: string;
  desc: string;
  icon: string;
  badge: string;
}

interface RoleBenefit {
  id: "citizen" | "officer" | "provider" | "analyst";
  roleTitle: string;
  roleBadge: string;
  badgeBg: string;
  headline: string;
  description: string;
  icon: string;
  ctaText: string;
  ctaRoute: string;
  features: string[];
  metrics: { label: string; value: string }[];
}

// ── Data Constants ────────────────────────────────────────────────────────────

const STATS: StatItem[] = [
  { value: "26,804+", label: "ISSUES RESOLVED", sub: "+14% this month", icon: "check_circle" },
  { value: "3.2 Days", label: "AVG. RESOLUTION TIME", sub: "-40% SLA improvement", icon: "schedule" },
  { value: "198 Wards", label: "MUNICIPAL COVERAGE", sub: "Fully digitized", icon: "map" },
  { value: "98.4%", label: "CITIZEN SATISFACTION", sub: "Based on 45k ratings", icon: "sentiment_very_satisfied" },
];

const HOW_IT_WORKS: StepItem[] = [
  {
    step: 1,
    title: "Capture & Geo-Tag",
    desc: "Snap a photo of the civic issue. Automatic GPS tagging pins exact coordinates and categorizes the complaint instantly.",
    icon: "photo_camera",
    badge: "CITIZEN ACTION",
  },
  {
    step: 2,
    title: "Smart Routing & Dispatch",
    desc: "CivicSaathi automatically routes complaints to the responsible municipal department and assigns an active field crew.",
    icon: "alt_route",
    badge: "AUTOMATED TRIAGE",
  },
  {
    step: 3,
    title: "Verified Proof & Closure",
    desc: "Field teams upload photographic evidence of completion. Citizens receive before & after proof for full transparency.",
    icon: "verified",
    badge: "PROOFS OF WORK",
  },
];

const ROLE_BENEFITS: RoleBenefit[] = [
  {
    id: "citizen",
    roleTitle: "Citizens & Residents",
    roleBadge: "Empowered Community",
    badgeBg: "bg-blue-100 text-blue-800 border-blue-200",
    headline: "Report problems in seconds. Track resolution in real time.",
    description: "No more long queues or unanswered helpline calls. CivicSaathi gives you direct visibility into municipal action with automated SMS and app updates.",
    icon: "groups",
    ctaText: "Report a Complaint",
    ctaRoute: ROUTES.SUBMIT_COMPLAINT,
    features: [
      "Instant GPS location auto-detection",
      "Real-time SLA status progress bar",
      "Upvote & support community issues",
      "Before & after photo verification",
    ],
    metrics: [
      { label: "Active Users", value: "61,000+" },
      { label: "Avg Report Time", value: "< 45 Seconds" },
    ],
  },
  {
    id: "officer",
    roleTitle: "Municipal Officers",
    roleBadge: "Administrative Control",
    badgeBg: "bg-amber-100 text-amber-800 border-amber-200",
    headline: "Triage workloads efficiently with GIS intelligence & automated SLA tracking.",
    description: "Give department heads and ward engineers complete command over incoming complaints, team workload distribution, and escalation timeouts.",
    icon: "assignment_ind",
    ctaText: "Go to Officer Portal",
    ctaRoute: `${ROUTES.LOGIN}?role=DEPARTMENT_OFFICER`,
    features: [
      "Automated department complaint routing",
      "SLA breach warnings & escalations",
      "Work order batch optimization",
      "Contractor performance metrics",
    ],
    metrics: [
      { label: "Departments", value: "14 Active" },
      { label: "SLA Adherence", value: "96.2%" },
    ],
  },
  {
    id: "provider",
    roleTitle: "Execution Providers",
    roleBadge: "Field & Contractors",
    badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-200",
    headline: "Streamlined work orders, digital proof uploads, & transparent payouts.",
    description: "Empower ground crews with mobile-optimized job dispatches, digital checklist sign-offs, and instant completion verification for municipal approval.",
    icon: "engineering",
    ctaText: "Execution Portal",
    ctaRoute: `${ROUTES.LOGIN}?role=EXECUTION_PROVIDER`,
    features: [
      "Mobile field work order dispatch",
      "Geotagged photographic proof upload",
      "Crew assignment & inventory tracking",
      "Fast-track job sign-off",
    ],
    metrics: [
      { label: "Work Orders", value: "12,450+" },
      { label: "Avg Job Time", value: "4.8 Hours" },
    ],
  },
  {
    id: "analyst",
    roleTitle: "Government Analysts",
    roleBadge: "Data & Strategy",
    badgeBg: "bg-purple-100 text-purple-800 border-purple-200",
    headline: "City-wide analytics, issue heatmaps, & predictive budget planning.",
    description: "Equip city leaders with data-driven insights into recurring infrastructure bottlenecks, MTTR trends, and ward performance benchmarks.",
    icon: "analytics",
    ctaText: "Explore Analytics",
    ctaRoute: `${ROUTES.LOGIN}?role=GOVERNMENT_ANALYST`,
    features: [
      "Interactive GIS complaint heatmaps",
      "Departmental MTTR trend analysis",
      "Budget allocation efficiency reports",
      "Customizable scheduled PDF reports",
    ],
    metrics: [
      { label: "Data Accuracy", value: "99.9%" },
      { label: "Wards Monitored", value: "198 Wards" },
    ],
  },
];

// ── Main Component ────────────────────────────────────────────────────────────

export function LandingPage() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"citizen" | "officer" | "provider" | "analyst">("citizen");
  const [modalType, setModalType] = useState<"privacy" | "terms" | "help" | null>(null);

  const activeRoleData = ROLE_BENEFITS.find((r) => r.id === activeTab) ?? ROLE_BENEFITS[0];

  const handleLaunchApp = () => {
    if (!user) {
      navigate(ROUTES.LOGIN);
      return;
    }
    // Using a simple logic check since we don't have access to UserRole enum here
    if (user.role === 'GOVERNMENT_ANALYST') {
      navigate(ROUTES.ANALYTICS);
    } else {
      navigate("/dashboard");
    }
  };

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen bg-surface font-sans text-on-surface antialiased overflow-x-hidden selection:bg-primary/20 selection:text-primary">

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ NAVBAR ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-outline-variant/40 shadow-xs transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">

            {/* Brand Logo */}
            <Link to={ROUTES.LANDING} className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[22px]">account_balance</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black text-on-surface tracking-tight group-hover:text-primary transition-colors">
                  CivicSaathi
                </span>
                <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest -mt-1">
                  City Governance Platform
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-8 text-body-sm font-bold text-on-surface-variant">
              <button type="button" onClick={() => scrollToSection("hero")} className="hover:text-primary transition-colors">
                Overview
              </button>
              <button type="button" onClick={() => scrollToSection("how-it-works")} className="hover:text-primary transition-colors">
                How It Works
              </button>
              <button type="button" onClick={() => scrollToSection("role-benefits")} className="hover:text-primary transition-colors">
                Role Portals
              </button>
              <button type="button" onClick={() => scrollToSection("analytics-preview")} className="hover:text-primary transition-colors">
                Analytics
              </button>
              <Link to={ROUTES.TRACK_COMPLAINT} className="hover:text-primary transition-colors flex items-center gap-1 text-primary">
                <span className="material-symbols-outlined text-[18px]">search</span>
                Track Issue
              </Link>
            </nav>

            {/* Desktop Actions */}
            <div className="hidden sm:flex items-center gap-3">
              <ThemeToggle />
              {isAuthenticated ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLaunchApp}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-body-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">space_dashboard</span>
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      toast.info("Logged out successfully");
                    }}
                    className="px-3.5 py-2 rounded-xl text-body-sm font-bold text-on-surface-variant hover:text-error hover:bg-error-container/20 transition-all flex items-center gap-1.5"
                    title="Log Out"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    Logout
                  </button>
                </div>
              ) : (
                <>
                  <Link
                    to={ROUTES.LOGIN}
                    className="px-4 py-2 rounded-xl text-body-sm font-bold text-on-surface hover:text-primary hover:bg-surface-container-low transition-all"
                  >
                    Log In
                  </Link>
                  <Link
                    to={ROUTES.REGISTER}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-body-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">person_add</span>
                    Register
                  </Link>
                </>
              )}
            </div>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
              aria-label="Toggle Navigation Menu"
              aria-expanded={mobileMenuOpen}
            >
              <span className="material-symbols-outlined text-[26px]">
                {mobileMenuOpen ? "close" : "menu"}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-surface border-b border-outline-variant/40 px-4 pt-3 pb-6 space-y-3 shadow-xl animate-in slide-in-from-top duration-200">
            <button
              type="button"
              onClick={() => scrollToSection("hero")}
              className="w-full text-left py-2 px-3 rounded-lg text-body-md font-bold text-on-surface hover:bg-surface-container-low"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("how-it-works")}
              className="w-full text-left py-2 px-3 rounded-lg text-body-md font-bold text-on-surface hover:bg-surface-container-low"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("role-benefits")}
              className="w-full text-left py-2 px-3 rounded-lg text-body-md font-bold text-on-surface hover:bg-surface-container-low"
            >
              Role Portals
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("analytics-preview")}
              className="w-full text-left py-2 px-3 rounded-lg text-body-md font-bold text-on-surface hover:bg-surface-container-low"
            >
              Analytics Overview
            </button>
            <Link
              to={ROUTES.TRACK_COMPLAINT}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-left py-2 px-3 rounded-lg text-body-md font-bold text-primary hover:bg-blue-50 flex items-center justify-between"
            >
              <span>Track Complaint</span>
              <span className="material-symbols-outlined text-[18px]">search</span>
            </Link>
            <Link
              to={ROUTES.DEPARTMENTS}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-left py-2 px-3 rounded-lg text-body-md font-bold text-on-surface hover:bg-surface-container-low flex items-center justify-between"
            >
              <span>Municipal Departments</span>
              <span className="material-symbols-outlined text-[18px]">corporate_fare</span>
            </Link>

            <div className="pt-3 border-t border-outline-variant/40 flex items-center justify-between px-3">
              <span className="text-body-sm font-bold text-on-surface-variant">Theme Preference</span>
              <ThemeToggle />
            </div>

            <div className="pt-3 border-t border-outline-variant/40 flex flex-col gap-2.5">
              {isAuthenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => { setMobileMenuOpen(false); handleLaunchApp(); }}
                    className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-center shadow"
                  >
                    Go to Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                      toast.info("Logged out successfully");
                    }}
                    className="w-full py-2.5 rounded-xl border border-outline-variant text-error font-bold text-center hover:bg-error-container/20"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to={ROUTES.LOGIN}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 rounded-xl border border-outline-variant text-on-surface font-bold text-center hover:bg-surface-container-low"
                  >
                    Log In
                  </Link>
                  <Link
                    to={ROUTES.REGISTER}
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-center shadow"
                  >
                    Create Free Account
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ HERO SECTION ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section
        id="hero"
        className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white py-16 sm:py-24 lg:py-28"
      >
        {/* Background Decorative Pattern */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(circle, #3b82f6 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">

            {/* Left Hero Content (7 Cols on desktop) */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              {/* Top Pill Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold shadow-inner">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Next-Gen Municipal Governance System</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.15] text-white">
                Empowering Cities.<br />
                <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-emerald-300 bg-clip-text text-transparent">
                  Unifying Administration &amp; Citizens.
                </span>
              </h1>

              {/* Subtitle */}
              <p className="text-body-md sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Report infrastructure issues in seconds, track field team progress with live SLA timers, and build responsive, transparent municipalities together.
              </p>

              {/* Primary Action CTA Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link
                  to={ROUTES.SUBMIT_COMPLAINT}
                  className="px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-body-md shadow-xl hover:shadow-blue-500/25 transition-all flex items-center gap-2 group"
                >
                  <span className="material-symbols-outlined text-[20px] group-hover:rotate-12 transition-transform">
                    report_problem
                  </span>
                  Report a Problem
                </Link>

                <Link
                  to={ROUTES.TRACK_COMPLAINT}
                  className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-bold text-body-md backdrop-blur-sm transition-all flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[20px]">search</span>
                  Track Existing Issue
                </Link>

                <Link
                  to={ROUTES.COMPLAINT_LIST}
                  className="px-5 py-3.5 rounded-xl text-slate-300 hover:text-white font-bold text-body-sm transition-colors flex items-center gap-1.5"
                >
                  <span>Explore Open Complaints</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-center lg:text-left">
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white">26.8k+</p>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Resolved Issues</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white">198</p>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Wards</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white">98.4%</p>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Satisfaction</p>
                </div>
              </div>
            </div>

            {/* Right Interactive Live App Showcase Preview (5 Cols) */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-md bg-slate-800/80 rounded-2xl border border-white/15 p-5 shadow-2xl backdrop-blur-md space-y-4 relative">
                {/* Mock Header */}
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500" />
                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                  </div>
                  <span className="text-xs font-bold text-blue-300 uppercase tracking-wider">
                    Live Portal Demo
                  </span>
                </div>

                {/* Complaint Card Mockup */}
                <div className="bg-slate-900/90 rounded-xl p-4 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-extrabold uppercase">
                      CRITICAL SLA &bull; 4h LEFT
                    </span>
                    <span className="text-xs font-mono text-slate-400">#CS-2026-000501</span>
                  </div>

                  <div>
                    <h4 className="text-body-md font-bold text-white leading-snug">
                      Major Water Main Leakage
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Sector 4, Koramangala &bull; BWSSB Dept.
                    </p>
                  </div>

                  {/* Progress bar mockup */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-bold text-slate-300">
                      <span>Status: In Progress</span>
                      <span className="text-emerald-400">80% Complete</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-700 overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full w-[80%]" />
                    </div>
                  </div>
                </div>

                {/* Quick App Shortcut Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to={ROUTES.SUBMIT_COMPLAINT}
                    className="p-3 rounded-xl bg-blue-600/30 border border-blue-500/40 hover:bg-blue-600/50 transition-all text-left group"
                  >
                    <span className="material-symbols-outlined text-blue-400 text-[20px] mb-1 group-hover:scale-110 transition-transform">
                      add_circle
                    </span>
                    <p className="text-xs font-bold text-white">File Complaint</p>
                    <p className="text-[10px] text-slate-400">Citizen Form &rsaquo;</p>
                  </Link>

                  <Link
                    to={ROUTES.WORK_ORDER_LIST}
                    className="p-3 rounded-xl bg-amber-500/20 border border-amber-500/30 hover:bg-amber-500/40 transition-all text-left group"
                  >
                    <span className="material-symbols-outlined text-amber-400 text-[20px] mb-1 group-hover:scale-110 transition-transform">
                      handyman
                    </span>
                    <p className="text-xs font-bold text-white">Work Orders</p>
                    <p className="text-[10px] text-slate-400">Officer Dashboard &rsaquo;</p>
                  </Link>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ STATS STRIP ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="bg-blue-600 text-white py-10 shadow-inner">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            {STATS.map((stat) => (
              <div key={stat.label} className="p-3 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center mx-auto mb-2 text-white">
                  <span className="material-symbols-outlined text-[22px]">{stat.icon}</span>
                </div>
                <p className="text-2xl sm:text-3xl font-black tracking-tight">{stat.value}</p>
                <p className="text-[11px] font-extrabold text-blue-100 uppercase tracking-wider mt-1">{stat.label}</p>
                <p className="text-[10px] font-medium text-blue-200 mt-0.5">{stat.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ HOW IT WORKS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="how-it-works" className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
            <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-extrabold uppercase tracking-wider">
              STREAMLINED WORKFLOW
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              3 Steps to a Better Neighborhood
            </h2>
            <p className="text-body-md text-on-surface-variant">
              From report to resolution, CivicSaathi ensures full accountability and real-time status updates at every stage.
            </p>
          </div>

          {/* 3 Step Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {HOW_IT_WORKS.map((item, idx) => (
              <div
                key={item.step}
                className="bg-surface rounded-2xl border border-outline-variant/60 p-8 shadow-sm hover:shadow-md transition-all space-y-4 flex flex-col justify-between group relative"
              >
                <div>
                  {/* Step Header */}
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-sm">
                      <span className="material-symbols-outlined text-[28px]">{item.icon}</span>
                    </div>
                    <span className="text-4xl font-black text-outline-variant/50 group-hover:text-blue-200 transition-colors">
                      0{item.step}
                    </span>
                  </div>

                  <span className="text-[10px] font-extrabold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md tracking-wider uppercase">
                    {item.badge}
                  </span>

                  <h3 className="text-title-lg font-bold text-on-surface mt-3">
                    {item.title}
                  </h3>

                  <p className="text-body-sm text-on-surface-variant leading-relaxed mt-2">
                    {item.desc}
                  </p>
                </div>

                <div className="pt-4 border-t border-outline-variant/30 flex items-center gap-1.5 text-xs font-bold text-primary">
                  <span>Step {idx + 1} of 3</span>
                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                </div>
              </div>
            ))}
          </div>

          {/* Action Banner */}
          <div className="mt-12 text-center">
            <Link
              to={ROUTES.SUBMIT_COMPLAINT}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold shadow-md hover:shadow-lg transition-all"
            >
              <span>Submit Your First Complaint</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ROLE BENEFITS & PORTALS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="role-benefits" className="py-20 bg-surface-container-lowest border-y border-outline-variant/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold uppercase tracking-wider">
              TAILORED EXPERIENCE
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-on-surface tracking-tight">
              Designed for Every Stakeholder
            </h2>
            <p className="text-body-md text-on-surface-variant">
              Select your role to explore dedicated tools, workflows, and administrative features.
            </p>
          </div>

          {/* Role Selection Tabs */}
          <div className="flex flex-wrap justify-center gap-2 p-1.5 bg-surface-container-low dark:bg-slate-800/80 rounded-2xl border border-outline-variant/50 max-w-3xl mx-auto shadow-inner">
            {ROLE_BENEFITS.map((role) => {
              const isActive = activeTab === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setActiveTab(role.id);
                  }}
                  className={`flex-1 min-w-[140px] py-3 px-4 rounded-xl text-body-sm font-extrabold transition-all duration-300 flex items-center justify-center gap-2 select-none outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? "bg-surface dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-md border border-blue-500/30 ring-1 ring-blue-500/20 scale-[1.02]"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface/50"
                  }`}
                >
                  <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${isActive ? "scale-110 text-blue-600 dark:text-blue-400" : ""}`}>
                    {role.icon}
                  </span>
                  <span>{role.roleTitle}</span>
                </button>
              );
            })}
          </div>

          {/* Active Role Content Card */}
          <div
            key={activeTab}
            className="bg-surface dark:bg-slate-900/90 rounded-3xl border border-outline-variant/60 p-6 sm:p-10 shadow-lg grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-h-[420px] animate-in fade-in slide-in-from-bottom-2 duration-300"
          >
            {/* Left Role Description (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider border ${activeRoleData.badgeBg}`}>
                  {activeRoleData.roleBadge}
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold text-on-surface leading-snug">
                {activeRoleData.headline}
              </h3>

              <p className="text-body-md text-on-surface-variant leading-relaxed">
                {activeRoleData.description}
              </p>

              {/* Feature Checklist */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {activeRoleData.features.map((feat) => (
                  <div key={feat} className="flex items-center gap-2.5 text-body-sm font-semibold text-on-surface">
                    <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[14px]">check</span>
                    </span>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              {/* CTA Link */}
              <div className="pt-4">
                <Link
                  to={activeRoleData.ctaRoute}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-body-md shadow-md hover:shadow-lg transition-all group"
                >
                  <span>{activeRoleData.ctaText}</span>
                  <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Right Metric Callout Box (5 Cols) */}
            <div className="lg:col-span-5 bg-surface-container-low dark:bg-slate-800/80 rounded-2xl p-6 border border-outline-variant/40 space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-outline-variant/30">
                <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
                  <span className="material-symbols-outlined text-[24px]">{activeRoleData.icon}</span>
                </div>
                <div>
                  <h4 className="text-title-md font-bold text-on-surface">{activeRoleData.roleTitle}</h4>
                  <p className="text-xs text-on-surface-variant">Key Platform Performance</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {activeRoleData.metrics.map((m) => (
                  <div key={m.label} className="bg-surface dark:bg-slate-900 p-4 rounded-xl border border-outline-variant/30 shadow-2xs">
                    <p className="text-2xl font-black text-blue-700 dark:text-blue-400">{m.value}</p>
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider mt-1">{m.label}</p>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/50 text-blue-950 dark:text-blue-200 text-xs flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-blue-700 dark:text-blue-400 shrink-0 mt-0.5">verified_user</span>
                <p className="leading-snug font-medium">
                  Role permissions and access controls strictly follow city governance guidelines.
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ ANALYTICS OVERVIEW PREVIEW ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="analytics-preview" className="py-20 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 rounded-3xl p-8 sm:p-12 text-white shadow-2xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

            {/* Left Text */}
            <div className="lg:col-span-6 space-y-5">
              <span className="px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-extrabold uppercase tracking-wider">
                CITY ANALYTICS ENGINE
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Data-Driven Urban Infrastructure Insights
              </h2>
              <p className="text-body-md text-slate-300 leading-relaxed">
                Monitor issue frequency heatmaps, department SLA resolution speed, and budget allocations in real time across all 198 municipal wards.
              </p>

              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  to={ROUTES.ANALYTICS}
                  className="px-6 py-3.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-extrabold text-body-md shadow-lg transition-all flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[20px]">bar_chart</span>
                  Open Analytics Dashboard
                </Link>

                <Link
                  to={ROUTES.REPORTS}
                  className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-body-md transition-all flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[20px]">description</span>
                  View System Reports
                </Link>
              </div>
            </div>

            {/* Right Mock Graphic */}
            <div className="lg:col-span-6 bg-slate-950/70 p-6 rounded-2xl border border-white/10 shadow-inner space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <p className="text-xs font-bold text-slate-300">Resolution SLA Trends (Last 30 Days)</p>
                <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded">
                  +18.4% Efficiency
                </span>
              </div>

              {/* Bar Chart Mock */}
              <div className="h-36 flex items-end justify-between gap-3 pt-4 px-2">
                {[65, 80, 45, 90, 75, 88, 95].map((val, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                    <div
                      className="w-full bg-blue-500 group-hover:bg-emerald-400 rounded-t-md transition-all relative"
                      style={{ height: `${val}%` }}
                    />
                    <span className="text-[9px] font-mono text-slate-400">W{idx + 1}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-between text-xs text-slate-400 font-semibold">
                <span>Avg MTTR: 3.2 Days</span>
                <span className="text-blue-300">198 Wards Monitored</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ CALL TO ACTION ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-20 bg-blue-600 text-white text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Ready to Build a Smarter City?
          </h2>
          <p className="text-body-md sm:text-lg text-blue-100 max-w-2xl mx-auto leading-relaxed">
            Join thousands of active citizens, officers, and municipal contractors using CivicSaathi to transform local governance today.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              to={ROUTES.REGISTER}
              className="px-8 py-4 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-extrabold text-body-md shadow-xl hover:shadow-2xl transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[22px]">person_add</span>
              Get Started for Free
            </Link>

            <Link
              to={ROUTES.TRACK_COMPLAINT}
              className="px-8 py-4 rounded-xl bg-blue-700 hover:bg-blue-800 border border-blue-400/40 text-white font-extrabold text-body-md shadow-md transition-all flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[22px]">search</span>
              Track Existing Issue
            </Link>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ FOOTER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800">

            {/* Col 1 & 2: Branding */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow">
                  <span className="material-symbols-outlined text-[20px]">account_balance</span>
                </div>
                <span className="text-2xl font-black text-white tracking-tight">CivicSaathi</span>
              </div>
              <p className="text-body-sm text-slate-400 leading-relaxed max-w-sm">
                Empowering municipal corporations with digital complaint tracking, automated field work orders, GIS heatmaps, and full civic transparency.
              </p>
              <div className="flex items-center gap-3 pt-2">
                {[
                  { name: "Twitter", icon: "share" },
                  { name: "LinkedIn", icon: "work" },
                  { name: "GitHub", icon: "code" },
                ].map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => toast.info(`CivicSaathi ${s.name} official page.`)}
                    className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 hover:border-blue-500 hover:text-white flex items-center justify-center transition-colors text-slate-400"
                    aria-label={s.name}
                  >
                    <span className="material-symbols-outlined text-[18px]">{s.icon}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Col 3: Public Services */}
            <div className="space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-widest text-slate-200">Public Services</p>
              <ul className="space-y-2 text-body-sm text-slate-400 font-semibold">
                <li><Link to={ROUTES.SUBMIT_COMPLAINT} className="hover:text-white transition-colors">Report an Issue</Link></li>
                <li><Link to={ROUTES.TRACK_COMPLAINT} className="hover:text-white transition-colors">Track Complaint</Link></li>
                <li><Link to={ROUTES.COMPLAINT_LIST} className="hover:text-white transition-colors">Public Complaint Directory</Link></li>
                <li><Link to={ROUTES.DEPARTMENTS} className="hover:text-white transition-colors">Municipal Departments</Link></li>
              </ul>
            </div>

            {/* Col 4: Administrative Portals */}
            <div className="space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-widest text-slate-200">Portals &amp; Analytics</p>
              <ul className="space-y-2 text-body-sm text-slate-400 font-semibold">
                <li><Link to={ROUTES.LOGIN} className="hover:text-white transition-colors">Officer Portal</Link></li>
                <li><Link to={ROUTES.LOGIN} className="hover:text-white transition-colors">Execution Provider Portal</Link></li>
                <li><Link to={ROUTES.ANALYTICS} className="hover:text-white transition-colors">City Analytics</Link></li>
                <li><Link to={ROUTES.REPORTS} className="hover:text-white transition-colors">Governance Reports</Link></li>
                <li><Link to={ROUTES.SLA_POLICIES} className="hover:text-white transition-colors">SLA Standards</Link></li>
              </ul>
            </div>

            {/* Col 5: Help & System Info */}
            <div className="space-y-3">
              <p className="text-xs font-extrabold uppercase tracking-widest text-slate-200">System &amp; Help</p>
              <ul className="space-y-2 text-body-sm text-slate-400 font-semibold">
                <li>
                  <button type="button" onClick={() => setModalType("help")} className="hover:text-white transition-colors text-left">
                    Help &amp; FAQs
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setModalType("privacy")} className="hover:text-white transition-colors text-left">
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setModalType("terms")} className="hover:text-white transition-colors text-left">
                    Terms of Service
                  </button>
                </li>
                <li>
                  <a href="mailto:support@civicsaathi.gov" className="hover:text-white transition-colors">
                    support@civicsaathi.gov
                  </a>
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Copyright Strip */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium">
            <p>&copy; 2026 CivicSaathi. All Rights Reserved.</p>
            <p className="flex items-center gap-1.5">
              <span>National Municipal Technology Framework</span>
              <span>&bull;</span>
              <span className="text-blue-400 font-bold">Ver 2.4.0</span>
            </p>
          </div>
        </div>
      </footer>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ INFORMATIONAL MODALS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {modalType && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setModalType(null); }}
        >
          <div className="bg-surface rounded-3xl shadow-2xl p-6 sm:p-8 max-w-lg w-full space-y-5 border border-outline-variant/60 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30">
              <h3 id="modal-title" className="text-title-lg font-extrabold text-on-surface">
                {modalType === "privacy" && "Privacy Policy"}
                {modalType === "terms" && "Terms of Service"}
                {modalType === "help" && "Help & Support Center"}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="w-8 h-8 rounded-full bg-surface-container-low hover:bg-surface-container text-on-surface-variant flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="text-body-sm text-on-surface-variant leading-relaxed space-y-3">
              {modalType === "privacy" && (
                <>
                  <p>CivicSaathi is committed to protecting citizen privacy. Location data and photographic evidence are collected strictly for municipal complaint resolution and SLA tracking.</p>
                  <p>Personal contact details are protected using bank-grade encryption and never shared with third-party advertisers.</p>
                </>
              )}
              {modalType === "terms" && (
                <>
                  <p>By using CivicSaathi, citizens and municipal officers agree to submit accurate, truthful civic reports and respect public infrastructure guidelines.</p>
                  <p>Frivolous or spam complaints are flagged automatically by our audit system.</p>
                </>
              )}
              {modalType === "help" && (
                <>
                  <p>Need assistance with filing a complaint or accessing officer portals?</p>
                  <ul className="list-disc pl-5 space-y-1 font-semibold text-on-surface">
                    <li>Toll-Free Helpline: 1800-CITY-HELP (1800-248-9435)</li>
                    <li>Email Support: help@civicsaathi.gov</li>
                    <li>Operating Hours: Mon-Sat, 8:00 AM - 8:00 PM</li>
                  </ul>
                </>
              )}
            </div>

            <div className="pt-2 text-right">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

