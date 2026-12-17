import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Shell breakpoints. Desktop ≥1280 docks the AI panel; tablet uses a rail; mobile uses drawers. */
export function useBreakpoint() {
  const desktop = useMediaQuery("(min-width: 1280px)");
  const tablet = useMediaQuery("(min-width: 768px)");
  return { mode: desktop ? "desktop" : tablet ? "tablet" : "mobile" } as { mode: "desktop" | "tablet" | "mobile" };
}
