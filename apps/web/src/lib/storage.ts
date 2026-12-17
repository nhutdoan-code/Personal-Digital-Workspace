import { createJSONStorage } from 'zustand/middleware'

/** localStorage when available; in-memory fallback when the browser refuses it. */
export const safeStorage = createJSONStorage(() => {
  try {
    localStorage.setItem('__pdw', '1'); localStorage.removeItem('__pdw'); return localStorage
  } catch {
    const m = new Map<string, string>()
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
  }
})

export const uid = (p = '') => p + Math.random().toString(36).slice(2, 9)
export const nowIso = () => new Date().toISOString().slice(0, 16)
export const today = () => new Date().toISOString().slice(0, 10)
