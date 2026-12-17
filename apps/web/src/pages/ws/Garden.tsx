import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ChevronRight, Eye, FilePlus2, Folder, FolderOpen, MoreHorizontal, Network, PanelRight, PencilLine, Pin, PinOff, Search, Star, Trash2 } from 'lucide-react'
import { useWS } from '@/store/ws'
import { useUI } from '@/store/ui'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Breadcrumbs, Button, ButtonLink, EmptyState, IconButton, Input, Menu, Meta, Segmented, Select, Tag, VisibilityBadge, useConfirm } from '@/components/ui'
import { MarkdownEditor } from '@/components/MarkdownEditor'
import { Markdown, extractHeadings, extractWikilinks, plainExcerpt } from '@/lib/md'
import { noteFolders } from '@/data/seed'
import { fmtDate, wordCount } from '@/lib/format'
import type { Note, Visibility } from '@/data/types'
import { cn } from '@/lib/cn'

function Tree({ activeId, q, setQ, tag, setTag }: { activeId?: string; q: string; setQ: (s: string) => void; tag: string | null; setTag: (t: string | null) => void }) {
  const notes = useWS((s) => s.notes)
  const createNote = useWS((s) => s.createNote)
  const nav = useNavigate()
  const folders = useMemo(() => [...new Set([...noteFolders, ...notes.map((n) => n.folder)])], [notes])
  const active = notes.find((n) => n.id === activeId)
  const [open, setOpen] = useState<string[]>(() => (active ? [active.folder] : ['Spring Security', 'React']))
  const tags = useMemo(() => [...new Set(notes.flatMap((n) => n.tags))].sort(), [notes])
  const pinned = notes.filter((n) => n.pinned)

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-line p-2">
        <div className="relative flex-1">
          <Search size={13} className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-3" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm toàn văn" className="h-8 pl-7" aria-label="Tìm trong Garden" />
        </div>
        <IconButton label="Ghi chú mới" onClick={() => nav(`/w/garden/${createNote('Ghi chú mới', active?.folder ?? 'Uncategorized')}?edit=1`)}><FilePlus2 size={15} /></IconButton>
      </div>
      <div className="scroll-y min-h-0 flex-1 p-1.5 text-sm">
        <Link to="/w/garden" className={cn('flex h-7 items-center gap-2 rounded-md px-2', !activeId && !tag ? 'bg-surface-2 font-medium' : 'text-fg-2 hover:bg-surface-2')}>Tất cả ghi chú<span className="ml-auto font-mono text-2xs text-fg-3">{notes.length}</span></Link>
        <Link to="/w/garden/graph" className="flex h-7 items-center gap-2 rounded-md px-2 text-fg-2 hover:bg-surface-2"><Network size={13} />Knowledge graph</Link>
        {pinned.length > 0 && <>
          <p className="mt-2 px-2 pb-1 text-2xs font-medium text-fg-3">Đã ghim</p>
          {pinned.map((n) => <Link key={n.id} to={`/w/garden/${n.id}`} className={cn('flex h-7 items-center gap-2 rounded-md px-2', n.id === activeId ? 'bg-primary-soft text-primary' : 'text-fg hover:bg-surface-2')}><Star size={12} className="shrink-0 text-warn" /><span className="truncate">{n.title}</span></Link>)}
        </>}
        <p className="mt-2 px-2 pb-1 text-2xs font-medium text-fg-3">Thư mục</p>
        {folders.map((f) => {
          const items = notes.filter((n) => n.folder === f)
          const isOpen = open.includes(f)
          return (
            <div key={f}>
              <button onClick={() => setOpen(isOpen ? open.filter((x) => x !== f) : [...open, f])} aria-expanded={isOpen} className="flex h-7 w-full items-center gap-1.5 rounded-md px-1.5 text-left text-fg-2 hover:bg-surface-2 hover:text-fg">
                <ChevronRight size={12} className={cn('shrink-0 transition-transform duration-150', isOpen && 'rotate-90')} />
                {isOpen ? <FolderOpen size={14} className="shrink-0" /> : <Folder size={14} className="shrink-0" />}
                <span className="flex-1 truncate">{f}</span><span className="font-mono text-2xs text-fg-3">{items.length || ''}</span>
              </button>
              {isOpen && items.map((n) => (
                <Link key={n.id} to={`/w/garden/${n.id}`} className={cn('ml-[22px] flex h-7 items-center gap-1.5 rounded-md border-l border-line pl-3 pr-2', n.id === activeId ? 'bg-primary-soft font-medium text-primary' : 'text-fg hover:bg-surface-2')}>
                  <span className="truncate">{n.title}</span>{n.visibility !== 'public' && <span className={cn('ml-auto size-1.5 shrink-0 rounded-full', n.visibility === 'draft' ? 'bg-warn' : 'bg-fg-3')} title={n.visibility} />}
                </Link>
              ))}
              {isOpen && items.length === 0 && <p className="ml-[22px] border-l border-line py-1 pl-3 text-2xs text-fg-3">Trống</p>}
            </div>
          )
        })}
        <p className="mt-3 px-2 pb-1 text-2xs font-medium text-fg-3">Tags</p>
        <div className="flex flex-wrap gap-1 px-2 pb-3">
          {tags.map((t) => <button key={t} onClick={() => setTag(tag === t ? null : t)} aria-pressed={tag === t} className={cn('h-5 rounded border px-1.5 font-mono text-2xs', tag === t ? 'border-primary/40 bg-primary-soft text-primary' : 'border-line text-fg-2 hover:border-line-strong')}>#{t}</button>)}
        </div>
      </div>
    </div>
  )
}

export default function Garden() {
  const { id } = useParams()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const nav = useNavigate()
  return (
    <div className="flex h-full min-h-[calc(100dvh-56px)]">
      <aside className="hidden w-[260px] shrink-0 border-r border-line bg-surface md:block" aria-label="Cây kiến thức">
        <Tree activeId={id} q={q} setQ={(s) => { setQ(s); if (id) nav('/w/garden') }} tag={tag} setTag={(t) => { setTag(t); if (id) nav('/w/garden') }} />
      </aside>
      <div className="min-w-0 flex-1">{id ? <NoteView key={id} id={id} /> : <NoteIndex q={q} setQ={setQ} tag={tag} setTag={setTag} />}</div>
    </div>
  )
}

function NoteIndex({ q, setQ, tag, setTag }: { q: string; setQ: (s: string) => void; tag: string | null; setTag: (t: string | null) => void }) {
  usePageTitle('Garden')
  const notes = useWS((s) => s.notes)
  const [vis, setVis] = useState<'all' | Visibility>('all')
  const [sort, setSort] = useState<'updated' | 'title'>('updated')
  const shown = notes
    .filter((n) => (!q || (n.title + ' ' + n.body + ' ' + n.tags.join(' ')).toLowerCase().includes(q.toLowerCase())) && (!tag || n.tags.includes(tag)) && (vis === 'all' || n.visibility === vis))
    .sort((a, b) => (sort === 'title' ? a.title.localeCompare(b.title) : b.updated.localeCompare(a.updated)))
  return (
    <div>
      <header className="border-b border-line bg-surface px-4 pt-3 sm:px-6">
        <Breadcrumbs items={[{ label: 'Workspace', to: '/w' }, { label: 'Garden' }]} />
        <div className="flex flex-wrap items-center gap-2 py-3">
          <h1 className="flex-1 text-xl font-semibold">Garden</h1>
          <div className="relative w-full sm:hidden"><Search size={13} className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-fg-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm toàn văn" className="h-8 pl-7" /></div>
          <Select value={vis} onChange={(e) => setVis(e.target.value as typeof vis)} className="h-8 w-auto" aria-label="Lọc hiển thị"><option value="all">Mọi trạng thái</option><option value="public">Công khai</option><option value="draft">Nháp</option><option value="private">Riêng tư</option></Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-8 w-auto" aria-label="Sắp xếp"><option value="updated">Mới cập nhật</option><option value="title">Tên A–Z</option></Select>
          <ButtonLink to="/w/garden/graph" icon={<Network size={14} />} size="md">Graph</ButtonLink>
        </div>
        {(q || tag) && <div className="flex items-center gap-2 pb-3 text-xs text-fg-2">{shown.length} kết quả{q && <> cho “{q}”</>}{tag && <button onClick={() => setTag(null)}><Badge tone="primary">#{tag} ✕</Badge></button>}</div>}
      </header>
      {shown.length === 0 ? <EmptyState title="Không có ghi chú phù hợp" body="Thử từ khoá khác, hoặc tạo ghi chú mới từ nút + ở cây thư mục." /> : (
        <ul className="divide-y divide-line">
          {shown.map((n) => (
            <li key={n.id}>
              <Link to={`/w/garden/${n.id}`} className="grid gap-1 px-4 py-3 hover:bg-surface sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6 sm:px-6">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">{n.pinned && <Star size={12} className="text-warn" />}<span className="truncate text-sm font-medium">{n.title}</span></div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-fg-2">{plainExcerpt(n.body, 180) || 'Trống'}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1"><span className="text-2xs text-fg-3">{n.folder}</span>{n.tags.map((t) => <Tag key={t}>#{t}</Tag>)}</div>
                </div>
                <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1"><VisibilityBadge v={n.visibility} /><Meta>{fmtDate(n.updated)}</Meta></div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function NoteView({ id }: { id: string }) {
  const n = useWS((s) => s.notes.find((x) => x.id === id))
  const notes = useWS((s) => s.notes)
  const projects = useWS((s) => s.projects)
  const { updateNote, deleteNote, createNote } = useWS()
  const { togglePin, pinned } = useUI()
  const [params, setParams] = useSearchParams()
  const [mode, setMode] = useState<'read' | 'edit'>(params.get('edit') ? 'edit' : 'read')
  const [side, setSide] = useState(true)
  const nav = useNavigate()
  const confirm = useConfirm()
  usePageTitle(n?.title ?? 'Garden')
  if (!n) return <EmptyState title="Ghi chú không tồn tại" body="Có thể nó đã bị xoá hoặc liên kết [[...]] trỏ tới ghi chú chưa tạo." action={<ButtonLink to="/w/garden">Về Garden</ButtonLink>} />

  const resolve = (slug: string) => { const x = notes.find((y) => y.id === slug); return x ? { to: `/w/garden/${x.id}`, title: x.title } : null }
  const headings = extractHeadings(n.body)
  const outgoing = extractWikilinks(n.body)
  const backlinks = notes.filter((x) => x.id !== n.id && extractWikilinks(x.body).includes(n.id))
  const related = notes.filter((x) => x.id !== n.id && !backlinks.includes(x) && !outgoing.includes(x.id) && x.tags.some((t) => n.tags.includes(t))).slice(0, 4)
  const linkedProjects = projects.filter((p) => n.projects.includes(p.id))
  const sidePinned = pinned.some((p) => p.path === `/w/garden/${n.id}`)

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-11 flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-1.5 sm:px-6">
          <Breadcrumbs items={[{ label: 'Garden', to: '/w/garden' }, { label: n.folder }, { label: n.title }]} />
          <div className="ml-auto flex items-center gap-1">
            <Segmented label="Chế độ" value={mode} onChange={(m) => { setMode(m); if (params.get('edit')) setParams({}, { replace: true }) }} options={[{ key: 'read', label: 'Đọc', icon: <Eye size={13} /> }, { key: 'edit', label: 'Sửa', icon: <PencilLine size={13} /> }]} />
            <Select value={n.visibility} onChange={(e) => updateNote(n.id, { visibility: e.target.value as Visibility })} className="h-8 w-auto" aria-label="Hiển thị"><option value="public">Công khai</option><option value="draft">Nháp</option><option value="private">Riêng tư</option></Select>
            <IconButton label={n.pinned ? 'Bỏ ghim' : 'Ghim'} active={n.pinned} onClick={() => updateNote(n.id, { pinned: !n.pinned })}>{n.pinned ? <PinOff size={15} /> : <Pin size={15} />}</IconButton>
            <IconButton label={side ? 'Ẩn panel ngữ cảnh' : 'Hiện panel ngữ cảnh'} active={side} onClick={() => setSide(!side)} className="hidden xl:grid"><PanelRight size={15} /></IconButton>
            <Menu trigger={(t) => <IconButton label="Thao tác khác" onClick={t}><MoreHorizontal size={15} /></IconButton>} items={[
              { label: sidePinned ? 'Bỏ khỏi thanh bên' : 'Thêm vào thanh bên', icon: <Star size={14} />, onSelect: () => togglePin(`/w/garden/${n.id}`, n.title) },
              { label: 'Xem bản công khai', icon: <Eye size={14} />, disabled: n.visibility !== 'public', onSelect: () => nav(`/knowledge/${n.id}`) },
              'sep',
              { label: 'Xoá ghi chú', icon: <Trash2 size={14} />, danger: true, onSelect: () => confirm.ask('Xoá ghi chú?', `“${n.title}” sẽ bị xoá khỏi workspace. Các liên kết [[${n.id}]] sẽ thành liên kết hỏng.`, 'Xoá', () => { deleteNote(n.id); nav('/w/garden') }) },
            ]} />
          </div>
        </div>
        <div className="scroll-y min-h-0 flex-1">
          {mode === 'edit' ? (
            <div className="flex h-full flex-col gap-3 p-4 sm:p-6">
              <div className="grid gap-2 sm:grid-cols-[1fr_200px_1fr]">
                <Input value={n.title} onChange={(e) => updateNote(n.id, { title: e.target.value })} className="text-md font-semibold" aria-label="Tiêu đề" />
                <Select value={n.folder} onChange={(e) => updateNote(n.id, { folder: e.target.value })} aria-label="Thư mục">{[...new Set([...noteFolders, n.folder])].map((f) => <option key={f}>{f}</option>)}</Select>
                <Input defaultValue={n.tags.join(', ')} onBlur={(e) => updateNote(n.id, { tags: e.target.value.split(',').map((x) => x.trim().replace(/^#/, '')).filter(Boolean) })} placeholder="tags, cách nhau bằng dấu phẩy" aria-label="Tags" />
              </div>
              <MarkdownEditor value={n.body} onChange={(body) => updateNote(n.id, { body })} className="flex-1" minHeight={460} />
              <p className="text-2xs text-fg-3">Tự lưu khi gõ · cú pháp: ## tiêu đề, ```code```, &gt; [!tip] callout, | bảng |, [[id-ghi-chu]]</p>
            </div>
          ) : (
            <article className="mx-auto max-w-[780px] px-4 py-6 sm:px-8 sm:py-8">
              <h1 className="text-2xl leading-tight font-semibold tracking-[-0.015em]">{n.title}</h1>
              <div className="mt-2 mb-6 flex flex-wrap items-center gap-2 text-xs text-fg-2">
                <VisibilityBadge v={n.visibility} /><span>{n.folder}</span><Meta>cập nhật {fmtDate(n.updated)} · {wordCount(n.body)} từ</Meta>
                {n.tags.map((t) => <Tag key={t}>#{t}</Tag>)}
              </div>
              {n.body.trim() ? <Markdown src={n.body} resolve={resolve} /> : <EmptyState title="Ghi chú trống" action={<Button onClick={() => setMode('edit')}>Bắt đầu viết</Button>} />}
            </article>
          )}
        </div>
      </div>
      {side && (
        <aside className="scroll-y hidden w-[280px] shrink-0 border-l border-line bg-surface xl:block" aria-label="Ngữ cảnh ghi chú">
          <SideSection title="Mục lục">
            {headings.length ? headings.map((h) => <button key={h.id} onClick={() => document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="block w-full truncate py-1 text-left text-xs text-fg-2 hover:text-fg" style={{ paddingLeft: (h.level - 1) * 10 }}>{h.text}</button>) : <p className="text-xs text-fg-3">Không có tiêu đề.</p>}
          </SideSection>
          <SideSection title={`Backlinks · ${backlinks.length}`}>
            {backlinks.length ? backlinks.map((b) => <Link key={b.id} to={`/w/garden/${b.id}`} className="block py-1 text-xs text-fg hover:text-primary">{b.title}</Link>) : <p className="text-xs text-fg-3">Chưa có ghi chú nào trỏ tới đây.</p>}
          </SideSection>
          <SideSection title={`Liên kết đi · ${outgoing.length}`}>
            {outgoing.map((slug) => { const r = resolve(slug); return r ? <Link key={slug} to={r.to} className="block py-1 text-xs hover:text-primary">{r.title}</Link> : (
              <button key={slug} onClick={() => { const nid = createNote(slug.replace(/-/g, ' '), n.folder); nav(`/w/garden/${nid}?edit=1`) }} className="flex w-full items-center gap-1 py-1 text-left text-xs text-danger hover:underline" title="Tạo ghi chú này">{slug} <span className="text-2xs text-fg-3">· tạo</span></button>
            ) })}
            {outgoing.length === 0 && <p className="text-xs text-fg-3">Dùng [[id]] để liên kết.</p>}
          </SideSection>
          {related.length > 0 && <SideSection title="Cùng tag">{related.map((r) => <Link key={r.id} to={`/w/garden/${r.id}`} className="block py-1 text-xs hover:text-primary">{r.title}</Link>)}</SideSection>}
          <SideSection title="Dự án">
            {linkedProjects.map((p) => <Link key={p.id} to={`/w/projects/${p.id}`} className="block py-1 text-xs hover:text-primary">{p.name}</Link>)}
            <Select value="" onChange={(e) => e.target.value && updateNote(n.id, { projects: [...n.projects, e.target.value] })} className="mt-1 h-7 text-xs" aria-label="Liên kết dự án">
              <option value="">+ Liên kết dự án</option>{projects.filter((p) => !n.projects.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </SideSection>
          <SideSection title="Thông tin">
            <dl className="grid grid-cols-[80px_1fr] gap-y-1.5 text-xs"><dt className="text-fg-3">ID</dt><dd className="truncate font-mono">{n.id}</dd><dt className="text-fg-3">Tạo</dt><dd className="font-mono">{fmtDate(n.created)}</dd><dt className="text-fg-3">Sửa</dt><dd className="font-mono">{fmtDate(n.updated)}</dd><dt className="text-fg-3">Lịch sử</dt><dd className="text-fg-3">Chưa lưu phiên bản (cần backend)</dd></dl>
          </SideSection>
        </aside>
      )}
      {confirm.node}
    </div>
  )
}

function SideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="border-b border-line p-3"><h2 className="mb-1.5 text-2xs font-semibold text-fg-3">{title}</h2>{children}</section>
}

export type { Note }
