/**
 * Access (v0.2.0, collaborators since v0.3.0): the owner invites a collaborator into one project with
 * a key, until it expires or is revoked. The key is shown once; the server keeps only its hash.
 */
export type Scope = { id: string; name: string }
export type Invite = { id: number; label: string; projects: Scope[]; createdAt: string; expiresAt: string; revokedAt: string | null; lastUsedAt: string | null; uses: number; email?: string | null; person?: string | null; state: 'active' | 'expired' | 'revoked'; key?: string }
export type AuditEntry = { id: number; at: string; actor: string; name: string | null; project: string | null; action: string; target: string | null; ok: boolean }
export type AuditQuery = { actor?: string; project?: string; ok?: boolean; before?: number; limit?: number }

const opts = (method = 'GET', body?: unknown): RequestInit => ({ method, credentials: 'same-origin', headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })

async function json<T>(r: Response): Promise<T> {
  const ct = r.headers.get('content-type') ?? ''
  const j = ct.includes('application/json') ? await r.json() : null
  if (!r.ok) throw new Error(String(j?.error ?? r.status))
  return j as T
}

const qs = (q: AuditQuery) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') p.set(k, String(v))
  return p.toString()
}

export const access = {
  invites: () => fetch('/api/access/invites', opts()).then((r) => json<Invite[]>(r)),
  create: (label: string, project: Scope, days: number, email?: string) => fetch('/api/access/invites', opts('POST', { label, email: email || null, projects: [project], days })).then((r) => json<Invite>(r)),
  revoke: (id: number) => fetch(`/api/access/invites/${id}`, opts('DELETE')).then((r) => { if (!r.ok) throw new Error(String(r.status)) }),
  audit: (q: AuditQuery = {}) => fetch(`/api/access/audit?${qs({ limit: 100, ...q })}`, opts()).then((r) => json<AuditEntry[]>(r)),
  auditCsvUrl: (q: AuditQuery = {}) => `/api/access/audit.csv?${qs(q)}`,
}
