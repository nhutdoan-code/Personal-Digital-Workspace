import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nowIso, safeStorage, today, uid } from '@/lib/storage'
import type { Activity, Article, Cv, CvVersion, Entry, Job, Link, Note, Project, StudioFile, Task, TaskStatus } from '@/data/types'
import { localizeProject } from '@/data/localize'
import { useLang } from '@/i18n'
import { projectsApi } from '@/lib/projects'
import { links as seedLinks, seedActivity, seedArticles, seedCv, seedCvVersions, seedEntries, seedFiles, seedJobs, seedNotes, seedProjects, seedSandbox } from '@/data/seed'

type Data = {
  projects: Project[]
  notes: Note[]
  entries: Entry[]
  cv: Cv
  cvVersions: CvVersion[]
  jobs: Job[]
  articles: Article[]
  files: StudioFile[]
  sandbox: { html: string; css: string; js: string }
  activity: Activity[]
  links: Link[]
  lastSaved: string
  /** v0.3.0: true once the projects live on the server; project actions then write through the API. */
  remote: boolean
}

/** Where the owner's projects stand on the server (not persisted). */
export type ServerState = 'unknown' | 'ready' | 'empty' | 'offline' | 'error'

type Actions = {
  log: (kind: Activity['kind'], text: string, to?: string) => void
  updateProject: (id: string, patch: Partial<Project>) => void
  createProject: (name: string) => string
  addTask: (pid: string, title: string) => void
  setTask: (pid: string, tid: string, status: TaskStatus) => void
  removeTask: (pid: string, tid: string) => void
  /** v0.3.0: owner assigns a task to themself, a collaborator, or nobody. */
  assignTask: (pid: string, tid: string, assignee: string | null) => void
  /** v0.3.0: load projects from the server; sets `server` and `remote`. */
  syncProjects: () => Promise<ServerState>
  /** v0.3.0: one-time move of the browser's projects to the server. */
  importProjects: () => Promise<number>
  server: ServerState
  syncError: string
  createNote: (title: string, folder: string) => string
  updateNote: (id: string, patch: Partial<Note>) => void
  deleteNote: (id: string) => void
  createEntry: (title: string, type: Entry['type']) => string
  updateEntry: (id: string, patch: Partial<Entry>) => void
  deleteEntry: (id: string) => void
  updateCv: (patch: Partial<Cv>) => void
  updateVersion: (id: string, patch: Partial<CvVersion>) => void
  duplicateVersion: (id: string) => string
  upsertJob: (job: Job) => void
  deleteJob: (id: string) => void
  updateArticle: (id: string, patch: Partial<Article>) => void
  upsertArticle: (a: Article) => void
  createFile: (name: string, kind: StudioFile['kind'], lang?: string) => string
  updateFile: (id: string, patch: Partial<StudioFile>) => void
  deleteFile: (id: string) => void
  setSandbox: (patch: Partial<Data['sandbox']>) => void
  setLinks: (links: Link[]) => void
  importData: (d: Partial<Data>) => void
  reset: () => void
}

const seed = (): Data => ({
  projects: seedProjects, notes: seedNotes, entries: seedEntries, cv: seedCv, cvVersions: seedCvVersions, jobs: seedJobs,
  articles: seedArticles, files: seedFiles, sandbox: seedSandbox, activity: seedActivity, links: seedLinks, lastSaved: nowIso(), remote: false,
})

/** Typing in a project's fields saves once the owner pauses, not on every key. */
const pending = new Map<string, ReturnType<typeof setTimeout>>()

const slugId = (title: string, taken: string[]) => {
  const base = title.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'untitled'
  let id = base, n = 2
  while (taken.includes(id)) id = `${base}-${n++}`
  return id
}

export const useWS = create<Data & Actions>()(
  persist(
    (set, get) => {
      const touch = (p: Partial<Data>) => set({ ...p, lastSaved: nowIso() })
      const log: Actions['log'] = (kind, text, to) =>
        set((s) => ({ activity: [{ id: uid('ac'), at: nowIso(), kind, text, to }, ...s.activity].slice(0, 200) }))
      const mapP = (id: string, fn: (p: Project) => Project) => touch({ projects: get().projects.map((p) => (p.id === id ? fn(p) : p)) })
      const fail = (e: unknown) => { set({ syncError: e instanceof Error ? e.message : String(e) }); void get().syncProjects() }
      const ok = () => { if (get().syncError) set({ syncError: '' }) }
      const remote = () => get().remote
      const pushDoc = (id: string, delay = 700) => {
        if (!remote()) return
        clearTimeout(pending.get(id))
        pending.set(id, setTimeout(() => {
          pending.delete(id)
          const p = get().projects.find((x) => x.id === id)
          if (p) projectsApi.save(p).then(ok, fail)
        }, delay))
      }

      return {
        ...seed(),
        log,
        server: 'unknown',
        syncError: '',
        updateProject: (id, patch) => { mapP(id, (p) => ({ ...p, ...patch, updated: today() })); pushDoc(id) },
        createProject: (name) => {
          const id = slugId(name, get().projects.map((p) => p.id))
          const p: Project = {
            id, name, summary: '', status: 'active', kind: 'personal', start: today(), updated: today(), stack: [], role: '', visibility: 'private', tags: [], objective: '',
            caseStudy: { problem: '', motivation: '', objectives: [], architecture: '', decisions: [], challenges: [], features: [], lessons: [], future: [] }, tasks: [], docs: `# ${name}\n`,
          }
          touch({ projects: [p, ...get().projects] }); log('project', `Tạo dự án "${name}"`, `/w/projects/${id}`)
          pushDoc(id, 0)
          return id
        },
        addTask: (pid, title) => {
          const tmp = uid('t')
          mapP(pid, (p) => ({ ...p, updated: today(), tasks: [...p.tasks, { id: tmp, title, status: 'todo', created: today() } as Task] }))
          if (remote()) projectsApi.addTask(pid, title).then((t) => { ok(); mapP(pid, (p) => ({ ...p, tasks: p.tasks.map((x) => (x.id === tmp ? t : x)) })) }, fail)
        },
        setTask: (pid, tid, status) => {
          const p = get().projects.find((x) => x.id === pid)
          const task = p?.tasks.find((t) => t.id === tid)
          mapP(pid, (p) => ({ ...p, updated: today(), tasks: p.tasks.map((t) => (t.id === tid ? { ...t, status } : t)) }))
          if (p && task && status === 'done') log('project', `${p.name}: hoàn thành "${task.title}"`, `/w/projects/${pid}`)
          if (remote()) projectsApi.patchTask(pid, tid, { status }).then(ok, fail)
        },
        removeTask: (pid, tid) => {
          mapP(pid, (p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== tid) }))
          if (remote()) projectsApi.removeTask(pid, tid).then(ok, fail)
        },
        assignTask: (pid, tid, assignee) => {
          if (!remote()) return
          projectsApi.patchTask(pid, tid, { assignee }).then((t) => { ok(); mapP(pid, (p) => ({ ...p, tasks: p.tasks.map((x) => (x.id === tid ? t : x)) })) }, fail)
        },
        syncProjects: async () => {
          try {
            const list = await projectsApi.list()
            if (list.length) {
              set({ projects: list.map(({ members: _m, ...p }) => { void _m; return p as Project }), remote: true, server: 'ready' })
              return 'ready'
            }
            set({ remote: false, server: 'empty' })
            return 'empty'
          } catch (e) {
            const st: ServerState = (e as { status?: number }).status === 0 || (e as Error).message === 'offline' ? 'offline' : 'error'
            set({ server: st })
            return st
          }
        },
        importProjects: async () => {
          const n = (await projectsApi.import(get().projects)).imported
          log('system', `Chuyển ${n} dự án lên máy chủ`)
          await get().syncProjects()
          return n
        },
        createNote: (title, folder) => {
          const id = slugId(title, get().notes.map((n) => n.id))
          touch({ notes: [{ id, title, folder, tags: [], created: today(), updated: today(), visibility: 'private', pinned: false, body: '', projects: [] }, ...get().notes] })
          log('note', `Tạo ghi chú "${title}"`, `/w/garden/${id}`)
          return id
        },
        updateNote: (id, patch) => touch({ notes: get().notes.map((n) => (n.id === id ? { ...n, ...patch, updated: today() } : n)) }),
        deleteNote: (id) => { const n = get().notes.find((x) => x.id === id); touch({ notes: get().notes.filter((x) => x.id !== id) }); if (n) log('note', `Xoá ghi chú "${n.title}"`) },
        createEntry: (title, type) => {
          const id = slugId(title, get().entries.map((e) => e.id))
          touch({ entries: [{ id, title, date: today(), type, tags: [], body: '', visibility: 'draft' }, ...get().entries] })
          log('journal', `Bắt đầu viết "${title}"`, `/w/journal/${id}`)
          return id
        },
        updateEntry: (id, patch) => touch({ entries: get().entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }),
        deleteEntry: (id) => touch({ entries: get().entries.filter((e) => e.id !== id) }),
        updateCv: (patch) => touch({ cv: { ...get().cv, ...patch } }),
        updateVersion: (id, patch) => touch({ cvVersions: get().cvVersions.map((v) => (v.id === id ? { ...v, ...patch } : v)) }),
        duplicateVersion: (id) => {
          const v = get().cvVersions.find((x) => x.id === id)!
          const nv = { ...v, id: uid('cv'), name: v.name + ' (bản sao)' }
          touch({ cvVersions: [...get().cvVersions, nv] }); log('career', `Tạo phiên bản CV "${nv.name}"`, '/w/career')
          return nv.id
        },
        upsertJob: (job) => {
          const exists = get().jobs.some((j) => j.id === job.id)
          touch({ jobs: exists ? get().jobs.map((j) => (j.id === job.id ? job : j)) : [job, ...get().jobs] })
          if (!exists) log('career', `Thêm đơn ứng tuyển ${job.position} — ${job.company}`, '/w/career')
        },
        deleteJob: (id) => touch({ jobs: get().jobs.filter((j) => j.id !== id) }),
        updateArticle: (id, patch) => touch({ articles: get().articles.map((a) => (a.id === id ? { ...a, ...patch } : a)) }),
        upsertArticle: (a) => { const ex = get().articles.find((x) => x.id === a.id); touch({ articles: ex ? get().articles.map((x) => (x.id === a.id ? { ...x, ...a } : x)) : [a, ...get().articles] }) },
        createFile: (name, kind, lang) => {
          const id = uid('f')
          touch({ files: [{ id, name, kind, lang, content: '', updated: nowIso() }, ...get().files] }); log('studio', `Tạo file ${name}`, '/w/studio')
          return id
        },
        updateFile: (id, patch) => touch({ files: get().files.map((f) => (f.id === id ? { ...f, ...patch, updated: nowIso() } : f)) }),
        deleteFile: (id) => touch({ files: get().files.filter((f) => f.id !== id) }),
        setSandbox: (patch) => touch({ sandbox: { ...get().sandbox, ...patch } }),
        setLinks: (links) => touch({ links }),
        importData: (d) => {
          // v0.3.0: once projects live on the server, a backup file does not overwrite them from the browser
          const { projects: _p, ...rest } = d
          touch(get().remote ? rest : d)
          void _p
          log('system', get().remote ? 'Nhập dữ liệu workspace từ file (trừ Dự án, đang ở máy chủ)' : 'Nhập dữ liệu workspace từ file')
        },
        reset: () => set(seed()),
      }
    },
    { name: 'pdw-ws-v6', storage: safeStorage, version: 6, partialize: ({ server: _s, syncError: _e, ...rest }) => { void _s; void _e; return rest } },
  ),
)

/**
 * v0.3.0: the public site reads public projects from the server (anyone may). Until the owner has
 * moved projects there, or when there is no API (static preview), the built-in content is used.
 */
export const usePubServer = create<{ list: Project[] | null; loaded: boolean; load: () => void }>()((set, get) => ({
  list: null,
  loaded: false,
  load: () => {
    if (get().loaded) return
    set({ loaded: true })
    projectsApi.publicList().then((list) => set({ list: list.length ? list : null }), () => set({ list: null }))
  },
}))

/** Public view: only items marked public. Private content never leaves this selector. */
export function usePublic() {
  const local = useWS((s) => s.projects)
  const server = usePubServer((s) => s.list)
  const projects = server ?? local
  const notes = useWS((s) => s.notes)
  const entries = useWS((s) => s.entries)
  const lang = useLang((s) => s.lang)
  return {
    projects: projects.filter((p) => p.visibility === 'public').map((p) => localizeProject(p, lang)),
    notes: notes.filter((n) => n.visibility === 'public'),
    entries: entries.filter((e) => e.visibility === 'public'),
  }
}
