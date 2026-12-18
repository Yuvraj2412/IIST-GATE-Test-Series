"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";

const STORAGE_KEY = "igts-theme";
const VALID_THEMES = ["light", "dark", "system"];

const ThemeContext = createContext({
  theme: "system",
  resolvedTheme: "light",
  setTheme: () => {},
});

function getSystemTheme() {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyThemeToDOM(themePreference) {
  if (typeof document === "undefined") return "light";
  const resolved = themePreference === "system" ? getSystemTheme() : themePreference;
  const root = document.documentElement;
  if (resolved === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.style.colorScheme = resolved;
  return resolved;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("system");
  const [resolvedTheme, setResolvedTheme] = useState("light");

  useEffect(() => {
    let saved = "system";
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw && VALID_THEMES.includes(raw)) saved = raw;
    } catch {}

    setThemeState(saved);
    setResolvedTheme(applyThemeToDOM(saved));

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      try {
        const current = window.localStorage.getItem(STORAGE_KEY) || "system";
        if (current === "system") {
          setResolvedTheme(applyThemeToDOM("system"));
        }
      } catch {}
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleSystemChange);
      return () => mediaQuery.removeEventListener("change", handleSystemChange);
    }
    mediaQuery.addListener(handleSystemChange);
    return () => mediaQuery.removeListener(handleSystemChange);
  }, []);

  const setTheme = useCallback((nextTheme) => {
    const safeTheme = VALID_THEMES.includes(nextTheme) ? nextTheme : "system";
    setThemeState(safeTheme);
    try {
      window.localStorage.setItem(STORAGE_KEY, safeTheme);
    } catch {}
    setResolvedTheme(applyThemeToDOM(safeTheme));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
