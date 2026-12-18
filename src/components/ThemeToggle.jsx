"use client";
import { useTheme } from "./ThemeProvider";

const CYCLE_ORDER = ["light", "dark", "system"];

const THEME_META = {
  light: {
    label: "Light",
    next: "Dark",
    icon: (
      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="4" />
        <path
          strokeLinecap="round"
          d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
        />
      </svg>
    ),
  },
  dark: {
    label: "Dark",
    next: "System",
    icon: (
      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
        />
      </svg>
    ),
  },
  system: {
    label: "System",
    next: "Light",
    icon: (
      <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path strokeLinecap="round" d="M8 20h8M12 16v4" />
      </svg>
    ),
  },
};

export default function ThemeToggle({ showLabel = false }) {
  const { theme, setTheme } = useTheme();
  const current = THEME_META[theme] || THEME_META.system;

  const handleCycle = () => {
    const idx = CYCLE_ORDER.indexOf(theme);
    const nextTheme = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
    setTheme(nextTheme);
  };

  return (
    <button
      type="button"
      onClick={handleCycle}
      title={`Theme: ${current.label} (click for ${current.next})`}
      aria-label={`Theme: ${current.label}. Click to switch to ${current.next}`}
      className={`group inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 dark:border-neutral-800 bg-slate-100/90 dark:bg-neutral-900 hover:bg-slate-200/80 dark:hover:bg-neutral-800 text-slate-700 dark:text-neutral-200 transition-all duration-200 active:scale-95 ${
        showLabel ? "px-3.5 py-2 text-xs font-semibold" : "w-10 h-10"
      }`}
    >
      <span
        key={theme}
        className="inline-flex items-center justify-center transition-transform duration-300 group-hover:rotate-12"
      >
        {current.icon}
      </span>
      {showLabel && <span>{current.label}</span>}
    </button>
  );
}
