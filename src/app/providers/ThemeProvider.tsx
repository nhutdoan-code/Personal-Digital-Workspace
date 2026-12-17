import { useEffect, type ReactNode } from "react";
import { useUI } from "@/stores/ui";
import { useMediaQuery } from "@/hooks/useMediaQuery";

/** Applies the theme preference to <html data-theme>. Dark is the default. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useUI((s) => s.theme);
  const prefersLight = useMediaQuery("(prefers-color-scheme: light)");
  useEffect(() => {
    const resolved = theme === "system" ? (prefersLight ? "light" : "dark") : theme;
    document.documentElement.dataset.theme = resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", resolved === "light" ? "#ECEEF1" : "#0C0E11");
  }, [theme, prefersLight]);
  return <>{children}</>;
}
