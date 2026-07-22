import type { Config } from "tailwindcss";
import { civicSaathiPreset } from "./src/theme/tailwind-preset";

const config: Config = {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  presets: [{ theme: { extend: civicSaathiPreset } }],
};

export default config;
