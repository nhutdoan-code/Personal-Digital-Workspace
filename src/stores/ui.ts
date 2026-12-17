import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemePreference = "dark" | "light" | "system";

interface UIState {
  theme: ThemePreference;
  sidebarCollapsed: boolean;
  aiOpen: boolean;
  /** Transient (not persisted): drawer states for small screens and overlays. */
  mobileNavOpen: boolean;
  paletteOpen: boolean;
  shortcutsOpen: boolean;
  setTheme: (t: ThemePreference) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  setAiOpen: (v: boolean) => void;
  toggleAi: () => void;
  setMobileNavOpen: (v: boolean) => void;
  setPaletteOpen: (v: boolean) => void;
  setShortcutsOpen: (v: boolean) => void;
}

const initialAiOpen = typeof window !== "undefined" ? window.innerWidth >= 1440 : true;

export const useUI = create<UIState>()(
  persist(
    (set) => ({
      theme: "dark",
      sidebarCollapsed: false,
      aiOpen: initialAiOpen,
      mobileNavOpen: false,
      paletteOpen: false,
      shortcutsOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setAiOpen: (aiOpen) => set({ aiOpen }),
      toggleAi: () => set((s) => ({ aiOpen: !s.aiOpen })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
      setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
    }),
    {
      name: "pdw.ui",
      version: 1,
      partialize: (s) => ({ theme: s.theme, sidebarCollapsed: s.sidebarCollapsed, aiOpen: s.aiOpen }),
    },
  ),
);
