/**
 * Owner unlock (v0.1.5). The password is checked by `services/api`; the browser only ever holds an
 * HttpOnly session cookie it cannot read. One owner, so there is no username.
 *
 * The hosted single-file preview (`npm run build:preview`) has no API. Only there, any non-empty
 * password opens the demo workspace, which contains nothing private.
 */
import { create } from 'zustand'
import { useUI } from '@/store/ui'

/** 'collab' (v0.3.0): a collaborator signed in with an invite key; works in one project only. */
export type AuthStatus = 'unknown' | 'locked' | 'unlocked' | 'collab' | 'unconfigured' | 'offline'

export type UnlockResult =
  | { ok: true; mustChangePassword: boolean }
  | { ok: false; reason: 'wrong'; remaining: number; retryAfter: number }
  | { ok: false; reason: 'collab_key' | 'name' | 'name_required' | 'confirm' }
  | { ok: false; reason: 'throttled'; retryAfter: number }
  | { ok: false; reason: 'unconfigured' | 'offline' }

export const DEMO_AUTH = import.meta.env.MODE === 'preview' || import.meta.env.VITE_DEMO_AUTH === '1'

type Auth = {
  status: AuthStatus
  mustChangePassword: boolean
  check: () => Promise<AuthStatus>
  unlock: (secret: string) => Promise<UnlockResult>
  /** v0.3.0 collaborator entry: the key, the name to log actions under, and the confirmation. */
  enterCollab: (key: string, name: string, confirm: boolean) => Promise<UnlockResult>
  /** The collaborator's project id. */
  project: string
  lock: () => Promise<void>
  changePassword: (current: string, next: string) => Promise<{ ok: true; recoveryCodes: string[] } | { ok: false; error: string }>
  markLocked: () => void
  /** Activity heartbeat: keeps the server's 30-minute idle window open. */
  ping: () => Promise<void>
}

const post = (url: string, body?: unknown) =>
  fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })

/** A proxy error page (502/504 HTML) means the API is down, not that the password is wrong. */
const isApiJson = (r: Response) => (r.headers.get('content-type') ?? '').includes('application/json')

export const useAuth = create<Auth>()((set, get) => ({
  status: 'unknown',
  mustChangePassword: false,
  project: '',

  check: async () => {
    if (DEMO_AUTH) {
      const s: AuthStatus = sessionStorage.getItem('pdw-demo-unlocked') ? 'unlocked' : 'locked'
      set({ status: s })
      return s
    }
    try {
      const r = await fetch('/api/auth/status', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      if (!r.ok || !isApiJson(r)) throw new Error(String(r.status))
      const j = (await r.json()) as { configured: boolean; unlocked: boolean; mustChangePassword: boolean; role?: 'owner' | 'collab'; project?: string }
      const s: AuthStatus = j.unlocked ? (j.role === 'collab' ? 'collab' : 'unlocked') : j.configured ? 'locked' : 'unconfigured'
      set({ status: s, mustChangePassword: j.mustChangePassword, project: j.project ?? '' })
      useUI.getState()[s === 'unlocked' ? 'signIn' : 'signOut']()
      return s
    } catch {
      // Keep an unlocked workspace usable through a brief API hiccup; otherwise report offline.
      const prev = get().status
      if (prev === 'unlocked' || prev === 'collab') return prev
      set({ status: 'offline' })
      return 'offline'
    }
  },

  unlock: async (secret) => {
    if (DEMO_AUTH) {
      if (!secret) return { ok: false, reason: 'wrong', remaining: 5, retryAfter: 0 }
      sessionStorage.setItem('pdw-demo-unlocked', '1')
      set({ status: 'unlocked', mustChangePassword: false })
      useUI.getState().signIn()
      return { ok: true, mustChangePassword: false }
    }
    try {
      const r = await post('/api/auth/unlock', { secret })
      if (!isApiJson(r)) return { ok: false, reason: 'offline' }
      const j = await r.json()
      if (r.ok) {
        set({ status: 'unlocked', mustChangePassword: !!j.mustChangePassword })
        useUI.getState().signIn()
        return { ok: true, mustChangePassword: !!j.mustChangePassword }
      }
      if (r.status === 400 && j.error === 'collab_key') return { ok: false, reason: 'collab_key' }
      if (r.status === 429) return { ok: false, reason: 'throttled', retryAfter: Number(j.retryAfter) || 30 }
      if (r.status === 409) { set({ status: 'unconfigured' }); return { ok: false, reason: 'unconfigured' } }
      return { ok: false, reason: 'wrong', remaining: Number(j.remaining) || 0, retryAfter: Number(j.retryAfter) || 0 }
    } catch {
      return { ok: false, reason: 'offline' }
    }
  },

  enterCollab: async (key, name, confirm) => {
    if (DEMO_AUTH) return { ok: false, reason: 'offline' }
    try {
      const r = await post('/api/auth/collab', { key, name, confirm })
      if (!isApiJson(r)) return { ok: false, reason: 'offline' }
      const j = await r.json()
      if (r.ok) {
        set({ status: 'collab', mustChangePassword: false, project: String(j.project ?? '') })
        useUI.getState().signOut()
        return { ok: true, mustChangePassword: false }
      }
      if (r.status === 400) return { ok: false, reason: j.error === 'name' ? 'name' : j.error === 'name_required' ? 'name_required' : 'confirm' }
      if (r.status === 429) return { ok: false, reason: 'throttled', retryAfter: Number(j.retryAfter) || 30 }
      return { ok: false, reason: 'wrong', remaining: Number(j.remaining) || 0, retryAfter: Number(j.retryAfter) || 0 }
    } catch {
      return { ok: false, reason: 'offline' }
    }
  },

  lock: async () => {
    if (DEMO_AUTH) sessionStorage.removeItem('pdw-demo-unlocked')
    else { try { await post('/api/auth/lock') } catch { /* the cookie expires anyway */ } }
    get().markLocked()
  },

  ping: async () => {
    if (DEMO_AUTH) return
    try {
      const r = await post('/api/auth/ping')
      if (r.status === 401) get().markLocked()
    } catch { /* offline: the next check() decides */ }
  },

  markLocked: () => {
    set({ status: 'locked', mustChangePassword: false, project: '' })
    useUI.getState().signOut()
  },

  changePassword: async (current, next) => {
    if (DEMO_AUTH) return { ok: false, error: 'demo' }
    try {
      const r = await post('/api/auth/password', { current, next })
      const j = isApiJson(r) ? await r.json() : {}
      if (!r.ok) return { ok: false, error: String(j.error ?? r.status) }
      // mustChangePassword is cleared by the next check(), after the new codes have been shown
      return { ok: true, recoveryCodes: j.recoveryCodes as string[] }
    } catch {
      return { ok: false, error: 'offline' }
    }
  },
}))
