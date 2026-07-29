/**
 * Public Landing Page — CivicSaathi
 * Matches the supplied reference design.
 * No backend APIs used directly; all stats are display-only with TODO markers.
 */

import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";

// ── Helpers ───────────────────────────────────────────────────────────────────

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="text-sm font-semibold text-gray-700 hover:text-blue-600 transition-colors"
    >
      {children}
    </a>
  );
}

// ── Sections data ─────────────────────────────────────────────────────────────

// TODO: Connect live statistics API
const STATS = [
  { value: "8",    label: "ISSUES RESOLVED" },
  { value: "78.1h", label: "AVG. RESPONSE TIME" },
  { value: "61k+",  label: "ACTIVE CITIZENS" },
  { value: "98%",   label: "SATISFACTION RATE" },
];

const HOW_IT_WORKS = [
  {
    step: 1,
    title: "Capture & Tag",
    desc: "Snap a photo of the issue. Our AI automatically tags the category and logs the exact GPS location.",
    icon: "photo_camera",
    color: "bg-blue-600",
  },
  {
    step: 2,
    title: "Smart Routing",
    desc: "The complaint is instantly routed to the nearest available municipal officer or field team.",
    icon: "task_alt",
    color: "bg-blue-600",
  },
  {
    step: 3,
    title: "Verified Resolution",
    desc: "Once fixed, you receive a before & after photo confirmation. Transparency at every step.",
    icon: "verified",
    color: "bg-blue-600",
  },
];

const FEATURES = [
  {
    tag: "FOR CITIZENS",
    tagColor: "text-blue-600",
    title: "Empower Your Voice",
    desc: "Real-time status tracking, community voting on priority issues, and direct communication with ward representatives.",
    icon: "groups",
    gradient: "from-blue-50 to-indigo-50",
    decorColor: "bg-blue-200",
  },
  {
    tag: "FOR OFFICERS",
    tagColor: "text-orange-600",
    title: "Optimized Workflows",
    desc: "Mobile-first task management, automated dispatching, and digital evidence collection for faster resolution times.",
    icon: "assignment_ind",
    gradient: "from-orange-50 to-amber-50",
    decorColor: "bg-orange-200",
  },
  {
    tag: "FOR EXECUTION",
    tagColor: "text-red-600",
    title: "Operational Excellence",
    desc: "Seamless vendor management, asset health tracking, and SLA monitoring to ensure high-quality public service delivery.",
    icon: "construction",
    gradient: "from-red-50 to-rose-50",
    decorColor: "bg-red-200",
  },
  {
    tag: "FOR ANALYSTS",
    tagColor: "text-blue-700",
    title: "Data-Driven Insights",
    desc: "Heatmaps of recurring issues, trend analysis, and budget optimization tools for long-term urban planning.",
    icon: "bar_chart",
    gradient: "from-sky-50 to-blue-50",
    decorColor: "bg-sky-200",
  },
];

// ── Component ─────────────────────────────────────────────────────────────────

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-sans">

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ NAVBAR ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-sm border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-1">
              <span className="text-blue-600 font-black text-xl tracking-tight">CivicSaathi</span>
            </div>

            {/* Nav links */}
            <nav className="hidden md:flex items-center gap-6">
              <NavLink href="#hero">Home</NavLink>
              <NavLink href="#transparency">Transparency</NavLink>
              <NavLink href="#stats">Stats</NavLink>
            </nav>

            {/* CTA */}
            {/* TODO: Connect Launch App redirect */}
            <Link
              to={ROUTES.LOGIN}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-all shadow-sm"
            >
              Launch App
            </Link>
          </div>
        </div>
      </header>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ HERO ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section
        id="hero"
        className="relative overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-slate-600 text-white"
        style={{ minHeight: "420px" }}
      >
        {/* Background texture */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        {/* City skyline silhouette decoration */}
        <div className="absolute bottom-0 inset-x-0 h-32 opacity-10 pointer-events-none">
          <div className="flex items-end gap-1 h-full px-8">
            {[60,90,50,110,70,80,100,55,85,65,95,45,75].map((h, i) => (
              <div key={i} className="bg-white flex-1 rounded-t-sm" style={{ height: h }} />
            ))}
          </div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

            {/* Left content */}
            <div>
              {/* Big number */}
              <div className="text-6xl sm:text-7xl font-black text-white mb-4 tracking-tight leading-none">
                26,804
              </div>
              <p className="text-lg text-blue-200 font-medium mb-3 max-w-md">
                The bridge between citizens and city administration.
              </p>
              <p className="text-sm text-slate-300 mb-8 max-w-sm leading-relaxed">
                Report issues in seconds, track resolutions in real-time, and
                build a better neighbourhood together.
              </p>
              <div className="flex flex-wrap gap-3">
                {/* TODO: Connect Report a Problem CTA */}
                <Link
                  to={ROUTES.SUBMIT_COMPLAINT}
                  className="px-6 py-3 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-bold text-sm shadow-lg transition-all"
                >
                  Report a Problem
                </Link>
                {/* TODO: Connect Open Issues endpoint */}
                <Link
                  to={ROUTES.COMPLAINT_LIST}
                  className="px-6 py-3 rounded-xl border-2 border-white/40 hover:bg-white/10 text-white font-bold text-sm transition-all"
                >
                  Explore Open Issues
                </Link>
              </div>
            </div>

            {/* Right — dashboard preview card */}
            <div className="flex justify-center lg:justify-end">
              <div className="relative w-72 h-48 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 shadow-2xl overflow-hidden">
                {/* Mock dashboard top bar */}
                <div className="bg-white/15 px-4 py-2 flex items-center gap-2 border-b border-white/10">
                  <div className="w-2 h-2 rounded-full bg-red-400" />
                  <div className="w-2 h-2 rounded-full bg-yellow-400" />
                  <div className="w-2 h-2 rounded-full bg-green-400" />
                  <span className="text-[10px] text-white/70 ml-2 font-medium">Dashboard — Light Mode</span>
                </div>
                {/* Mock dashboard content */}
                <div className="p-3 grid grid-cols-2 gap-2">
                  {["1,284", "94%", "18.5h", "82"].map((v, i) => (
                    <div key={i} className="bg-white/15 rounded-lg p-2">
                      <p className="text-sm font-black text-white">{v}</p>
                      <p className="text-[9px] text-white/60 mt-0.5">
                        {["Complaints", "Resolution", "Avg MTTR", "Officers"][i]}
                      </p>
                    </div>
                  ))}
                </div>
                {/* Phone mockup overlay */}
                <div className="absolute -right-4 -bottom-2 w-24 h-36 bg-white/20 rounded-xl border border-white/30 shadow-xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-white/80 text-[40px]">smartphone</span>
                </div>
                {/* CivicSaathi text watermark */}
                <div className="absolute top-2 right-2 opacity-20">
                  <p className="text-white font-black text-xs">CivicSaathi</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━ STATS STRIP ━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="stats" className="bg-blue-600 text-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            {STATS.map((stat) => (
              <div key={stat.label} className="py-2">
                <p className="text-3xl font-black tracking-tight">{stat.value}</p>
                <p className="text-xs font-bold text-blue-200 mt-1 uppercase tracking-widest">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━ HOW IT WORKS ━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="transparency" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-black text-gray-900">3 Steps to a Better City</h2>
            <div className="mt-2 w-12 h-1 bg-blue-600 rounded-full mx-auto" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="text-center group">
                <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center mx-auto mb-4 shadow-lg group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-white text-[32px]">{item.icon}</span>
                </div>
                <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mb-1">
                  {item.step}. {item.title}
                </p>
                <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━ FEATURE GRID ━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {FEATURES.map((feat) => (
              <div
                key={feat.tag}
                className={`rounded-2xl overflow-hidden border border-gray-200 shadow-sm bg-gradient-to-br ${feat.gradient} group`}
              >
                <div className="p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-[18px] text-gray-600">{feat.icon}</span>
                    <span className={`text-[11px] font-extrabold uppercase tracking-widest ${feat.tagColor}`}>
                      {feat.tag}
                    </span>
                  </div>
                  <h3 className="text-xl font-extrabold text-gray-900 mb-2">{feat.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed mb-5">{feat.desc}</p>
                </div>
                {/* Feature image placeholder */}
                <div className="relative h-32 mx-6 mb-6 rounded-xl overflow-hidden bg-white/60 border border-white/80 shadow-inner flex items-center justify-center">
                  <div className={`absolute inset-0 ${feat.decorColor} opacity-20`} />
                  <span className="material-symbols-outlined text-[60px] text-gray-300">{feat.icon}</span>
                  {/* City scene dots */}
                  {[...Array(8)].map((_, i) => (
                    <div
                      key={i}
                      className={`absolute w-2 h-2 rounded-full ${feat.decorColor} opacity-60`}
                      style={{ top: `${15 + Math.sin(i) * 40}%`, left: `${10 + i * 11}%` }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ FOOTER ━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <footer className="bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-gray-700">

            {/* Company */}
            <div>
              <p className="text-lg font-black text-white mb-3">CivicSaathi</p>
              <p className="text-sm text-gray-400 leading-relaxed mb-4 max-w-xs">
                Transforming the relationship between citizens and local government through transparency, efficiency, and technology.
              </p>
              <div className="flex items-center gap-3">
                {["facebook", "instagram", "business_center"].map((icon) => (
                  <a
                    key={icon}
                    href="#"
                    className="w-8 h-8 rounded-full bg-gray-700 hover:bg-blue-600 flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">{icon}</span>
                  </a>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <p className="text-sm font-extrabold uppercase tracking-widest text-gray-400 mb-3">Quick Links</p>
              <ul className="space-y-2">
                {["About Us", "Public Dashboard", "Peer Data Portal", "Privacy Policy"].map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <p className="text-sm font-extrabold uppercase tracking-widest text-gray-400 mb-3">Contact</p>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>Support: help@civicsaathi.gov</li>
                <li>Media: press@civicsaathi.gov</li>
                <li>Phone: 1800-CITY-HELP</li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-gray-500">© 2024 CivicSaathi. All rights reserved.</p>
            <p className="text-xs text-gray-500 flex items-center gap-1">
              Powered by
              <span className="text-blue-400 font-bold ml-1">Municipal Corporation of Excellence</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
