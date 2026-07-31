import { useTheme } from "@/context/ThemeContext";

export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();

  const cycleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("system");
    else setTheme("light");
  };

  const getIcon = () => {
    if (theme === "system") return "desktop_windows";
    return resolvedTheme === "dark" ? "dark_mode" : "light_mode";
  };

  const getTooltip = () => {
    if (theme === "system") return "Theme: System Preference";
    return theme === "dark" ? "Theme: Dark Mode" : "Theme: Light Mode";
  };

  return (
    <button
      onClick={cycleTheme}
      title={getTooltip()}
      aria-label={getTooltip()}
      className="p-2 rounded-full hover:bg-surface-container-high dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-primary text-on-surface-variant dark:text-slate-300"
    >
      <span className="material-symbols-outlined text-[22px] block">
        {getIcon()}
      </span>
    </button>
  );
}
