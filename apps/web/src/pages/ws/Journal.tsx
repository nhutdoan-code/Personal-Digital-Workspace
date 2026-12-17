import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { CalendarDays, ChevronLeft, ChevronRight, Eye, List, Maximize2, Minimize2, PencilLine, Plus, Trash2, Type } from 'lucide-react'
import { useWS } from '@/store/ws'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Button, EmptyState, Field, IconButton, Input, Meta, PageHeader, Segmented, Select, Tabs, Tag, Toolbar, VisibilityBadge, useConfirm } from '@/components/ui'
import { MarkdownEditor } from '@/components/MarkdownEditor'
import { Markdown, plainExcerpt } from '@/lib/md'
import { fmtDate, fmtLong, wordCount } from '@/lib/format'
import type { Entry, EntryType, Visibility } from '@/data/types'
import { cn } from '@/lib/cn'
import NotFoundWs from './NotFoundWs'

export const entryTypeLabel: Record<EntryType, string> = { daily: 'Nhật ký ngày', reflection: 'Suy ngẫm', essay: 'Bài luận', learning: 'Ghi chép học', devlog: 'Devlog', story: 'Câu chuyện', personal: 'Cá nhân' }

export function JournalIndex() {
  usePageTitle('Nhật ký')
  const { entries, createEntry } = useWS()
  const nav = useNavigate()
  const [view, setView] = useState<'timeline' | 'calendar'>('timeline')
  const [tab, setTab] = useState<'all' | 'draft' | 'public' | 'private'>('all')
  const [type, setType] = useState<'all' | EntryType>('all')
  const shown = entries.filter((e) => (tab === 'all' || e.visibility === tab) && (type === 'all' || e.type === type)).sort((a, b) => b.date.localeCompare(a.date))
  const byMonth = shown.reduce<Record<string, Entry[]>>((acc, e) => { (acc[e.date.slice(0, 7)] ??= []).push(e); return acc }, {})

  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Nhật ký' }]} title="Nhật ký" impl="done" meta={<span>{entries.length} bài · {entries.filter((e) => e.visibility === 'draft').length} nháp</span>}
        actions={<Button variant="primary" icon={<Plus size={15} />} onClick={() => nav(`/w/journal/${createEntry('Bài viết mới', 'daily')}?edit=1`)}>Viết mới</Button>}>
        <Tabs value={tab} onChange={setTab} tabs={[{ key: 'all', label: 'Tất cả', count: entries.length }, { key: 'draft', label: 'Nháp', count: entries.filter((e) => e.visibility === 'draft').length }, { key: 'public', label: 'Công khai', count: entries.filter((e) => e.visibility === 'public').length }, { key: 'private', label: 'Riêng tư', count: entries.filter((e) => e.visibility === 'private').length }]} />
      </PageHeader>
      <Toolbar>
        <Select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="h-8 w-auto" aria-label="Loại bài"><option value="all">Mọi loại</option>{(Object.keys(entryTypeLabel) as EntryType[]).map((t) => <option key={t} value={t}>{entryTypeLabel[t]}</option>)}</Select>
        <div className="ml-auto"><Segmented label="Kiểu xem" value={view} onChange={setView} options={[{ key: 'timeline', label: 'Timeline', icon: <List size={14} /> }, { key: 'calendar', label: 'Lịch', icon: <CalendarDays size={14} /> }]} /></div>
      </Toolbar>
      <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6">
        {view === 'calendar' ? <Calendar entries={shown} /> : shown.length === 0 ? <EmptyState title="Chưa có bài nào ở đây" /> : (
          <div className="space-y-6">
            {Object.entries(byMonth).map(([m, list]) => (
              <section key={m}>
                <h2 className="mb-2 font-mono text-xs text-fg-3">{m.slice(5)}/{m.slice(0, 4)}</h2>
                <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
                  {list.map((e) => (
                    <li key={e.id}>
                      <Link to={`/w/journal/${e.id}`} className="grid gap-1 px-4 py-3 hover:bg-surface-2 sm:grid-cols-[72px_minmax(0,1fr)_auto] sm:gap-4">
                        <Meta>{fmtDate(e.date).slice(0, 5)}</Meta>
                        <div className="min-w-0"><p className="text-sm font-medium">{e.title}</p><p className="truncate text-xs text-fg-2">{plainExcerpt(e.body, 140) || 'Trống'}</p></div>
                        <div className="flex items-center gap-2"><span className="text-2xs text-fg-3">{entryTypeLabel[e.type]}</span><VisibilityBadge v={e.visibility} /></div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

function Calendar({ entries }: { entries: Entry[] }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const days = useMemo(() => {
    const start = new Date(cursor); start.setDate(1 - ((cursor.getDay() + 6) % 7))
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d })
  }, [cursor])
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const todayKey = key(new Date())
  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="flex h-11 items-center gap-2 border-b border-line px-3">
        <IconButton label="Tháng trước" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft size={16} /></IconButton>
        <p className="w-36 text-center text-sm font-semibold">Tháng {cursor.getMonth() + 1}, {cursor.getFullYear()}</p>
        <IconButton label="Tháng sau" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight size={16} /></IconButton>
      </div>
      <div className="grid grid-cols-7 border-b border-line text-center text-2xs text-fg-3">{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => <div key={d} className="py-1.5">{d}</div>)}</div>
      <div className="grid grid-cols-7">
        {days.map((d) => {
          const list = entries.filter((e) => e.date === key(d))
          return (
            <div key={+d} className={cn('min-h-[72px] border-r border-b border-line p-1 text-xs sm:min-h-[92px] [&:nth-child(7n)]:border-r-0', d.getMonth() !== cursor.getMonth() && 'bg-surface-2/50 text-fg-3')}>
              <span className={cn('inline-grid size-5 place-items-center rounded font-mono text-2xs', key(d) === todayKey && 'bg-primary text-on-primary')}>{d.getDate()}</span>
              {list.map((e) => <Link key={e.id} to={`/w/journal/${e.id}`} className="mt-0.5 block truncate rounded bg-primary-soft px-1 text-2xs text-primary hover:underline" title={e.title}>{e.title}</Link>)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function JournalEntry() {
  const { id } = useParams()
  const e = useWS((s) => s.entries.find((x) => x.id === id))
  const { projects, updateEntry, deleteEntry } = useWS()
  const notes = useWS((s) => s.notes)
  const [params, setParams] = useSearchParams()
  const [mode, setMode] = useState<'read' | 'edit'>(params.get('edit') ? 'edit' : 'read')
  const [size, setSize] = useState<'s' | 'm' | 'l'>('m')
  const [focus, setFocus] = useState(false)
  const nav = useNavigate()
  const confirm = useConfirm()
  usePageTitle(e?.title ?? 'Nhật ký')
  if (!e) return <NotFoundWs what="Không tìm thấy bài viết." />
  const up = (p: Partial<Entry>) => updateEntry(e.id, p)
  const resolve = (slug: string) => { const n = notes.find((x) => x.id === slug); return n ? { to: `/w/garden/${n.id}`, title: n.title } : null }
  const proj = projects.find((p) => p.id === e.project)

  if (focus) return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-surface">
      <div className="flex h-11 items-center gap-2 px-4 text-xs text-fg-3"><span className="flex-1 truncate">{e.title}</span><Meta>{wordCount(e.body)} từ · tự lưu</Meta><Button size="sm" icon={<Minimize2 size={13} />} onClick={() => setFocus(false)}>Thoát (Esc)</Button></div>
      <textarea autoFocus value={e.body} onChange={(x) => up({ body: x.target.value })} onKeyDown={(x) => x.key === 'Escape' && setFocus(false)} aria-label="Nội dung"
        className="mx-auto w-full max-w-[720px] flex-1 resize-none bg-transparent px-6 py-8 text-[17px] leading-[1.8] text-fg outline-none" placeholder="Viết…" />
    </div>
  )

  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Nhật ký', to: '/w/journal' }, { label: e.title }]}
        title={e.title} meta={<><VisibilityBadge v={e.visibility} /><span>{entryTypeLabel[e.type]}</span><Meta>{fmtLong(e.date)} · {wordCount(e.body)} từ</Meta>{proj && <Link to={`/w/projects/${proj.id}`} className="text-xs text-info hover:underline">{proj.name}</Link>}</>}
        actions={<>
          <Segmented label="Chế độ" value={mode} onChange={(m) => { setMode(m); if (params.get('edit')) setParams({}, { replace: true }) }} options={[{ key: 'read', label: 'Đọc', icon: <Eye size={13} /> }, { key: 'edit', label: 'Sửa', icon: <PencilLine size={13} /> }]} />
          <IconButton label="Chế độ tập trung" onClick={() => setFocus(true)}><Maximize2 size={15} /></IconButton>
          <IconButton label="Xoá bài" onClick={() => confirm.ask('Xoá bài viết?', `“${e.title}” sẽ bị xoá vĩnh viễn khỏi trình duyệt này.`, 'Xoá', () => { deleteEntry(e.id); nav('/w/journal') })}><Trash2 size={15} /></IconButton>
        </>} />
      {mode === 'edit' ? (
        <div className="grid gap-4 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="flex flex-col gap-3">
            <Input value={e.title} onChange={(x) => up({ title: x.target.value })} className="text-md font-semibold" aria-label="Tiêu đề" />
            <MarkdownEditor value={e.body} onChange={(body) => up({ body })} initialMode="edit" minHeight={480} />
          </div>
          <aside className="grid content-start gap-3 rounded-lg border border-line bg-surface p-3">
            <Field label="Ngày"><Input type="date" value={e.date} onChange={(x) => up({ date: x.target.value })} /></Field>
            <Field label="Loại"><Select value={e.type} onChange={(x) => up({ type: x.target.value as EntryType })}>{(Object.keys(entryTypeLabel) as EntryType[]).map((t) => <option key={t} value={t}>{entryTypeLabel[t]}</option>)}</Select></Field>
            <Field label="Hiển thị"><Select value={e.visibility} onChange={(x) => up({ visibility: x.target.value as Visibility })}><option value="draft">Nháp</option><option value="public">Công khai</option><option value="private">Riêng tư</option></Select></Field>
            <Field label="Dự án liên quan"><Select value={e.project ?? ''} onChange={(x) => up({ project: x.target.value || undefined })}><option value="">Không</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
            <Field label="Tags" hint="Phân cách bằng dấu phẩy"><Input defaultValue={e.tags.join(', ')} onBlur={(x) => up({ tags: x.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></Field>
          </aside>
        </div>
      ) : (
        <div>
          <div className="flex justify-end gap-1 px-4 pt-3 sm:px-6">
            <span className="flex items-center gap-1 text-2xs text-fg-3"><Type size={12} />Cỡ chữ</span>
            <Segmented label="Cỡ chữ" value={size} onChange={setSize} options={[{ key: 's', label: 'Nhỏ' }, { key: 'm', label: 'Vừa' }, { key: 'l', label: 'Lớn' }]} />
          </div>
          <article className="mx-auto max-w-[740px] px-4 pb-12 sm:px-8">
            {e.body.trim() ? <div className={cn(size === 's' && '[&_.md]:text-[14px]', size === 'l' && '[&_.md]:text-[17px]')}><Markdown src={e.body} resolve={resolve} /></div> : <EmptyState title="Bài viết trống" action={<Button onClick={() => setMode('edit')}>Bắt đầu viết</Button>} />}
            {e.tags.length > 0 && <div className="mt-8 flex flex-wrap gap-1 border-t border-line pt-4">{e.tags.map((t) => <Tag key={t}>#{t}</Tag>)}</div>}
          </article>
        </div>
      )}
      {confirm.node}
    </>
  )
}
