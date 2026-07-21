import { colors } from "./colors";
import { typography } from "./typography";
import { spacing } from "./spacing";
import { radius } from "./radius";
import { shadows } from "./shadows";

// Exported as tailwind theme.extend object — imported by tailwind.config.ts
// This is the ONLY place Tailwind gets its custom tokens from.
export const civicSaathiPreset = {
  colors: {
    // Spread all flat color tokens (excluding nested status/priority objects)
    primary:                    colors.primary,
    "primary-container":        colors["primary-container"],
    "on-primary":               colors["on-primary"],
    "on-primary-container":     colors["on-primary-container"],
    "primary-fixed":            colors["primary-fixed"],
    "primary-fixed-dim":        colors["primary-fixed-dim"],
    "inverse-primary":          colors["inverse-primary"],
    secondary:                  colors.secondary,
    "secondary-container":      colors["secondary-container"],
    "on-secondary":             colors["on-secondary"],
    "on-secondary-container":   colors["on-secondary-container"],
    tertiary:                   colors.tertiary,
    "tertiary-container":       colors["tertiary-container"],
    "on-tertiary":              colors["on-tertiary"],
    surface:                    colors.surface,
    "surface-dim":              colors["surface-dim"],
    "surface-bright":           colors["surface-bright"],
    "surface-container-lowest": colors["surface-container-lowest"],
    "surface-container-low":    colors["surface-container-low"],
    "surface-container":        colors["surface-container"],
    "surface-container-high":   colors["surface-container-high"],
    "surface-container-highest":colors["surface-container-highest"],
    "surface-variant":          colors["surface-variant"],
    "on-surface":               colors["on-surface"],
    "on-surface-variant":       colors["on-surface-variant"],
    "inverse-surface":          colors["inverse-surface"],
    "inverse-on-surface":       colors["inverse-on-surface"],
    outline:                    colors.outline,
    "outline-variant":          colors["outline-variant"],
    error:                      colors.error,
    "error-container":          colors["error-container"],
    "on-error":                 colors["on-error"],
    background:                 colors.background,
    "on-background":            colors["on-background"],
  },
  fontFamily: typography.fontFamily,
  fontSize:   typography.fontSize,
  spacing:    spacing,
  borderRadius: radius,
  boxShadow:  shadows,
};
