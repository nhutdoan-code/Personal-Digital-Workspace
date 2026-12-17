import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { safeStorage } from '@/lib/storage'

export type Panel = null | 'ai' | 'context'

type UI = {
  theme: 'light' | 'dark'
  isAdmin: boolean
  sidebarCollapsed: boolean
  closedGroups: string[]
  panel: Panel
  paletteOpen: boolean
  mobileNav: boolean
  recent: { path: string; label: string }[]
  pinned: { path: string; label: string }[]
  toggleTheme: () => void
  setTheme: (t: 'light' | 'dark') => void
  signIn: () => void
  signOut: () => void
  toggleSidebar: () => void
  toggleGroup: (g: string) => void
  setPanel: (p: Panel) => void
  togglePanel: (p: Exclude<Panel, null>) => void
  setPalette: (v: boolean) => void
  setMobileNav: (v: boolean) => void
  visit: (path: string, label: string) => void
  togglePin: (path: string, label: string) => void
}

const sysDark = () => { try { return matchMedia('(prefers-color-scheme: dark)').matches } catch { return false } }

export const useUI = create<UI>()(
  persist(
    (set) => ({
      theme: sysDark() ? 'dark' : 'light',
      isAdmin: false,
      sidebarCollapsed: false,
      closedGroups: [],
      panel: null,
      paletteOpen: false,
      mobileNav: false,
      recent: [],
      pinned: [],
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setTheme: (theme) => set({ theme }),
      signIn: () => set({ isAdmin: true }),
      signOut: () => set({ isAdmin: false, panel: null }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      toggleGroup: (g) => set((s) => ({ closedGroups: s.closedGroups.includes(g) ? s.closedGroups.filter((x) => x !== g) : [...s.closedGroups, g] })),
      setPanel: (panel) => set({ panel }),
      togglePanel: (p) => set((s) => ({ panel: s.panel === p ? null : p })),
      setPalette: (paletteOpen) => set({ paletteOpen }),
      setMobileNav: (mobileNav) => set({ mobileNav }),
      visit: (path, label) => set((s) => ({ recent: [{ path, label }, ...s.recent.filter((r) => r.path !== path)].slice(0, 6) })),
      togglePin: (path, label) => set((s) => ({ pinned: s.pinned.some((p) => p.path === path) ? s.pinned.filter((p) => p.path !== path) : [...s.pinned, { path, label }] })),
    }),
    {
      name: 'pdw-ui-v3',
      storage: safeStorage,
      partialize: (s) => ({ theme: s.theme, isAdmin: s.isAdmin, sidebarCollapsed: s.sidebarCollapsed, closedGroups: s.closedGroups, recent: s.recent, pinned: s.pinned }),
    },
  ),
)
