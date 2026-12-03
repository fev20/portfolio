import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";

type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme?: () => void;
  switchable: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
  switchable?: boolean;
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
  switchable = true,
}: ThemeProviderProps) {
  function readTheme() {
    if (!switchable || typeof window === "undefined") return defaultTheme;
    try {
      const stored = window.localStorage.getItem("theme");
      if (stored === "light" || stored === "dark") return stored;
    } catch {
      /* Private browsing can disable storage. */
    }
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : defaultTheme;
  }
  const [theme, setTheme] = useState<Theme>(readTheme);
  useEffect(() => {
    if (!switchable) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setTheme(readTheme());
    window.addEventListener("storage", sync);
    media.addEventListener("change", sync);
    return () => {
      window.removeEventListener("storage", sync);
      media.removeEventListener("change", sync);
    };
  }, [switchable, defaultTheme]);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = switchable
    ? () => {
        const next = theme === "light" ? "dark" : "light";
        document.documentElement.classList.toggle("dark", next === "dark");
        setTheme(next);
        try {
          window.localStorage.setItem("theme", next);
        } catch {
          /* The change still applies to this tab. */
        }
      }
    : undefined;

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, switchable }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}
