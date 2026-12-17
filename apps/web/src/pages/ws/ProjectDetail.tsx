import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Archive, Check, CloudUpload, ExternalLink, Eye, FolderOpen, MoreHorizontal, PanelRight, Pencil, Pin, Plus, Trash2, UserPlus } from 'lucide-react'
import { useWS } from '@/store/ws'
import { useUI } from '@/store/ui'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, ButtonLink, EmptyState, Field, IconButton, Input, Menu, Meta, PageHeader, Progress, ProjectStatusBadge, Select, Tabs, Tag, Textarea, VisibilityBadge, projectStatusLabel } from '@/components/ui'
import { ArchDiagram } from '@/components/ArchDiagram'
import { fmtDate, fmtDateTime } from '@/lib/format'
import type { CaseStudy, Project, ProjectKind, ProjectStatus, TaskStatus, Visibility } from '@/data/types'
import { cn } from '@/lib/cn'
import { ProjectDocs } from '@/components/collab/ProjectDocs'
import NotFoundWs from './NotFoundWs'
import { Discussion } from '@/components/collab/Discussion'
import { ProjectFiles } from '@/components/collab/ProjectFiles'
import { projectsApi, type Member } from '@/lib/projects'

const CodeStudio = lazy(() => import('@/components/code/CodeStudio'))

type Tab = 'overview' | 'tasks' | 'discussion' | 'code' | 'docs' | 'notes' | 'files' | 'activity' | 'settings'

/** v0.3.0: who can be assigned in this project (owner + active collaborators), from the server. */
function useMembers(id: string | undefined, remote: boolean) {
  const [m, setM] = useState<Member[]>([])
  useEffect(() => { if (id && remote) projectsApi.get(id).then((p) => setM(p.members ?? []), () => setM([])) }, [id, remote])
  return m
}

export default function ProjectDetail() {
  const { id } = useParams()
  const p = useWS((s) => s.projects.find((x) => x.id === id))
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) ?? 'overview'
  const setTab = (t: Tab) => setParams(t === 'overview' ? {} : { tab: t }, { replace: true })
  const [inspector, setInspector] = useState(true)
  const { updateProject } = useWS()
  const remote = useWS((s) => s.remote)
  const members = useMembers(p?.id, remote)
  const { pinned, togglePin } = useUI()
  const nav = useNavigate()
  usePageTitle(p?.name ?? 'Dự án')
  if (!p) return <NotFoundWs what="Không tìm thấy dự án." />
  const isPinned = pinned.some((x) => x.path === `/w/projects/${p.id}`)
  const notesCount = useWS.getState().notes.filter((n) => n.projects.includes(p.id)).length

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Dự án', to: '/w/projects' }, { label: p.name }]}
        title={p.name}
        meta={<><ProjectStatusBadge s={p.status} /><VisibilityBadge v={p.visibility} /><span className="text-xs">{p.role}</span><Meta>cập nhật {fmtDate(p.updated)}</Meta></>}
        actions={<>
          {p.repo && <ButtonLink to={p.repo} icon={<ExternalLink size={14} />}>Repository</ButtonLink>}
          {p.demo && <ButtonLink to={p.demo} icon={<ExternalLink size={14} />}>Demo</ButtonLink>}
          {remote && <ButtonLink to={`/w/security?project=${p.id}`} icon={<UserPlus size={14} />}>Mời cộng tác</ButtonLink>}
          <Button icon={<Pencil size={14} />} onClick={() => setTab('settings')}>Sửa</Button>
          <IconButton label={inspector ? 'Ẩn inspector' : 'Hiện inspector'} active={inspector} onClick={() => setInspector(!inspector)} className="hidden lg:grid"><PanelRight size={16} /></IconButton>
          <Menu trigger={(t) => <IconButton label="Thao tác khác" onClick={t}><MoreHorizontal size={16} /></IconButton>} items={[
            { label: isPinned ? 'Bỏ ghim' : 'Ghim vào thanh bên', icon: <Pin size={14} />, onSelect: () => togglePin(`/w/projects/${p.id}`, p.name) },
            { label: 'Xem trang công khai', icon: <Eye size={14} />, disabled: p.visibility !== 'public', onSelect: () => nav(`/projects/${p.id}`) },
            'sep',
            { label: p.status === 'archived' ? 'Bỏ lưu trữ' : 'Lưu trữ dự án', icon: <Archive size={14} />, onSelect: () => updateProject(p.id, { status: p.status === 'archived' ? 'active' : 'archived' }) },
          ]} />
        </>}>
        <Tabs value={tab} onChange={setTab} tabs={[
          { key: 'overview', label: 'Tổng quan' }, { key: 'tasks', label: 'Tasks', count: p.tasks.filter((t) => t.status !== 'done').length },
          ...(remote ? [{ key: 'discussion' as const, label: 'Thảo luận' }, { key: 'code' as const, label: 'Code' }] : []),
          { key: 'docs', label: 'Tài liệu', count: 1 + (p.pages?.length ?? 0) }, { key: 'notes', label: 'Ghi chú kỹ thuật', count: notesCount }, { key: 'files', label: 'Files' },
          { key: 'activity', label: 'Hoạt động' }, { key: 'settings', label: 'Cài đặt' },
        ]} />
      </PageHeader>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 p-4 sm:p-6"><div className="mx-auto w-full max-w-[1440px]">
          {tab === 'overview' && <Overview p={p} />}
          {tab === 'tasks' && <Tasks p={p} members={members} />}
          {tab === 'code' && remote && <Suspense fallback={<div className="h-40 animate-pulse rounded-lg bg-surface-2" />}><CodeStudio projectId={p.id} tasks={p.tasks} me={{ actor: 'owner', name: 'NHUTDOAN', owner: true }} /></Suspense>}
          {tab === 'discussion' && remote && <Discussion projectId={p.id} me="owner" tasks={p.tasks} />}
          {tab === 'docs' && <ProjectDocs p={p} editable onChange={(patch) => updateProject(p.id, patch)} />}
          {tab === 'notes' && <TechNotes p={p} />}
          {tab === 'files' && (remote ? <ProjectFiles projectId={p.id} me="owner" /> : <div className="rounded-lg border border-line bg-surface"><EmptyState icon={<FolderOpen size={28} />} title="File dự án cần máy chủ" body="Chuyển Dự án lên máy chủ (nút ở trang Dự án) để đính kèm file và mời cộng tác." action={<ButtonLink to="/w/projects" icon={<CloudUpload size={14} />}>Tới trang Dự án</ButtonLink>} /></div>)}
          {tab === 'activity' && <ProjectActivity p={p} />}
          {tab === 'settings' && <Settings p={p} />}
        </div></div>
        {inspector && tab === 'overview' && (
          <aside className="hidden w-[300px] shrink-0 border-l border-line bg-surface p-4 lg:block" aria-label="Inspector">
            <h2 className="mb-3 text-xs font-semibold text-fg-2">Chi tiết</h2>
            <dl className="grid gap-3 text-sm">
              {[['Trạng thái', <ProjectStatusBadge s={p.status} />], ['Hiển thị', <VisibilityBadge v={p.visibility} />], ['Vai trò', p.role || '—'], ['Bắt đầu', <Meta>{fmtDate(p.start)}</Meta>], ['Cập nhật', <Meta>{fmtDate(p.updated)}</Meta>]].map(([k, v]) => (
                <div key={k as string} className="grid grid-cols-[88px_1fr] items-center gap-2"><dt className="text-xs text-fg-3">{k}</dt><dd>{v}</dd></div>
              ))}
              <div><dt className="mb-1.5 text-xs text-fg-3">Stack</dt><dd className="flex flex-wrap gap-1">{p.stack.map((s) => <Tag key={s}>{s}</Tag>)}</dd></div>
              <div><dt className="mb-1.5 text-xs text-fg-3">Tags</dt><dd className="flex flex-wrap gap-1">{p.tags.map((s) => <Tag key={s}>#{s}</Tag>)}</dd></div>
              {p.tasks.length > 0 && <div><dt className="mb-1.5 text-xs text-fg-3">Tasks hoàn thành</dt><dd><Progress value={Math.round((p.tasks.filter((t) => t.status === 'done').length / p.tasks.length) * 100)} /></dd></div>}
              <div><dt className="mb-1.5 text-xs text-fg-3">Liên kết</dt><dd className="grid gap-1 text-xs">
                {p.repo ? <a href={p.repo} target="_blank" rel="noreferrer" className="text-info hover:underline">Repository</a> : <span className="text-fg-3">Chưa có repo</span>}
                {p.demo ? <a href={p.demo} target="_blank" rel="noreferrer" className="text-info hover:underline">Live demo</a> : <span className="text-fg-3">Chưa có demo</span>}
              </dd></div>
            </dl>
          </aside>
        )}
      </div>
    </div>
  )
}

function Section({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) {
  return <section className={cn('rounded-lg border border-line bg-surface p-4', wide && 'xl:col-span-2')}><h2 className="mb-2 text-md font-semibold">{title}</h2>{children}</section>
}
const Bullets = ({ items }: { items: string[] }) => items.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-fg">{items.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-sm text-fg-3">Chưa điền.</p>

function Overview({ p }: { p: Project }) {
  const c = p.caseStudy
  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Section title="Tổng quan"><p className="text-md text-fg">{p.summary || 'Chưa có mô tả.'}</p></Section>
      <Section title="Vấn đề & động lực"><p className="text-sm">{c.problem || '—'}</p>{c.motivation && <p className="mt-2 text-sm text-fg-2">{c.motivation}</p>}</Section>
      <Section title="Mục tiêu"><Bullets items={c.objectives} /></Section>
      <Section title="Quyết định thiết kế"><Bullets items={c.decisions} /></Section>
      <Section title="Kiến trúc" wide>
        {c.architecture && <p className="mb-3 text-sm">{c.architecture}</p>}
        {p.diagram ? <ArchDiagram id={p.diagram} /> : <p className="text-sm text-fg-3">Chưa có sơ đồ kiến trúc.</p>}
      </Section>
      <Section title="Thách thức & giải pháp" wide>
        {c.challenges.length ? (
          <div className="overflow-hidden rounded-lg border border-line">
            <table className="w-full text-sm"><thead className="bg-surface-2 text-left text-2xs text-fg-3"><tr><th className="px-3 py-2 font-medium">Thách thức</th><th className="px-3 py-2 font-medium">Giải pháp</th></tr></thead>
              <tbody className="divide-y divide-line">{c.challenges.map((x) => <tr key={x.challenge}><td className="px-3 py-2 align-top">{x.challenge}</td><td className="px-3 py-2 align-top text-fg-2">{x.solution}</td></tr>)}</tbody></table>
          </div>
        ) : <p className="text-sm text-fg-3">Chưa điền.</p>}
      </Section>
      <Section title="Tính năng"><Bullets items={c.features} /></Section>
      <Section title="Bài học"><Bullets items={c.lessons} /></Section>
      <Section title="Hướng phát triển" wide><Bullets items={c.future} /></Section>
    </div>
  )
}

function Tasks({ p, members }: { p: Project; members: Member[] }) {
  const { addTask, setTask, removeTask, assignTask } = useWS()
  const [title, setTitle] = useState('')
  const cols: { s: TaskStatus; label: string }[] = [{ s: 'todo', label: 'Cần làm' }, { s: 'doing', label: 'Đang làm' }, { s: 'done', label: 'Xong' }]
  return (
    <div>
      <form className="mb-4 flex max-w-[720px] gap-2" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { addTask(p.id, title.trim()); setTitle('') } }}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Thêm task mới…" aria-label="Task mới" />
        <Button variant="primary" icon={<Plus size={15} />} type="submit">Thêm</Button>
      </form>
      <div className="grid gap-3 md:grid-cols-3">
        {cols.map((c) => {
          const items = p.tasks.filter((t) => t.status === c.s)
          return (
            <section key={c.s} className="rounded-lg border border-line bg-surface-2/50" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const tid = e.dataTransfer.getData('text/task'); if (tid) setTask(p.id, tid, c.s) }}>
              <header className="flex h-9 items-center px-3 text-xs font-semibold">{c.label}<span className="ml-2 font-mono text-fg-3">{items.length}</span></header>
              <ul className="space-y-1.5 p-2">
                {items.length === 0 && <li className="rounded-md border border-dashed border-line px-3 py-4 text-center text-xs text-fg-3">Kéo task vào đây</li>}
                {items.map((t) => (
                  <li key={t.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/task', t.id)} className="group flex items-start gap-2 rounded-md border border-line bg-surface p-2.5 text-sm">
                    <button aria-label={t.status === 'done' ? 'Đánh dấu chưa xong' : 'Đánh dấu xong'} onClick={() => setTask(p.id, t.id, t.status === 'done' ? 'todo' : 'done')}
                      className={cn('mt-0.5 grid size-4 shrink-0 place-items-center rounded border', t.status === 'done' ? 'border-ok bg-ok text-surface' : 'border-line-strong')}>{t.status === 'done' && <Check size={11} />}</button>
                    <span className="flex-1">
                      <span className={cn(t.status === 'done' && 'text-fg-3 line-through')}>{t.title}</span>
                      {members.length > 1 ? (
                        <select value={t.assignee ?? ''} onChange={(e) => assignTask(p.id, t.id, e.target.value || null)} aria-label="Người nhận task"
                          className="mt-1 block h-6 max-w-full rounded border border-line bg-surface-2 px-1 text-2xs text-fg-2">
                          <option value="">Chưa ai nhận</option>
                          {members.map((m) => <option key={m.id} value={m.id}>{m.role === 'owner' ? `${m.name} (chủ)` : m.name}</option>)}
                          {t.assignee && !members.some((m) => m.id === t.assignee) && <option value={t.assignee}>{t.assigneeName ?? t.assignee}</option>}
                        </select>
                      ) : t.assigneeName ? <span className="mt-1 block text-2xs text-fg-3">→ {t.assigneeName}</span> : null}
                    </span>
                    <Select value={t.status} onChange={(e) => setTask(p.id, t.id, e.target.value as TaskStatus)} className="h-6 w-auto px-1 text-2xs" aria-label="Trạng thái task">
                      {cols.map((x) => <option key={x.s} value={x.s}>{x.label}</option>)}
                    </Select>
                    <IconButton label="Xoá task" className="size-6 opacity-0 group-hover:opacity-100 focus:opacity-100" onClick={() => removeTask(p.id, t.id)}><Trash2 size={13} /></IconButton>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function TechNotes({ p }: { p: Project }) {
  const { notes, updateNote } = useWS()
  const linked = notes.filter((n) => n.projects.includes(p.id))
  const others = notes.filter((n) => !n.projects.includes(p.id))
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select defaultValue="" onChange={(e) => { const n = notes.find((x) => x.id === e.target.value); if (n) updateNote(n.id, { projects: [...n.projects, p.id] }); e.target.value = '' }} className="w-auto" aria-label="Liên kết ghi chú">
          <option value="" disabled>Liên kết một ghi chú có sẵn…</option>{others.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
        </Select>
      </div>
      {linked.length === 0 ? <div className="rounded-lg border border-line bg-surface"><EmptyState title="Chưa có ghi chú kỹ thuật" body="Liên kết ghi chú từ Garden để gom kiến thức liên quan tới dự án." /></div> : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {linked.map((n) => (
            <li key={n.id} className="flex items-center gap-3 px-4 py-2.5">
              <Link to={`/w/garden/${n.id}`} className="flex-1 text-sm font-medium hover:text-primary">{n.title}</Link>
              <span className="text-2xs text-fg-3">{n.folder}</span><VisibilityBadge v={n.visibility} />
              <IconButton label="Bỏ liên kết" onClick={() => updateNote(n.id, { projects: n.projects.filter((x) => x !== p.id) })}><Trash2 size={13} /></IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ProjectActivity({ p }: { p: Project }) {
  const activity = useWS((s) => s.activity).filter((a) => a.to?.includes(p.id) || a.text.includes(p.name))
  return activity.length === 0 ? <div className="rounded-lg border border-line bg-surface"><EmptyState title="Chưa có hoạt động" /></div> : (
    <ol className="divide-y divide-line rounded-lg border border-line bg-surface">
      {activity.map((a) => <li key={a.id} className="flex gap-3 px-4 py-2.5 text-sm"><Meta>{fmtDateTime(a.at)}</Meta><span>{a.text}</span></li>)}
    </ol>
  )
}

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
function Settings({ p }: { p: Project }) {
  const { updateProject } = useWS()
  const up = (patch: Partial<Project>) => updateProject(p.id, patch)
  const cs = (patch: Partial<CaseStudy>) => updateProject(p.id, { caseStudy: { ...p.caseStudy, ...patch } })
  const ListField = ({ label, k }: { label: string; k: 'objectives' | 'decisions' | 'features' | 'lessons' | 'future' }) => (
    <Field label={label} hint="Mỗi dòng một mục"><Textarea rows={3} defaultValue={p.caseStudy[k].join('\n')} onBlur={(e) => cs({ [k]: lines(e.target.value) })} /></Field>
  )
  return (
    <div className="grid gap-6">
      <section className="rounded-lg border border-line bg-surface p-4">
        <h2 className="mb-3 text-sm font-semibold">Thông tin chung</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tên"><Input value={p.name} onChange={(e) => up({ name: e.target.value })} /></Field>
          <Field label="Vai trò"><Input value={p.role} onChange={(e) => up({ role: e.target.value })} /></Field>
          <Field label="Mô tả ngắn" className="sm:col-span-2"><Input value={p.summary} onChange={(e) => up({ summary: e.target.value })} /></Field>
          <Field label="Mục tiêu hiện tại" className="sm:col-span-2"><Input value={p.objective} onChange={(e) => up({ objective: e.target.value })} /></Field>
          <Field label="Trạng thái"><Select value={p.status} onChange={(e) => up({ status: e.target.value as ProjectStatus })}>{(Object.keys(projectStatusLabel) as ProjectStatus[]).map((s) => <option key={s} value={s}>{projectStatusLabel[s]}</option>)}</Select></Field>
          <Field label="Loại"><Select value={p.kind} onChange={(e) => up({ kind: e.target.value as ProjectKind })}><option value="personal">Cá nhân</option><option value="coursework">Môn học</option><option value="team">Nhóm</option><option value="research">Nghiên cứu</option></Select></Field>
          <Field label="Stack" hint="Phân cách bằng dấu phẩy"><Input defaultValue={p.stack.join(', ')} onBlur={(e) => up({ stack: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></Field>
          <Field label="Tags" hint="Phân cách bằng dấu phẩy"><Input defaultValue={p.tags.join(', ')} onBlur={(e) => up({ tags: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} /></Field>
          <Field label="Repository URL"><Input value={p.repo ?? ''} onChange={(e) => up({ repo: e.target.value || undefined })} placeholder="https://github.com/…" /></Field>
          <Field label="Live demo URL"><Input value={p.demo ?? ''} onChange={(e) => up({ demo: e.target.value || undefined })} placeholder="https://…" /></Field>
        </div>
      </section>
      <section className="rounded-lg border border-line bg-surface p-4">
        <h2 className="text-sm font-semibold">Hiển thị công khai</h2>
        <p className="mb-3 text-xs text-fg-2">Chỉ case study được công khai. Tasks, tài liệu nội bộ, ghi chú riêng và hoạt động không bao giờ xuất hiện ở view nhà tuyển dụng.</p>
        <div className="flex flex-wrap gap-2">
          {(['public', 'draft', 'private'] as Visibility[]).map((v) => (
            <button key={v} onClick={() => up({ visibility: v })} aria-pressed={p.visibility === v} className={cn('h-9 rounded-md border px-3 text-sm', p.visibility === v ? 'border-primary bg-primary-soft text-primary' : 'border-line hover:border-line-strong')}>
              {v === 'public' ? 'Công khai' : v === 'draft' ? 'Nháp' : 'Riêng tư'}
            </button>
          ))}
          {p.visibility === 'public' && <Badge tone="ok">Đang hiện ở /projects/{p.id}</Badge>}
        </div>
      </section>
      <section className="rounded-lg border border-line bg-surface p-4">
        <h2 className="mb-3 text-sm font-semibold">Case study</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Vấn đề"><Textarea rows={3} defaultValue={p.caseStudy.problem} onBlur={(e) => cs({ problem: e.target.value })} /></Field>
          <Field label="Động lực"><Textarea rows={3} defaultValue={p.caseStudy.motivation} onBlur={(e) => cs({ motivation: e.target.value })} /></Field>
          <Field label="Kiến trúc" className="sm:col-span-2"><Textarea rows={3} defaultValue={p.caseStudy.architecture} onBlur={(e) => cs({ architecture: e.target.value })} /></Field>
          <ListField label="Mục tiêu" k="objectives" /><ListField label="Quyết định thiết kế" k="decisions" />
          <ListField label="Tính năng" k="features" /><ListField label="Bài học" k="lessons" />
          <ListField label="Hướng phát triển" k="future" />
        </div>
        <p className="mt-3 text-2xs text-fg-3">Các ô nhiều dòng lưu khi rời khỏi ô.</p>
      </section>
    </div>
  )
}
