import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { Lang, getTranslations, Translation } from "@/lib/i18n";

type Theme = "light" | "dark" | "pink";

interface PreferencesValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  t: Translation;
  dir: "rtl" | "ltr";
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

const LANG_KEY = "murshid:lang";
const THEME_KEY = "murshid:theme";

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === "undefined") return "ar";
    return (localStorage.getItem(LANG_KEY) as Lang) || "ar";
  });
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "dark";
    return (localStorage.getItem(THEME_KEY) as Theme) || "dark";
  });

  // Global RTL Enforcement
  const dir = "rtl";

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("dir", "rtl");
    root.setAttribute("lang", lang);
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    // Always keep 'dark' class for tailwind dark: variants if desired, 
    // but the actual colors come from [data-theme]
    if (theme === "light") {
      root.classList.remove("dark");
    } else {
      root.classList.add("dark");
    }
    root.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const value = useMemo<PreferencesValue>(() => ({
    lang,
    setLang: setLangState,
    theme,
    setTheme: setThemeState,
    toggleTheme: () => setThemeState(prev => {
      if (prev === "light") return "dark";
      if (prev === "dark") return "pink";
      return "light";
    }),
    t: getTranslations(lang),
    dir,
  }), [lang, theme, dir]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
}
