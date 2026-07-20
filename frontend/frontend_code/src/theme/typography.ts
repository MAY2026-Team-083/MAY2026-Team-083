export const typography = {
  fontFamily: {
    sans:  ["Inter", "system-ui", "sans-serif"],
    mono:  ["JetBrains Mono", "monospace"],
  },
  fontSize: {
    display:     ["36px", { lineHeight: "44px", letterSpacing: "-0.02em", fontWeight: "700" }],
    "headline-lg": ["28px", { lineHeight: "36px", letterSpacing: "-0.01em", fontWeight: "600" }],
    "title-md":  ["18px", { lineHeight: "24px", fontWeight: "600" }],
    "body-md":   ["16px", { lineHeight: "24px", fontWeight: "400" }],
    "body-sm":   ["14px", { lineHeight: "20px", fontWeight: "400" }],
    "label-md":  ["12px", { lineHeight: "16px", letterSpacing: "0.05em", fontWeight: "600" }],
  },
} as const;
