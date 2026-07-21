// Single source of truth for all color tokens.
// Tailwind reads from tailwind-preset.ts which imports from here.
// Components use Tailwind classes — NOT these values directly.

export const colors = {
  // Core palette (from DESIGN.md / civic_intelligence_system)
  primary:                    "#004ac6",
  "primary-container":        "#2563eb",
  "on-primary":               "#ffffff",
  "on-primary-container":     "#eeefff",
  "primary-fixed":            "#dbe1ff",
  "primary-fixed-dim":        "#b4c5ff",
  "inverse-primary":          "#b4c5ff",

  secondary:                  "#505f76",
  "secondary-container":      "#d0e1fb",
  "on-secondary":             "#ffffff",
  "on-secondary-container":   "#54647a",

  tertiary:                   "#943700",
  "tertiary-container":       "#bc4800",
  "on-tertiary":              "#ffffff",
  "on-tertiary-container":    "#ffede6",

  surface:                    "#faf8ff",
  "surface-dim":              "#d9d9e5",
  "surface-bright":           "#faf8ff",
  "surface-container-lowest": "#ffffff",
  "surface-container-low":    "#f3f3fe",
  "surface-container":        "#ededf9",
  "surface-container-high":   "#e7e7f3",
  "surface-container-highest":"#e1e2ed",
  "surface-variant":          "#e1e2ed",
  "surface-tint":             "#0053db",

  "on-surface":               "#191b23",
  "on-surface-variant":       "#434655",
  "inverse-surface":          "#2e3039",
  "inverse-on-surface":       "#f0f0fb",

  outline:                    "#737686",
  "outline-variant":          "#c3c6d7",

  error:                      "#ba1a1a",
  "error-container":          "#ffdad6",
  "on-error":                 "#ffffff",
  "on-error-container":       "#93000a",

  background:                 "#faf8ff",
  "on-background":            "#191b23",

  // Semantic status colors (bg + text pairs)
  // Used by ComplaintStatusBadge.tsx and PriorityIndicator.tsx
  status: {
    submitted:    { bg: "#fff7ed", text: "#c2410c", border: "#fed7aa" },
    acknowledged: { bg: "#fefce8", text: "#a16207", border: "#fde047" },
    confirmed:    { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" },
    assigned:     { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" },
    in_progress:  { bg: "#eff6ff", text: "#1d4ed8", border: "#bfdbfe" },
    resolved:     { bg: "#f0fdf4", text: "#15803d", border: "#bbf7d0" },
    verified:     { bg: "#f0fdf4", text: "#15803d", border: "#bbf7d0" },
    closed:       { bg: "#f9fafb", text: "#6b7280", border: "#e5e7eb" },
    rejected:     { bg: "#fef2f2", text: "#b91c1c", border: "#fecaca" },
    returned:     { bg: "#fef2f2", text: "#b91c1c", border: "#fecaca" },
    reopened:     { bg: "#fdf4ff", text: "#7e22ce", border: "#e9d5ff" },
  },

  priority: {
    LOW:      { dot: "#22c55e", text: "#15803d" },
    MEDIUM:   { dot: "#eab308", text: "#a16207" },
    HIGH:     { dot: "#f97316", text: "#c2410c" },
    CRITICAL: { dot: "#ef4444", text: "#b91c1c" },
  },
} as const;

export type StatusKey = keyof typeof colors.status;
export type PriorityKey = keyof typeof colors.priority;
