import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ArrowUpDown, CalendarRange, Columns3, ExternalLink, FolderGit2, LayoutGrid, List, Plus, Search } from 'lucide-react'
import { useWS } from '@/store/ws'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, EmptyState, Field, Input, Meta, Modal, PageHeader, Progress, ProjectStatusBadge, Segmented, Select, Tag, Toolbar, VisibilityBadge, projectStatusLabel } from '@/components/ui'
import { fmtDate } from '@/lib/format'
import type { Project, ProjectKind, ProjectStatus } from '@/data/types'
import { cn } from '@/lib/cn'
import { ServerBanner } from '@/components/collab/ServerBanner'

type View = 'list' | 'grid' | 'kanban' | 'timeline'
const kindLabel: Record<ProjectKind, string> = { personal: 'Cá nhân', coursework: 'Môn học', team: 'Nhóm', research: 'Nghiên cứu' }
const pct = (p: Project) => (p.tasks.length ? Math.round((p.tasks.filter((t) => t.status === 'done').length / p.tasks.length) * 100) : null)

export default function Projects() {
  usePageTitle('Dự án')
  const { projects, createProject, updateProject } = useWS()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const [view, setView] = useState<View>('list')
  const [status, setStatus] = useState<'all' | ProjectStatus>('all')
  const [kind, setKind] = useState<'all' | ProjectKind>('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<'updated' | 'name' | 'start'>('updated')
  const [newName, setNewName] = useState('')
  const [err, setErr] = useState('')
  const creating = params.get('new') === '1'

  const shown = useMemo(() => projects
    .filter((p) => (status === 'all' || p.status === status) && (kind === 'all' || p.kind === kind) && (!q || (p.name + p.summary + p.stack.join(' ') + p.tags.join(' ')).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'start' ? b.start.localeCompare(a.start) : b.updated.localeCompare(a.updated))), [projects, status, kind, q, sort])

  const counts = (s: ProjectStatus) => projects.filter((p) => p.status === s).length
  const create = () => {
    if (!newName.trim()) return setErr('Cần nhập tên dự án')
    const id = createProject(newName.trim()); setNewName(''); setErr(''); setParams({}); nav(`/w/projects/${id}?tab=settings`)
  }

  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Dự án' }]} title="Dự án" impl="done"
        meta={<><span>{projects.length} dự án</span><span>{counts('active')} đang làm</span><span>{counts('completed')} hoàn thành</span></>}
        actions={<Button variant="primary" icon={<Plus size={15} />} onClick={() => setParams({ new: '1' })}>Dự án mới</Button>} />
      <ServerBanner />
      <Toolbar>
        <div className="relative w-full sm:w-56">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-3" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Lọc theo tên, stack, tag" className="h-8 pl-8" aria-label="Lọc dự án" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="h-8 w-auto" aria-label="Trạng thái">
          <option value="all">Mọi trạng thái</option>{(Object.keys(projectStatusLabel) as ProjectStatus[]).map((s) => <option key={s} value={s}>{projectStatusLabel[s]} ({counts(s)})</option>)}
        </Select>
        <Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="h-8 w-auto" aria-label="Loại">
          <option value="all">Mọi loại</option>{(Object.keys(kindLabel) as ProjectKind[]).map((k) => <option key={k} value={k}>{kindLabel[k]}</option>)}
        </Select>
        <label className="flex items-center gap-1.5 text-xs text-fg-2"><ArrowUpDown size={13} />
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-8 w-auto" aria-label="Sắp xếp">
            <option value="updated">Cập nhật gần nhất</option><option value="start">Ngày bắt đầu</option><option value="name">Tên A–Z</option>
          </Select>
        </label>
        <div className="ml-auto"><Segmented label="Kiểu xem" value={view} onChange={setView} options={[
          { key: 'list', label: 'Danh sách', icon: <List size={14} /> }, { key: 'grid', label: 'Lưới', icon: <LayoutGrid size={14} /> },
          { key: 'kanban', label: 'Kanban', icon: <Columns3 size={14} /> }, { key: 'timeline', label: 'Timeline', icon: <CalendarRange size={14} /> },
        ]} /></div>
      </Toolbar>

      <div className="p-4 sm:p-6">
        {shown.length === 0 ? (
          <EmptyState icon={<FolderGit2 size={28} />} title="Không có dự án khớp bộ lọc" body="Thử bỏ bớt bộ lọc hoặc tạo dự án mới." action={<Button onClick={() => { setQ(''); setStatus('all'); setKind('all') }}>Xoá bộ lọc</Button>} />
        ) : view === 'list' ? (
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            <table className="w-full text-sm">
              <thead className="hidden border-b border-line bg-surface-2 text-left text-2xs text-fg-3 md:table-header-group">
                <tr><th className="px-4 py-2 font-medium">Dự án</th><th className="px-3 py-2 font-medium">Trạng thái</th><th className="hidden px-3 py-2 font-medium xl:table-cell">Stack</th><th className="px-3 py-2 font-medium">Tasks</th><th className="px-3 py-2 font-medium">Hiển thị</th><th className="px-3 py-2 font-medium">Cập nhật</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((p) => (
                  <tr key={p.id} className="grid gap-1.5 px-4 py-3 hover:bg-surface-2 md:table-row md:p-0">
                    <td className="md:px-4 md:py-2.5">
                      <Link to={`/w/projects/${p.id}`} className="font-medium hover:text-primary">{p.name}</Link>
                      <p className="max-w-[52ch] truncate text-xs text-fg-2">{p.summary || 'Chưa có mô tả'}</p>
                      <p className="mt-0.5 text-2xs text-fg-3">{kindLabel[p.kind]} · {p.role || 'chưa ghi vai trò'}</p>
                    </td>
                    <td className="md:px-3"><ProjectStatusBadge s={p.status} /></td>
                    <td className="hidden px-3 xl:table-cell"><div className="flex max-w-[260px] flex-wrap gap-1">{p.stack.slice(0, 4).map((s) => <Tag key={s}>{s}</Tag>)}</div></td>
                    <td className="w-40 md:px-3">{pct(p) !== null ? <Progress value={pct(p)!} /> : <Meta>—</Meta>}</td>
                    <td className="md:px-3"><VisibilityBadge v={p.visibility} /></td>
                    <td className="md:px-3"><Meta>{fmtDate(p.updated)}</Meta></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : view === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((p) => (
              <Link key={p.id} to={`/w/projects/${p.id}`} className="flex flex-col rounded-lg border border-line bg-surface p-4 transition-colors duration-150 hover:border-line-strong">
                <div className="flex items-start gap-2"><p className="flex-1 font-medium">{p.name}</p><ProjectStatusBadge s={p.status} /></div>
                <p className="mt-1 line-clamp-2 text-sm text-fg-2">{p.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1">{p.stack.slice(0, 5).map((s) => <Tag key={s}>{s}</Tag>)}</div>
                <div className="mt-auto flex items-center gap-3 border-t border-line pt-3 mt-4">
                  <VisibilityBadge v={p.visibility} />{p.repo && <span className="flex items-center gap-1 text-2xs text-info"><ExternalLink size={11} />repo</span>}
                  <Meta>{fmtDate(p.updated)}</Meta>
                </div>
              </Link>
            ))}
          </div>
        ) : view === 'kanban' ? (
          <div className="scroll-x grid auto-cols-[minmax(240px,1fr)] grid-flow-col gap-3 pb-2">
            {(['active', 'paused', 'completed', 'archived'] as ProjectStatus[]).map((s) => (
              <section key={s} className="flex min-h-[200px] flex-col rounded-lg border border-line bg-surface-2/60"
                onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData('text/plain'); if (id) updateProject(id, { status: s }) }}>
                <header className="flex h-9 items-center gap-2 px-3 text-xs font-medium"><ProjectStatusBadge s={s} /><span className="ml-auto font-mono text-fg-3">{shown.filter((p) => p.status === s).length}</span></header>
                <div className="flex flex-col gap-2 p-2">
                  {shown.filter((p) => p.status === s).map((p) => (
                    <Link key={p.id} to={`/w/projects/${p.id}`} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)} className="rounded-md border border-line bg-surface p-3 hover:border-line-strong">
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-fg-2">{p.summary}</p>
                      {pct(p) !== null && <div className="mt-2"><Progress value={pct(p)!} /></div>}
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <Timeline items={shown} />
        )}
        {view === 'kanban' && <p className="mt-2 text-2xs text-fg-3">Kéo thẻ sang cột khác để đổi trạng thái.</p>}
      </div>

      <Modal open={creating} onClose={() => setParams({})} title="Dự án mới" footer={<><Button onClick={() => setParams({})}>Huỷ</Button><Button variant="primary" onClick={create}>Tạo dự án</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); create() }}>
          <Field label="Tên dự án" error={err} hint="Dự án mới mặc định ở chế độ Riêng tư."><Input value={newName} onChange={(e) => { setNewName(e.target.value); setErr('') }} placeholder="Ví dụ: Zenith Books mobile" /></Field>
        </form>
      </Modal>
    </>
  )
}

/** Projects without a known start date are drawn as a marker at their last update. */
const startOf = (p: Project) => +new Date((p.start || p.updated).length === 7 ? `${p.start}-01` : p.start || p.updated)

function Timeline({ items }: { items: Project[] }) {
  const min = Math.min(...items.map(startOf))
  const max = Math.max(Date.now(), ...items.map((p) => +new Date(p.updated)))
  const span = max - min || 1
  const months: Date[] = []
  for (let d = new Date(new Date(min).getFullYear(), new Date(min).getMonth(), 1); +d <= max; d = new Date(d.getFullYear(), d.getMonth() + 3, 1)) months.push(d)
  return (
    <div className="scroll-x rounded-lg border border-line bg-surface">
      <div className="min-w-[720px]">
        <div className="relative ml-[200px] h-8 border-b border-line">
          {months.map((m) => <span key={+m} className="absolute top-2 font-mono text-2xs text-fg-3" style={{ left: `${((+m - min) / span) * 100}%` }}>{m.getMonth() + 1}/{m.getFullYear()}</span>)}
        </div>
        {items.map((p) => {
          const end = p.status === 'active' ? Date.now() : +new Date(p.updated)
          return (
            <div key={p.id} className="flex h-11 items-center border-b border-line last:border-0">
              <Link to={`/w/projects/${p.id}`} className="w-[200px] shrink-0 truncate px-4 text-sm hover:text-primary">{p.name}</Link>
              <div className="relative h-full flex-1">
                <div className={cn('absolute top-1/2 h-5 -translate-y-1/2 rounded', p.status === 'completed' ? 'bg-ok/70' : p.status === 'active' ? 'bg-warn/70' : 'bg-fg-3/40')}
                  style={{ left: `${((startOf(p) - min) / span) * 100}%`, width: p.start ? `max(6px, ${((end - startOf(p)) / span) * 100}%)` : '6px' }} title={p.start ? `${fmtDate(p.start)} → ${p.status === 'active' ? 'nay' : fmtDate(p.updated)}` : `Chưa rõ ngày bắt đầu · cập nhật ${fmtDate(p.updated)}`} />
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex gap-4 border-t border-line px-4 py-2 text-2xs text-fg-2"><span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-warn/70" />Đang làm (tới hôm nay)</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-ok/70" />Hoàn thành</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-fg-3/40" />Tạm dừng / lưu trữ</span><Badge>bắt đầu → cập nhật cuối</Badge></div>
    </div>
  )
}
