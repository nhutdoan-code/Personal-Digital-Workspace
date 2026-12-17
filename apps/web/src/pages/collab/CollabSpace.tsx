import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Check, Clock, FileText, Hand, LogOut, ShieldCheck, Undo2, Users } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { collabApi, projectsApi, type CollabMe, type ServerProject } from '@/lib/projects'
import { Badge, EmptyState, ProjectStatusBadge, Select, Tabs, Tag } from '@/components/ui'
import { Discussion } from '@/components/collab/Discussion'
import { ProjectFiles } from '@/components/collab/ProjectFiles'
import { ProjectDocs } from '@/components/collab/ProjectDocs'
import { Markdown } from '@/lib/md'
import { fmtDate } from '@/lib/format'
import type { Task, TaskStatus } from '@/data/types'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

// The tools pull in PDF and spreadsheet libraries, so they load only when opened.
const Tools = lazy(() => import('@/components/tools/Tools'))

const CodeStudio = lazy(() => import('@/components/code/CodeStudio'))

type Tab = 'overview' | 'tasks' | 'code' | 'discussion' | 'docs' | 'files' | 'tools'

/**
 * /c (v0.3.0): the collaborator's space. One project, nothing else of the workspace. What they can
 * do is decided by the server; this page only offers those actions and shows refusals.
 */
export default function CollabSpace() {
  const t = useT()
  const nav = useNavigate()
  const status = useAuth((s) => s.status)
  const [me, setMe] = useState<Extract<CollabMe, { role: 'collab' }> | null>(null)
  const [p, setP] = useState<ServerProject | null>(null)
  const [err, setErr] = useState('')
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'overview'
  const setTab = (k: Tab) => setParams(k === 'overview' ? {} : { tab: k }, { replace: true })

  const load = useCallback(async () => {
    try {
      const m = await collabApi.me()
      if (m.role !== 'collab') return
      setMe(m)
      setP(await projectsApi.get(m.project.id))
    } catch (e) {
      if ((e as { status?: number }).status === 401) useAuth.getState().markLocked()
      else setErr((e as Error).message)
    }
  }, [])

  // Same gate as the workspace: check on entry and every minute, ping while active.
  useEffect(() => {
    const auth = useAuth.getState()
    auth.check().then((s) => { if (s === 'collab') void load() })
    let last = Date.now()
    const id = setInterval(() => auth.check(), 60_000)
    const active = () => { if (Date.now() - last > 240_000) { last = Date.now(); auth.ping() } }
    window.addEventListener('pointerdown', active)
    window.addEventListener('keydown', active)
    return () => { clearInterval(id); window.removeEventListener('pointerdown', active); window.removeEventListener('keydown', active) }
  }, [load])
  useEffect(() => { document.title = `${p?.name ?? t('Cộng tác', 'Collaboration')} · NHUTDOAN` }, [p, t])

  if (status === 'unknown') return <div className="h-dvh bg-bg" />
  if (status === 'unlocked') return <Navigate to="/w" replace />
  if (status !== 'collab') return <Navigate to="/unlock?collab" replace />

  const leave = async () => { await useAuth.getState().lock(); nav('/', { replace: true }) }
  const actor = me?.actor ?? ''
  const mine = (x: Task) => !!x.assignee && x.assignee === actor
  const patch = async (tid: string, body: Parameters<typeof projectsApi.patchTask>[2]) => {
    if (!p) return
    setErr('')
    try {
      const nt = await projectsApi.patchTask(p.id, tid, body)
      setP({ ...p, tasks: p.tasks.map((x) => (x.id === tid ? nt : x)) })
    } catch (e) {
      setErr((e as Error).message === 'forbidden' ? t('Bạn không có quyền với task này.', 'You are not allowed to change this task.') : (e as Error).message)
      void load()
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-12 max-w-[1440px] items-center gap-3 px-4">
          <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-fg-3"><Users size={14} /><span className="hidden sm:inline">NHUTDOAN · {t('Cộng tác', 'Collaboration')}</span></span>
          <span className="truncate text-sm font-semibold">{p?.name ?? me?.project.name ?? ''}</span>
          <span className="ml-auto hidden items-center gap-1.5 text-xs text-fg-2 sm:flex">{me?.name}{me && me.invite.toLowerCase() !== me.name.toLowerCase() && <span className="text-fg-3">({me.invite})</span>}</span>
          {me && <span className="hidden items-center gap-1 font-mono text-2xs text-fg-3 md:flex" title={t('Key hết hạn', 'Key expires')}><Clock size={12} />{fmtDate(me.expiresAt)}</span>}
          <button onClick={leave} className="flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs text-fg-2 hover:text-fg"><LogOut size={13} />{t('Thoát', 'Leave')}</button>
        </div>
        <div className="mx-auto max-w-[1440px] px-4">
          <Tabs value={tab} onChange={setTab} tabs={[
            { key: 'overview', label: t('Tổng quan', 'Overview') },
            { key: 'tasks', label: 'Tasks', count: p?.tasks.filter((x) => x.status !== 'done').length },
            { key: 'code', label: 'Code' },
            { key: 'discussion', label: t('Thảo luận', 'Discussion') },
            { key: 'docs', label: t('Tài liệu', 'Docs'), count: p ? 1 + (p.pages?.length ?? 0) : undefined },
            { key: 'files', label: 'Files' },
            { key: 'tools', label: t('Công cụ', 'Tools') },
          ]} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5">
        {err && <p role="alert" className="mb-3 rounded-md border border-danger/40 bg-danger-soft px-3 py-2 text-sm">{err}</p>}
        {!p ? <div className="h-40" /> : (
          <>
            {tab === 'overview' && <Overview p={p} me={me} />}
            {tab === 'tasks' && <TaskBoard tasks={p.tasks} mine={mine} onTake={(id) => patch(id, { assignee: 'me' })} onRelease={(id) => patch(id, { assignee: null })} onStatus={(id, s) => patch(id, { status: s })} />}
            {tab === 'discussion' && <Discussion projectId={p.id} me={actor} tasks={p.tasks} />}
            {tab === 'code' && <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-surface-2" />}><CodeStudio projectId={p.id} tasks={p.tasks} me={{ actor, name: me?.name ?? '', owner: false }} /></Suspense>}
            {tab === 'docs' && <ProjectDocs p={p} editable={false} />}
            {tab === 'files' && <ProjectFiles projectId={p.id} me={actor} />}
            {tab === 'tools' && <Suspense fallback={<div className="h-40" />}><Tools onUse={(tool, detail) => collabApi.tool(tool, detail)} /></Suspense>}
          </>
        )}
      </main>
      <footer className="border-t border-line py-3 text-center text-2xs text-fg-3">
        <ShieldCheck size={12} className="mr-1 inline" />{t('Mọi thao tác trong không gian này được ghi vào nhật ký của chủ workspace.', 'Everything done in this space is written to the workspace owner\'s log.')}
      </footer>
    </div>
  )
}

function Overview({ p, me }: { p: ServerProject; me: Extract<CollabMe, { role: 'collab' }> | null }) {
  const t = useT()
  const done = p.tasks.filter((x) => x.status === 'done').length
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2"><ProjectStatusBadge s={p.status} />{p.stack.slice(0, 8).map((s) => <Tag key={s}>{s}</Tag>)}</div>
        <p className="mt-3 text-md">{p.summary}</p>
        {p.objective && <p className="mt-2 text-sm text-fg-2"><span className="text-fg-3">{t('Mục tiêu hiện tại', 'Current goal')}: </span>{p.objective}</p>}
        <section className="mt-5 rounded-lg border border-line bg-surface p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><FileText size={14} />{t('Tài liệu dự án', 'Project docs')}<Badge className="ml-1">{t('chỉ xem', 'read-only')}</Badge></h2>
          {p.docs?.trim() ? <Markdown src={p.docs} className="md text-sm" /> : <p className="text-sm text-fg-3">{t('Chưa có tài liệu.', 'No docs yet.')}</p>}
          {(p.pages?.length ?? 0) > 0 && <div className="mt-4 border-t border-line pt-3"><p className="mb-1.5 text-2xs font-medium text-fg-3">{t('Trang tài liệu khác', 'More doc pages')}</p><ul className="flex flex-wrap gap-1.5">{p.pages!.map((d) => <li key={d.id}><Link to={`?tab=docs&doc=${encodeURIComponent(d.id)}`} className="inline-flex h-7 items-center rounded-md border border-line px-2 text-xs text-fg-2 hover:border-primary hover:text-primary">{d.title}</Link></li>)}</ul></div>}
        </section>
      </div>
      <aside className="space-y-4">
        <section className="rounded-lg border border-line bg-surface p-4">
          <h2 className="text-xs font-semibold text-fg-2">{t('Tiến độ', 'Progress')}</h2>
          <p className="mt-1 font-mono text-2xl">{done}<span className="text-fg-3">/{p.tasks.length}</span></p>
          <div className="mt-2 h-1.5 overflow-hidden rounded bg-surface-2"><div className="h-full bg-ok" style={{ width: `${p.tasks.length ? (done / p.tasks.length) * 100 : 0}%` }} /></div>
        </section>
        <section className="rounded-lg border border-line bg-surface p-4">
          <h2 className="mb-2 text-xs font-semibold text-fg-2">{t('Thành viên', 'Members')}</h2>
          <ul className="space-y-1 text-sm">{p.members?.map((m) => <li key={m.id} className="flex items-center gap-2">{m.name}{m.role === 'owner' && <Badge tone="primary">{t('chủ', 'owner')}</Badge>}</li>)}</ul>
        </section>
        <section className="rounded-lg border border-line bg-surface p-4 text-sm">
          <h2 className="mb-2 text-xs font-semibold text-fg-2">{t('Quyền của bạn', 'What you can do')}</h2>
          <ul className="space-y-1 text-fg-2">
            {[t('Xem tổng quan, tài liệu, task, file', 'See the overview, docs, tasks, files'), t('Bình luận; xoá bình luận của mình', 'Comment; delete your own comments'), t('Nhận task, đổi trạng thái task của mình', 'Take tasks, change the status of yours'), t('Gửi và tải file; xoá file của mình', 'Upload and download files; delete your own'), t('Dùng công cụ chuyển đổi và phân tích', 'Use the conversion and analysis tools')].map((x) => <li key={x} className="flex gap-1.5"><Check size={14} className="mt-0.5 shrink-0 text-ok" />{x}</li>)}
          </ul>
          <p className="mt-2 text-2xs text-fg-3">{t('Không sửa được tài liệu chính, không tạo hay xoá task, không xem phần khác của workspace.', 'You cannot edit the main docs, create or delete tasks, or see the rest of the workspace.')}</p>
          {me && <p className="mt-2 text-2xs text-fg-3">{t('Key hết hạn', 'Key expires')} {fmtDate(me.expiresAt)}</p>}
        </section>
      </aside>
    </div>
  )
}

function TaskBoard({ tasks, mine, onTake, onRelease, onStatus }: { tasks: Task[]; mine: (t: Task) => boolean; onTake: (id: string) => void; onRelease: (id: string) => void; onStatus: (id: string, s: TaskStatus) => void }) {
  const t = useT()
  const cols: { s: TaskStatus; label: string }[] = [{ s: 'todo', label: t('Cần làm', 'To do') }, { s: 'doing', label: t('Đang làm', 'Doing') }, { s: 'done', label: t('Xong', 'Done') }]
  if (!tasks.length) return <div className="rounded-lg border border-line bg-surface"><EmptyState title={t('Chưa có task', 'No tasks yet')} /></div>
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {cols.map((c) => {
        const items = tasks.filter((x) => x.status === c.s)
        return (
          <section key={c.s} className="rounded-lg border border-line bg-surface-2/50">
            <header className="flex h-9 items-center px-3 text-xs font-semibold">{c.label}<span className="ml-2 font-mono text-fg-3">{items.length}</span></header>
            <ul className="space-y-1.5 p-2">
              {items.map((x) => {
                const own = mine(x)
                return (
                  <li key={x.id} className={cn('rounded-md border bg-surface p-2.5 text-sm', own ? 'border-primary/40' : 'border-line')}>
                    <p className={cn(x.status === 'done' && 'text-fg-3 line-through')}>{x.title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-2xs">
                      {x.assignee ? <span className={cn('rounded px-1.5 py-0.5', own ? 'bg-primary-soft text-primary' : 'bg-surface-2 text-fg-2')}>{own ? t('Của bạn', 'Yours') : x.assigneeName}</span>
                        : <button onClick={() => onTake(x.id)} className="flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-fg-2 hover:border-primary hover:text-primary"><Hand size={11} />{t('Nhận task', 'Take it')}</button>}
                      {own && <>
                        <Select value={x.status} onChange={(e) => onStatus(x.id, e.target.value as TaskStatus)} className="h-6 w-auto px-1 text-2xs" aria-label={t('Trạng thái', 'Status')}>
                          {cols.map((o) => <option key={o.s} value={o.s}>{o.label}</option>)}
                        </Select>
                        <button onClick={() => onRelease(x.id)} className="ml-auto flex items-center gap-1 text-fg-3 hover:text-fg"><Undo2 size={11} />{t('Trả lại', 'Let go')}</button>
                      </>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
