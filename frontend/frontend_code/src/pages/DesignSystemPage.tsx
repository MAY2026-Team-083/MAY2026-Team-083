/**
 * Design System Documentation Page
 * Internal reference page showcasing CivicSaathi design tokens and components.
 * Matches the supplied reference design.
 */

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";

// ── Section wrapper ───────────────────────────────────────────────────────────

function Section({ id, icon, title, children }: {
  id: string;
  icon: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="space-y-4">
      <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
        <span className="material-symbols-outlined text-blue-600 text-[20px]">{icon}</span>
        <h2 className="text-sm font-extrabold uppercase tracking-widest text-gray-700">{title}</h2>
      </div>
      {children}
    </section>
  );
}

// ── Color swatch ──────────────────────────────────────────────────────────────

function Swatch({ bg, label, hex }: { bg: string; label: string; hex: string }) {
  return (
    <div>
      <div className={`h-12 rounded-lg ${bg} mb-1.5`} />
      <p className="text-xs font-bold text-gray-700">{label}</p>
      <p className="text-[10px] text-gray-400 font-mono">{hex}</p>
    </div>
  );
}

// ── Typography row ─────────────────────────────────────────────────────────────

function TypoRow({ token, example, sizes }: { token: string; example: string; sizes: string }) {
  const sizeMap: Record<string, string> = {
    Display:  "text-4xl font-black",
    Heading:  "text-2xl font-extrabold",
    "Title md": "text-lg font-bold",
    "Body md": "text-base font-medium",
    Caption:  "text-xs font-medium text-gray-400",
    "Label sm": "text-[10px] font-extrabold uppercase tracking-widest",
  };
  return (
    <div className="grid grid-cols-3 items-center py-3 border-b border-gray-100 last:border-0 gap-4">
      <span className="text-xs text-gray-400 font-mono col-span-1">{token}</span>
      <span className={`col-span-1 ${sizeMap[token] ?? "text-base"}`}>{example}</span>
      <span className="text-[10px] text-gray-400 font-mono col-span-1">{sizes}</span>
    </div>
  );
}

// ── Priority indicator ─────────────────────────────────────────────────────────

function PriorityBadge({ label, color, dot }: { label: string; color: string; dot: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`w-2.5 h-2.5 rounded-full ${dot}`} />
      <span className={`text-xs font-bold ${color}`}>{label}</span>
    </div>
  );
}

// ── Sample table data ──────────────────────────────────────────────────────────

const SAMPLE_ROWS = [
  { id: "ARN-422", citizen: "Marcus Nigel", category: "Sanitation", priority: "Default", status: "Review" },
  { id: "ARN-401", citizen: "Anna Lee",     category: "Street Lights", priority: "High",    status: "Assigned" },
  { id: "Reports", citizen: "Cirrus nov",   category: "Water Supply",  priority: "Medium",  status: "Resolved" },
];

const STATUS_BADGE_MAP: Record<string, string> = {
  Review:   "bg-gray-100 text-gray-700",
  Assigned: "bg-blue-100 text-blue-700",
  Resolved: "bg-green-100 text-green-700",
};
const PRIORITY_BADGE_MAP: Record<string, string> = {
  Default: "bg-gray-100 text-gray-600",
  High:    "bg-red-100 text-red-700",
  Medium:  "bg-amber-100 text-amber-700",
};

// ── Component ─────────────────────────────────────────────────────────────────

export function DesignSystemPage() {
  const [switchState, setSwitchState] = useState(false);

  const NAV_ITEMS = [
    { label: "Design System", active: true },
    { label: "Components", active: false },
    { label: "Guidelines", active: false },
  ];

  return (
    <div className="min-h-screen bg-[#f6f8fb]">

      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex h-12 items-center justify-between gap-4">
          <span className="text-blue-600 font-black text-base tracking-tight">CivicSaathi</span>
          <nav className="hidden sm:flex items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.label}
                type="button"
                className={`text-sm font-semibold transition-colors ${
                  item.active ? "text-blue-600 border-b-2 border-blue-600 pb-px" : "text-gray-500 hover:text-gray-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-gray-400 text-[20px]">search</span>
            <span className="material-symbols-outlined text-gray-400 text-[20px]">settings</span>
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
              AA
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Page title */}
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-gray-900">Design System Core</h1>
          <p className="mt-1 text-sm text-gray-500">
            A unified reference system for the CivicSaathi design language. Built for administrators who care about quality.
          </p>
        </div>

        <div className="space-y-10">

          {/* ── 1. Color Palette ─────────────────────────────────────────────── */}
          <Section id="colors" icon="palette" title="Color Palette">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
              {/* Primary row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Swatch bg="bg-blue-600"    label="Primary"   hex="#2563EB" />
                <Swatch bg="bg-indigo-500"  label="Secondary" hex="#6366F1" />
                <Swatch bg="bg-amber-600"   label="Tertiary"  hex="#D97706" />
                <Swatch bg="bg-red-600"     label="Error"     hex="#DC2626" />
              </div>
              {/* Secondary row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Swatch bg="bg-gray-100"   label="Container"  hex="#F3F4F6" />
                <Swatch bg="bg-blue-100"   label="Primary/10" hex="#EFF6FF" />
                <Swatch bg="bg-red-100"    label="Error/10"   hex="#FEF2F2" />
                <Swatch bg="bg-gray-300"   label="Outline"    hex="#D1D5DB" />
              </div>
            </div>
          </Section>

          {/* ── 2. Typography Scale ──────────────────────────────────────────── */}
          <Section id="typography" icon="text_fields" title="Typography Scale">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="grid grid-cols-3 bg-gray-50 px-5 py-2 text-[10px] font-extrabold uppercase tracking-widest text-gray-400 border-b border-gray-200">
                <span>Token</span>
                <span>Example</span>
                <span>Metrics</span>
              </div>
              <div className="px-5">
                <TypoRow token="Display"  example="City Services Portal"   sizes="40px / 52px / Bold" />
                <TypoRow token="Heading"  example="Citizen Engagement"     sizes="32px / 40px / Semi" />
                <TypoRow token="Title md" example="Report an Issue"        sizes="16px / 24px / 500+Bold" />
                <TypoRow token="Body md"  example="CivicSaathi is a platform for urban governance and citizen management." sizes="14px / 20px / Regular" />
                <TypoRow token="Caption"  example="Supporting action and confirmation captions" sizes="12px / 16px / Medium" />
                <TypoRow token="Label sm" example="ACTIVE/OPEN" sizes="12px / 1.5px / Bold" />
              </div>
            </div>
          </Section>

          {/* ── 3. Status Badges ─────────────────────────────────────────────── */}
          <Section id="badges" icon="label" title="Status Badges (10 Variants)">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex flex-wrap gap-3">
                {[
                  { label: "New",        cls: "bg-blue-100 text-blue-700" },
                  { label: "In Progress",cls: "bg-violet-100 text-violet-700" },
                  { label: "Resolved",   cls: "bg-green-100 text-green-700" },
                  { label: "Critical",   cls: "bg-red-100 text-red-700" },
                  { label: "Pending",    cls: "bg-amber-100 text-amber-700" },
                  { label: "Archived",   cls: "bg-gray-100 text-gray-600" },
                  { label: "Escalated",  cls: "bg-red-200 text-red-800" },
                  { label: "Assigned",   cls: "bg-blue-600 text-white" },
                  { label: "Draft",      cls: "bg-gray-200 text-gray-700" },
                  { label: "Hold",       cls: "bg-orange-100 text-orange-700" },
                ].map(({ label, cls }) => (
                  <span
                    key={label}
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${cls}`}
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </Section>

          {/* ── 4. Priority Indicators ───────────────────────────────────────── */}
          <Section id="priority" icon="priority_high" title="Priority Indicators">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex flex-wrap gap-6">
                <PriorityBadge label="P0 — Critical" color="text-red-700"    dot="bg-red-600" />
                <PriorityBadge label="P1 — High"     color="text-orange-700" dot="bg-orange-500" />
                <PriorityBadge label="P2 — Medium"   color="text-amber-700"  dot="bg-amber-400" />
                <PriorityBadge label="P3 — Low"      color="text-blue-700"   dot="bg-blue-400" />
                <PriorityBadge label="P4 — Normal"   color="text-gray-600"   dot="bg-gray-400" />
              </div>
            </div>
          </Section>

          {/* ── 5. Button States ─────────────────────────────────────────────── */}
          <Section id="buttons" icon="smart_button" title="Button States">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-6">
              {/* Row labels */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-3">Primary</p>
                  <div className="space-y-2">
                    <button type="button" className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold">Default</button>
                    <button type="button" className="w-full py-2 px-4 rounded-lg bg-blue-700 text-white text-sm font-bold">Hover / Active</button>
                    <button type="button" disabled className="w-full py-2 px-4 rounded-lg bg-blue-300 text-white text-sm font-bold cursor-not-allowed opacity-50">Disabled</button>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-3">Secondary</p>
                  <div className="space-y-2">
                    <button type="button" className="w-full py-2 px-4 rounded-lg border border-gray-300 text-gray-700 text-sm font-bold hover:bg-gray-50">Default</button>
                    <button type="button" className="w-full py-2 px-4 rounded-lg border border-blue-500 text-blue-600 text-sm font-bold bg-blue-50">Active</button>
                    <button type="button" disabled className="w-full py-2 px-4 rounded-lg border border-gray-200 text-gray-400 text-sm font-bold cursor-not-allowed">Disabled</button>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-widest text-gray-400 mb-3">Icon Combined</p>
                  <div className="space-y-2">
                    <button type="button" className="w-full py-2 px-4 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold flex items-center justify-center gap-2">
                      <span className="material-symbols-outlined text-[16px]">add</span>
                      Create New
                    </button>
                    <div className="flex gap-2">
                      <button type="button" className="flex-1 py-2 px-3 rounded-lg border border-gray-300 text-gray-600 text-xs font-bold hover:bg-gray-50 flex items-center justify-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">edit</span>
                      </button>
                      <button type="button" className="flex-1 py-2 px-3 rounded-lg border border-red-200 text-red-500 text-xs font-bold hover:bg-red-50 flex items-center justify-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Section>

          {/* ── 6. Input States ──────────────────────────────────────────────── */}
          <Section id="inputs" icon="input" title="Input Field States">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {/* Default */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Email Address</label>
                  <input
                    type="email"
                    defaultValue="john.officer@email.com"
                    className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                  />
                  <p className="text-[10px] text-gray-400">Default state</p>
                </div>

                {/* Error */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-red-500">Email Address</label>
                  <input
                    type="email"
                    defaultValue="invalid_email_456"
                    className="w-full h-10 px-3 rounded-xl border-2 border-red-400 text-sm text-gray-700 bg-red-50 focus:outline-none"
                  />
                  <p className="text-[10px] text-red-500">Invalid format detected</p>
                </div>

                {/* Focused */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-blue-600">Company Name</label>
                  <input
                    type="text"
                    defaultValue="City Municipal Corp"
                    className="w-full h-10 px-3 rounded-xl border-2 border-blue-500 text-sm text-gray-700 bg-white ring-2 ring-blue-200 focus:outline-none"
                  />
                  <p className="text-[10px] text-blue-500">Focused state</p>
                </div>

                {/* Disabled */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-gray-300">Read-only Field</label>
                  <input
                    type="text"
                    defaultValue="SYS/T/CIV_NAME"
                    disabled
                    className="w-full h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-400 bg-gray-50 cursor-not-allowed"
                  />
                  <p className="text-[10px] text-gray-300">Disabled state</p>
                </div>
              </div>
            </div>
          </Section>

          {/* ── 7. Card Examples ─────────────────────────────────────────────── */}
          <Section id="cards" icon="dashboard" title="Card Examples">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* KPI card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-blue-600 text-[20px]">assignment</span>
                  </div>
                  <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">Live Feed</span>
                </div>
                <p className="text-xs text-gray-400 uppercase tracking-widest mb-1">Total Complaints</p>
                <p className="text-4xl font-black text-blue-600">1,284</p>
                <div className="flex items-center gap-1 mt-1.5">
                  <span className="material-symbols-outlined text-[12px] text-emerald-500">trending_up</span>
                  <span className="text-[10px] text-emerald-600 font-bold">+8 from yesterday</span>
                </div>
              </div>

              {/* Content card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="h-24 bg-gradient-to-br from-blue-400 to-indigo-500 relative flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-[40px]">location_city</span>
                  <span className="absolute top-2 right-2 text-[8px] font-bold bg-white/20 text-white px-1.5 py-0.5 rounded">Live Feed</span>
                </div>
                <div className="p-4">
                  <p className="text-sm font-extrabold text-gray-900 mb-1">Road Maintenance</p>
                  <p className="text-xs text-gray-400 mb-3 leading-relaxed">Acquire status and repair info for entire city road network</p>
                  <button type="button" className="text-xs font-bold text-blue-600 hover:underline">View Item</button>
                </div>
              </div>

              {/* User card */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center mb-3 shadow-md">
                  <span className="material-symbols-outlined text-white text-[28px]">person</span>
                </div>
                <p className="text-sm font-extrabold text-gray-900">Sarah Chen</p>
                <p className="text-xs text-gray-400 mb-3">Department Officer</p>
                <div className="flex gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">Active</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">HQ</span>
                </div>
              </div>
            </div>
          </Section>

          {/* ── 8. Sample Data Table ─────────────────────────────────────────── */}
          <Section id="table" icon="table_view" title="Sample Data Table">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="px-5 py-3 flex items-center justify-between border-b border-gray-100">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-widest font-bold">Recent Complaints</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-[14px]">search</span>
                    <input
                      type="text"
                      placeholder="Filter..."
                      className="pl-7 pr-3 h-7 rounded-lg border border-gray-200 text-xs text-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <button type="button" className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50">
                    <span className="material-symbols-outlined text-[14px] text-gray-500">more_vert</span>
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-[11px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                    <tr>
                      <th className="px-5 py-3">ID</th>
                      <th className="px-5 py-3">Assigned to</th>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3">Priority</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {SAMPLE_ROWS.map((row) => (
                      <tr key={row.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-3 font-mono text-xs text-blue-600 font-bold">{row.id}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                              <span className="material-symbols-outlined text-[12px] text-blue-500">person</span>
                            </div>
                            <span className="text-xs text-gray-700 font-medium">{row.citizen}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-xs text-gray-600">{row.category}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${PRIORITY_BADGE_MAP[row.priority] ?? "bg-gray-100 text-gray-600"}`}>
                            {row.priority}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_BADGE_MAP[row.status] ?? "bg-gray-100 text-gray-600"}`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button type="button" className="text-xs font-bold text-blue-600 hover:underline">Review</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Section>

          {/* ── 9. Spacing Scale ─────────────────────────────────────────────── */}
          <Section id="spacing" icon="space_bar" title="Spacing Scale">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="space-y-3">
                {[
                  { token: "space-1",  px: "4px",  desc: "2px — Inline units only",         tw: "p-1" },
                  { token: "space-2",  px: "8px",  desc: "8px — Base micro-spacing",         tw: "p-2" },
                  { token: "space-4",  px: "16px", desc: "16px — Default padding / gap",     tw: "p-4" },
                  { token: "space-6",  px: "24px", desc: "24px — Section inset / card gap",  tw: "p-6" },
                  { token: "space-8",  px: "32px", desc: "32px — Large section breakspace",  tw: "p-8" },
                ].map((item) => (
                  <div key={item.token} className="flex items-center gap-4">
                    <div className="w-20 flex-shrink-0">
                      <span className="text-xs font-mono text-blue-600 font-bold">{item.token}</span>
                    </div>
                    <div
                      className="bg-blue-200 rounded flex-shrink-0"
                      style={{ width: item.px, height: "16px" }}
                    />
                    <div className="flex-1">
                      <span className="text-xs text-gray-400 font-mono">{item.px} — {item.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Section>

        </div>

        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
          <span>© 2024 CivicSaathi Systems — Version 2.1.0 — Internal</span>
          <div className="flex gap-4">
            <a href="#" className="hover:text-blue-600 transition-colors">Documentation</a>
            <a href="#" className="hover:text-blue-600 transition-colors">GitHub</a>
            <a href="#" className="hover:text-blue-600 transition-colors">Support</a>
          </div>
        </div>
      </div>
    </div>
  );
}
