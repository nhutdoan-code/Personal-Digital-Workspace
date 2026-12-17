/**
 * Projects on the server (v0.3.0). The owner reads and writes every project; a collaborator reaches
 * the one project of their invite, and the server decides each action (see ProjectService.java).
 */
import type { Project, Task } from '@/data/types'

export type Member = { id: string; name: string; role: 'owner' | 'collab' }
export type ServerProject = Project & { members?: Member[] }
export type Comment = { id: number; taskId: string | null; author: string; authorName: string; body: string; createdAt: string }
export type FileMeta = { id: number; name: string; mime: string; size: number; sha256: string; author: string; authorName: string; createdAt: string }
export type FileList = { files: FileMeta[]; used: number; maxFile: number; maxProject: number }
export type CollabMe = { role: 'collab'; actor: string; name: string; invite: string; project: { id: string; name: string }; expiresAt: string; can: string[]; maxFile: number } | { role: 'owner' }

export class ApiError extends Error {
  constructor(public status: number, public code: string) { super(code) }
}

export const opts = (method = 'GET', body?: unknown): RequestInit => ({
  method, credentials: 'same-origin',
  headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
  body: body !== undefined ? JSON.stringify(body) : undefined,
})

export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, init)
  const ct = r.headers.get('content-type') ?? ''
  const j = ct.includes('application/json') ? await r.json().catch(() => null) : null
  if (!r.ok) throw new ApiError(r.status, String(j?.error ?? (ct.includes('json') ? r.status : 'offline')))
  return j as T
}

const P = (id: string) => `/api/projects/${encodeURIComponent(id)}`

export const projectsApi = {
  list: () => call<ServerProject[]>('/api/projects', opts()),
  publicList: (signal?: AbortSignal) => call<Project[]>('/api/public/projects', { ...opts(), signal }),
  import: (projects: Project[]) => call<{ imported: number }>('/api/projects/import', opts('POST', { projects })),
  get: (id: string) => call<ServerProject>(P(id), opts()),
  save: (p: Project) => { const { tasks: _t, ...doc } = p; void _t; return call<void>(P(p.id), opts('PUT', doc)) },
  remove: (id: string) => call<void>(P(id), opts('DELETE')),
  addTask: (id: string, title: string) => call<Task>(`${P(id)}/tasks`, opts('POST', { title })),
  patchTask: (id: string, tid: string, patch: Partial<Pick<Task, 'title' | 'status'>> & { assignee?: string | null }) => call<Task>(`${P(id)}/tasks/${encodeURIComponent(tid)}`, opts('PATCH', patch)),
  removeTask: (id: string, tid: string) => call<void>(`${P(id)}/tasks/${encodeURIComponent(tid)}`, opts('DELETE')),
  comments: (id: string) => call<Comment[]>(`${P(id)}/comments`, opts()),
  comment: (id: string, body: string, taskId?: string | null) => call<Comment>(`${P(id)}/comments`, opts('POST', { body, taskId: taskId ?? null })),
  removeComment: (id: string, cid: number) => call<void>(`${P(id)}/comments/${cid}`, opts('DELETE')),
  files: (id: string) => call<FileList>(`${P(id)}/files`, opts()),
  fileUrl: (id: string, fid: number) => `${P(id)}/files/${fid}`,
  removeFile: (id: string, fid: number) => call<void>(`${P(id)}/files/${fid}`, opts('DELETE')),
  /** XHR so the page can show upload progress. */
  upload: (id: string, file: File, onProgress?: (f: number) => void) => new Promise<FileMeta>((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('POST', `${P(id)}/files`)
    x.withCredentials = true
    x.setRequestHeader('Accept', 'application/json')
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded / e.total) }
    x.onload = () => {
      let j: { error?: string } | null = null
      try { j = JSON.parse(x.responseText) } catch { /* not json */ }
      if (x.status >= 200 && x.status < 300) resolve(j as unknown as FileMeta)
      else reject(new ApiError(x.status, String(j?.error ?? (x.status === 413 ? 'too_large' : x.status))))
    }
    x.onerror = () => reject(new ApiError(0, 'offline'))
    const fd = new FormData()
    fd.append('file', file, file.name)
    x.send(fd)
  }),
}

export const collabApi = {
  me: () => call<CollabMe>('/api/collab/me', opts()),
  /** Tools run in the browser; each use is reported so the owner can review it. Never throws. */
  tool: (tool: string, detail: string) => fetch('/api/collab/tool', opts('POST', { tool, detail })).then(() => undefined, () => undefined),
}
