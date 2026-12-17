/**
 * Studio code (v0.4.0): the project's GitHub repo, branches per task, drafts, commits.
 * Everything goes through /api/projects/{id}/code, where the server checks each action.
 */
import { call, opts, ApiError } from '@/lib/projects'

export type Branch = { name: string; head: string; title: string; at: string; pushed: boolean; taskId: string | null; drafts: number; writable: boolean }
export type CodeStatus = {
  connected: boolean; hasToken: boolean; projectRepo: string | null; canConnect: boolean
  url?: string; defaultBranch?: string; fetchedAt?: string | null; lastError?: string | null; branches?: Branch[]; diverged?: string[]
}
export type TreeFile = { path: string; size: number; status: 'clean' | 'modified' | 'added' | 'deleted' }
export type FileBody = { path: string; content: string; binary: boolean; draft: boolean; deleted?: boolean; by?: string }
export type Change = { path: string; status: 'modified' | 'added' | 'deleted'; by: string; at: string; conflict: boolean }
export type Changes = { files: Change[]; contributors: { name: string; hasEmail: boolean }[]; conflicts: string[] }
export type CommitResult = { sha: string; pushed: boolean; pushError: string | null; message: string }
export type LogEntry = { sha: string; title: string; author: string; at: string }
export type CodeActivity = { at: string; who: string; action: string; target: string | null; ok: boolean }

const C = (id: string) => `/api/projects/${encodeURIComponent(id)}/code`
const q = (o: Record<string, string>) => new URLSearchParams(o).toString()

export const codeApi = {
  status: (id: string) => call<CodeStatus>(C(id), opts()),
  connect: (id: string, url: string) => call<CodeStatus>(`${C(id)}/connect`, opts('POST', { url })),
  disconnect: (id: string) => call<void>(`${C(id)}/connect`, opts('DELETE')),
  fetch: (id: string) => call<CodeStatus>(`${C(id)}/fetch`, opts('POST')),
  taskBranch: (id: string, taskId: string) => call<{ branch: string; created: boolean }>(`${C(id)}/branches`, opts('POST', { taskId })),
  tree: (id: string, branch: string) => call<TreeFile[]>(`${C(id)}/tree?${q({ branch })}`, opts()),
  read: (id: string, branch: string, path: string) => call<FileBody>(`${C(id)}/file?${q({ branch, path })}`, opts()),
  save: (id: string, branch: string, path: string, content: string) => call<{ draft: boolean }>(`${C(id)}/file?${q({ branch, path })}`, opts('PUT', { content })),
  remove: (id: string, branch: string, path: string) => call<void>(`${C(id)}/file?${q({ branch, path })}`, opts('DELETE')),
  discard: (id: string, branch: string, path: string) => call<void>(`${C(id)}/discard?${q({ branch, path })}`, opts('POST')),
  changes: (id: string, branch: string) => call<Changes>(`${C(id)}/changes?${q({ branch })}`, opts()),
  commit: (id: string, branch: string, title: string, description: string) => call<CommitResult>(`${C(id)}/commit?${q({ branch })}`, opts('POST', { title, description })),
  push: (id: string, branch: string) => call<{ pushed: boolean; pushError?: string }>(`${C(id)}/push?${q({ branch })}`, opts('POST')),
  merge: (id: string, branch: string) => call<{ merged: boolean; conflicts?: string[]; sha?: string; pushed?: boolean; pushError?: string | null }>(`${C(id)}/merge?${q({ branch })}`, opts('POST')),
  log: (id: string, branch: string) => call<LogEntry[]>(`${C(id)}/log?${q({ branch })}`, opts()),
  activity: (id: string) => call<CodeActivity[]>(`${C(id)}/activity`, opts()),
  zipUrl: (id: string, branch: string) => `${C(id)}/zip?${q({ branch })}`,
  liveUrl: (id: string, branch: string, path: string) => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${C(id)}/live?${q({ branch, path })}`,
  upload: async (id: string, branch: string, files: { path: string; file: File }[]) => {
    const fd = new FormData()
    for (const f of files) { fd.append('files', f.file, f.file.name); fd.append('paths', f.path) }
    const r = await fetch(`${C(id)}/upload?${q({ branch })}`, { method: 'POST', credentials: 'same-origin', headers: { Accept: 'application/json' }, body: fd })
    const j = await r.json().catch(() => null)
    if (!r.ok) throw new ApiError(r.status, String(j?.error ?? r.status))
    return j as { saved: number; skipped: string[] }
  },
}

/** Human text for the server's error codes. */
export function codeError(e: unknown, t: (vi: string, en: string) => string): string {
  const c = e instanceof ApiError ? e.code : String((e as Error)?.message ?? e)
  if (c.startsWith('conflict:')) return t(`Xung đột: ${c.slice(9).split(',').join(', ')} đã đổi trên GitHub sau khi bạn sửa. Bỏ thay đổi của file đó rồi sửa lại.`, `Conflict: ${c.slice(9)} changed on GitHub after your edit. Discard that change and redo it.`)
  const m: Record<string, [string, string]> = {
    url: ['Đường dẫn repo phải dạng https://github.com/<chủ>/<repo>.', 'Use https://github.com/<owner>/<repo>.'],
    auth_failed: ['GitHub từ chối token. Kiểm tra token trong .env có quyền Contents: Read and write với repo này.', 'GitHub refused the token. Check it has Contents: Read and write on this repo.'],
    repo_not_found: ['Không thấy repo (sai đường dẫn, hoặc repo riêng tư mà chưa có token).', 'Repo not found (wrong URL, or private without a token).'],
    network: ['Máy chủ không kết nối được GitHub.', 'The server cannot reach GitHub.'],
    no_token: ['Chưa có token GitHub trong .env nên chưa đẩy lên được. Commit vẫn được lưu trên máy chủ.', 'No GitHub token in .env, so nothing was pushed. The commit is kept on the server.'],
    too_large: ['Quá lớn.', 'Too large.'],
    binary: ['File nhị phân, không sửa trong trình duyệt được.', 'Binary file, not editable in the browser.'],
    nothing_to_commit: ['Chưa có thay đổi nào để commit.', 'Nothing to commit.'],
    uncommitted: ['Nhánh còn thay đổi chưa commit.', 'The branch has uncommitted changes.'],
    title: ['Cần tiêu đề commit (tối đa 120 ký tự).', 'A commit title is needed (120 characters max).'],
    forbidden: ['Bạn không có quyền làm việc này.', 'You may not do this.'],
    path: ['Tên file không hợp lệ.', 'Invalid file name.'],
    empty_repo: ['Repo trống, hãy tạo ít nhất một commit trên GitHub trước.', 'The repo is empty; make one commit on GitHub first.'],
    rejected_nonfastforward: ['GitHub đã có commit mới hơn trên nhánh này. Bấm "Kéo về" rồi thử lại.', 'GitHub has newer commits on this branch. Fetch and try again.'],
    branch_moved: ['Nhánh vừa đổi, thử lại.', 'The branch just moved; try again.'],
  }
  const x = m[c]
  return x ? t(x[0], x[1]) : t(`Lỗi: ${c}`, `Error: ${c}`)
}

/** One color per person, the same everywhere (cursor, avatar, change list). */
const PALETTE = ['#e5484d', '#3e63dd', '#30a46c', '#f76b15', '#8e4ec6', '#0090ff', '#d6409f', '#12a594']
export function personColor(key: string) {
  let h = 0
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}
