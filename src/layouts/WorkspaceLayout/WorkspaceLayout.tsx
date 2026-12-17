import { useCallback, useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "@/components/navigation/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { AiPanel } from "@/features/ai/AiPanel";
import { CommandPalette } from "@/features/command-palette/CommandPalette";
import { ShortcutsDialog } from "@/features/command-palette/ShortcutsDialog";
import { Toaster } from "@/components/ui";
import { useUI } from "@/stores/ui";
import { useBreakpoint } from "@/hooks/useMediaQuery";
import { useHotkey } from "@/hooks/useHotkey";

/**
 * Three spatial layers: navigation · workspace · contextual assistant.
 *  desktop ≥1280  sidebar docked (expanded or 64px rail), assistant docked and reclaimable
 *  tablet 768–1279 sidebar rail (expands as overlay), assistant as right drawer
 *  mobile <768     sidebar drawer, assistant full-screen
 */
export function WorkspaceLayout() {
  const { mode } = useBreakpoint();
  const { sidebarCollapsed, toggleSidebar, aiOpen, setAiOpen, toggleAi, mobileNavOpen, setMobileNavOpen, setPaletteOpen, setShortcutsOpen } = useUI();
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  // Reset scroll and close overlays on navigation
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    setMobileNavOpen(false);
    if (mode === "mobile") setAiOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useHotkey("mod+k", useCallback(() => setPaletteOpen(!useUI.getState().paletteOpen), [setPaletteOpen]), { allowInInput: true });
  useHotkey("mod+i", useCallback(() => toggleAi(), [toggleAi]), { allowInInput: true });
  useHotkey(
    "mod+b",
    useCallback(() => (mode === "desktop" ? toggleSidebar() : setMobileNavOpen(!useUI.getState().mobileNavOpen)), [mode, toggleSidebar, setMobileNavOpen]),
    { allowInInput: true },
  );
  useHotkey("?", useCallback(() => setShortcutsOpen(true), [setShortcutsOpen]));

  // Escape closes overlay drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const s = useUI.getState();
      if (s.paletteOpen || s.shortcutsOpen) return;
      if (s.mobileNavOpen) setMobileNavOpen(false);
      else if (mode !== "desktop" && s.aiOpen) setAiOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, setAiOpen, setMobileNavOpen]);

  const railCollapsed = mode === "desktop" ? sidebarCollapsed : true;
  const aiDocked = mode === "desktop" && aiOpen;
  const aiOverlay = mode !== "desktop" && aiOpen;

  return (
    <div className="flex h-full overflow-hidden bg-app">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-sm focus:bg-elevated focus:px-3 focus:py-2 focus:text-[13px]">
        Skip to content
      </a>

      {mode !== "mobile" && (
        <div className="shrink-0 transition-[width] duration-[var(--dur-slow)] ease-[var(--ease-out)]" style={{ width: railCollapsed ? "var(--sidebar-w-collapsed)" : "var(--sidebar-w)" }}>
          <Sidebar collapsed={railCollapsed} onToggle={mode === "desktop" ? toggleSidebar : () => setMobileNavOpen(true)} />
        </div>
      )}

      {/* Overlay navigation for tablet/mobile */}
      {mobileNavOpen && mode !== "desktop" && (
        <div className="fixed inset-0 z-50">
          <div className="anim-fade absolute inset-0 bg-[var(--scrim)]" onClick={() => setMobileNavOpen(false)} aria-hidden />
          <div className="anim-left absolute inset-y-0 left-0 max-w-[85vw]">
            <Sidebar collapsed={false} variant="drawer" onToggle={() => setMobileNavOpen(false)} onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-workspace">
        <TopBar mode={mode} onOpenNav={() => setMobileNavOpen(true)} />
        <main id="main" ref={mainRef} tabIndex={-1} className="@container min-h-0 flex-1 overflow-y-auto overflow-x-hidden focus-visible:shadow-none">
          <Outlet />
        </main>
      </div>

      {aiDocked && (
        <div className="anim-right shrink-0">
          <AiPanel variant="docked" onClose={() => setAiOpen(false)} />
        </div>
      )}

      {aiOverlay && (
        <div className="fixed inset-0 z-50">
          {mode === "tablet" && <div className="anim-fade absolute inset-0 bg-[var(--scrim)]" onClick={() => setAiOpen(false)} aria-hidden />}
          <div className={mode === "tablet" ? "anim-right absolute inset-y-0 right-0 max-w-full" : "anim-fade absolute inset-0"}>
            <AiPanel variant={mode === "tablet" ? "drawer" : "fullscreen"} onClose={() => setAiOpen(false)} />
          </div>
        </div>
      )}

      <CommandPalette />
      <ShortcutsDialog />
      <Toaster />
    </div>
  );
}
