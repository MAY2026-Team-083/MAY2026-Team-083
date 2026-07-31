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

  surface:                    "rgb(var(--color-surface) / <alpha-value>)",
  "surface-dim":              "rgb(var(--color-surface-dim) / <alpha-value>)",
  "surface-bright":           "rgb(var(--color-surface-bright) / <alpha-value>)",
  "surface-container-lowest": "rgb(var(--color-surface-container-lowest) / <alpha-value>)",
  "surface-container-low":    "rgb(var(--color-surface-container-low) / <alpha-value>)",
  "surface-container":        "rgb(var(--color-surface-container) / <alpha-value>)",
  "surface-container-high":   "rgb(var(--color-surface-container-high) / <alpha-value>)",
  "surface-container-highest":"rgb(var(--color-surface-container-highest) / <alpha-value>)",
  "surface-variant":          "rgb(var(--color-surface-variant) / <alpha-value>)",
  "surface-tint":             "#0053db",

  "on-surface":               "rgb(var(--color-on-surface) / <alpha-value>)",
  "on-surface-variant":       "rgb(var(--color-on-surface-variant) / <alpha-value>)",
  "inverse-surface":          "rgb(var(--color-on-surface) / <alpha-value>)",
  "inverse-on-surface":       "rgb(var(--color-surface) / <alpha-value>)",

  outline:                    "rgb(var(--color-outline) / <alpha-value>)",
  "outline-variant":          "rgb(var(--color-outline-variant) / <alpha-value>)",

  error:                      "#ba1a1a",
  "error-container":          "#ffdad6",
  "on-error":                 "#ffffff",
  "on-error-container":       "#93000a",

  background:                 "rgb(var(--color-background) / <alpha-value>)",
  "on-background":            "rgb(var(--color-on-background) / <alpha-value>)",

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
