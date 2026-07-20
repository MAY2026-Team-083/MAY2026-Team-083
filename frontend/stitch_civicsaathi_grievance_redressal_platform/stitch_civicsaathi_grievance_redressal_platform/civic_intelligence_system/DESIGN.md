---
name: Civic Intelligence System
colors:
  surface: '#faf8ff'
  surface-dim: '#d9d9e5'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3fe'
  surface-container: '#ededf9'
  surface-container-high: '#e7e7f3'
  surface-container-highest: '#e1e2ed'
  on-surface: '#191b23'
  on-surface-variant: '#434655'
  inverse-surface: '#2e3039'
  inverse-on-surface: '#f0f0fb'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#505f76'
  on-secondary: '#ffffff'
  secondary-container: '#d0e1fb'
  on-secondary-container: '#54647a'
  tertiary: '#943700'
  on-tertiary: '#ffffff'
  tertiary-container: '#bc4800'
  on-tertiary-container: '#ffede6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#d3e4fe'
  secondary-fixed-dim: '#b7c8e1'
  on-secondary-fixed: '#0b1c30'
  on-secondary-fixed-variant: '#38485d'
  tertiary-fixed: '#ffdbcd'
  tertiary-fixed-dim: '#ffb596'
  on-tertiary-fixed: '#360f00'
  on-tertiary-fixed-variant: '#7d2d00'
  background: '#faf8ff'
  on-background: '#191b23'
  surface-variant: '#e1e2ed'
typography:
  display:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  title-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 48px
  max-width: 1280px
---

## Brand & Style
The design system is engineered for high-utility civic engagement, blending the structured reliability of government platforms with the fluid efficiency of modern enterprise SaaS. The aesthetic is a hybrid of **Minimalism** and **Corporate/Modern**, prioritizing information density, rapid scanning, and absolute clarity.

The target audience ranges from everyday citizens reporting local issues to government administrators managing high volumes of data. The UI must evoke a sense of **accountability, efficiency, and calm**. By utilizing a "Linear-inspired" execution—characterized by subtle borders, intentional whitespace, and a monochromatic foundation—the system transforms bureaucratic tasks into streamlined workflows.

## Colors
The color strategy employs a "Signal-First" approach. The interface remains largely neutral (White and Slate grays) to ensure that status indicators and action buttons command immediate attention.

- **Primary (Blue):** Used for primary actions, active states, and "In Progress" indicators.
- **Success (Green):** Reserved for "Resolved" states and positive confirmations.
- **Warning (Orange):** Highlights "Pending" items and medium-priority alerts.
- **Danger (Red):** Identifies "Rejected" grievances or "Critical" priority levels.
- **Neutral/Surface:** A tiered system of cool grays (`#F8FAFC`, `#F1F5F9`) is used to differentiate between the background and nested containers, mirroring the "Notion" style of subtle layering.

## Typography
Inter is the sole typeface for this design system to ensure maximum legibility and a systematic, utilitarian feel. 

- **Hierarchy:** Use tight letter spacing on larger headings to maintain a modern, "Linear" feel. 
- **Readability:** Body text uses a standard 16px base for accessibility. 
- **Metadata:** Use the `label-md` style for chips, table headers, and form labels to create a clear visual distinction from user-generated content.
- **Contrast:** Ensure all text-on-background combinations meet WCAG AA standards.

## Layout & Spacing
The layout follows a **Fixed-Fluid hybrid** model. On desktop, content is contained within a 1280px max-width, while smaller viewports utilize a fluid 12-column grid.

- **Rhythm:** An 8px linear scale governs all padding and margins. 
- **Grid:** Use a 16px gutter for standard card layouts. 
- **Density:** For administrative dashboards, reduce vertical padding to `sm (8px)` to increase information density. For citizen-facing reporting forms, increase padding to `lg (24px)` to improve focus and reduce cognitive load.

## Elevation & Depth
This design system avoids heavy shadows in favor of **Tonal Layers** and **Low-contrast outlines**. 

- **Level 0 (Background):** Pure white `#FFFFFF` or very light gray `#F8FAFC`.
- **Level 1 (Cards/Sidebar):** Surface color with a 1px solid border of `#E2E8F0`. 
- **Level 2 (Modals/Popovers):** Subtle ambient shadow (0px 4px 12px rgba(0,0,0,0.05)) to suggest interaction. 
- **Interaction:** Hover states should be indicated by a slight background tint change (e.g., White to `#F1F5F9`) rather than an increase in shadow depth.

## Shapes
The design system uses a **Rounded** language to soften the institutional nature of the platform.

- **Standard Elements:** Buttons, input fields, and small containers use an 8px (0.5rem) radius.
- **Large Containers:** Grievance cards and main content areas use a 12px radius to create a professional, "SaaS-like" containerized look.
- **Status Badges:** Use a fully rounded (pill) shape to differentiate status indicators from clickable buttons.

## Components
- **Buttons:** Primary buttons use a solid `#2563EB` fill with white text. Secondary buttons use a subtle gray border and slate text. High-contrast focus states are mandatory for accessibility.
- **Chips/Badges:**
    - *Pending:* Orange background (10% opacity) with Orange text.
    - *In Progress:* Blue background (10% opacity) with Blue text.
    - *Resolved:* Green background (10% opacity) with Green text.
    - *Rejected/Critical:* Red background (10% opacity) with Red text.
- **Inputs:** Minimalist style with a 1px border. On focus, the border color changes to Primary Blue with a subtle 2px blue outer glow (ring).
- **Cards:** White background, 12px corner radius, 1px `#E2E8F0` border. No shadow by default; 4px soft shadow on hover if the card is a link.
- **Priority Indicators:** Use a combination of text and a small colored dot (e.g., Red dot for 'Critical') to ensure the information is accessible to color-blind users.
- **Data Tables:** Clean rows with 1px bottom borders, no vertical borders. Use `label-md` for headers with a light gray background tint.