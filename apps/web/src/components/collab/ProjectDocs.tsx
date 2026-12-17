import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { BookOpen, Download, FilePlus2, FolderUp, GitBranch, Search, Trash2, Upload } from 'lucide-react'
import type { DocPage, Project } from '@/data/types'
import { MarkdownEditor } from '@/components/MarkdownEditor'
import { Markdown, extractHeadings } from '@/lib/md'
import { Badge, Button, EmptyState, IconButton, Input, useConfirm } from '@/components/ui'
import { download } from '@/lib/download'
import { uid } from '@/lib/storage'
import { fmtDateTime } from '@/lib/format'
import { slugify } from '@/lib/md'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

/**
 * Docs hub of one project (v0.3.1): the README plus any number of pages (guides, conventions,
 * diagrams). The owner edits; collaborators read. Everything lives inside the project, so a
 * collaborator finds every document of the work they were invited to in one place.
 */
const README = 'readme'

type Tpl = { key: string; vi: string; en: string; title: string; body: string }
const templates: Tpl[] = [
  { key: 'blank', vi: 'Trang trống', en: 'Blank page', title: 'Trang mới', body: '' },
  { key: 'diagram', vi: 'Sơ đồ (Mermaid)', en: 'Diagram (Mermaid)', title: 'Sơ đồ', body: '## Sơ đồ\n\n```mermaid\nflowchart LR\n  A[Bước 1] --> B[Bước 2]\n```\n' },
  { key: 'setup', vi: 'Khung hướng dẫn cài đặt', en: 'Setup guide outline', title: 'Hướng dẫn cài đặt', body: '## Yêu cầu\n\n## Cài đặt\n\n## Chạy thử\n\n## Lỗi thường gặp\n' },
  { key: 'rules', vi: 'Khung quy ước làm việc', en: 'Working rules outline', title: 'Quy ước làm việc', body: '## Nhánh và commit\n\n## Đặt tên\n\n## Review\n' },
]

export function ProjectDocs({ p, editable, onChange }: {
  p: Project
  editable: boolean
  onChange?: (patch: Partial<Pick<Project, 'docs' | 'pages'>>) => void
}) {
  const t = useT()
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const confirm = useConfirm()
  const [note, setNote] = useState('')
  const fileIn = useRef<HTMLInputElement>(null)
  const dirIn = useRef<HTMLInputElement>(null)
  const pages = p.pages ?? []
  const all: DocPage[] = useMemo(() => [{ id: README, title: 'README', body: p.docs ?? '', updated: p.updated }, ...pages], [p.docs, p.updated, pages])
  const shown = q.trim() ? all.filter((d) => (d.title + '\n' + d.body).toLowerCase().includes(q.trim().toLowerCase())) : all
  const cur = all.find((d) => d.id === sp.get('doc')) ?? all[0]
  const open = (id: string) => { const n = new URLSearchParams(sp); if (id === README) n.delete('doc'); else n.set('doc', id); setSp(n, { replace: true }) }
  const heads = extractHeadings(cur.body)

  const setPage = (id: string, patch: Partial<DocPage>) => {
    if (id === README) { if (patch.body !== undefined) onChange?.({ docs: patch.body }); return }
    onChange?.({ pages: pages.map((d) => (d.id === id ? { ...d, ...patch, updated: new Date().toISOString() } : d)) })
  }
  const add = (tpl: Tpl) => {
    const d: DocPage = { id: uid('doc'), title: tpl.title, body: tpl.body, updated: new Date().toISOString() }
    onChange?.({ pages: [...pages, d] }); setAdding(false); open(d.id)
  }
  /**
   * Imports Markdown files or a whole folder (e.g. the repo's README.md and docs/): a top-level README
   * becomes the README page, every other file a page titled by its path. Same title = updated in place.
   */
  const importFiles = async (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => /\.(md|markdown|mdx|txt)$/i.test(f.name) && !/(^|\/)node_modules\//.test(f.webkitRelativePath))
    if (!files.length) { setNote(t('Không có file .md hoặc .txt nào.', 'No .md or .txt file found.')); return }
    const strip = (path: string) => { const parts = path.split('/'); return (parts.length > 1 ? parts.slice(1) : parts).join('/') }
    let readme: string | undefined
    const next = [...pages]
    let added = 0, updated = 0
    for (const f of files.sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name))) {
      if (f.size > 400_000) continue
      const body = (await f.text()).replace(/\r\n/g, '\n')
      const rel = f.webkitRelativePath ? strip(f.webkitRelativePath) : f.name
      if (/^readme\.(md|markdown)$/i.test(rel)) { readme = body; continue }
      const title = rel.replace(/\.(md|markdown|mdx|txt)$/i, '').slice(0, 120)
      const at = next.findIndex((d) => d.title === title)
      const page: DocPage = { id: at >= 0 ? next[at].id : uid('doc'), title, body, updated: new Date().toISOString() }
      if (at >= 0) { next[at] = page; updated++ } else { next.push(page); added++ }
    }
    const size = JSON.stringify(next).length + (readme ?? p.docs ?? '').length
    if (size > 900_000) { setNote(t('Tài liệu quá lớn cho một project (tối đa khoảng 900 KB chữ). Hãy nhập ít file hơn.', 'Too much text for one project (about 900 KB max). Import fewer files.')); return }
    onChange?.({ pages: next, ...(readme !== undefined ? { docs: readme } : {}) })
    setNote(t(`Đã nhập: ${added} trang mới, ${updated} trang cập nhật${readme !== undefined ? ', README' : ''}.`, `Imported: ${added} new, ${updated} updated${readme !== undefined ? ', README' : ''}.`))
  }
  const remove = (d: DocPage) => confirm.ask(t('Xoá trang tài liệu?', 'Delete this doc page?'), t(`Trang “${d.title}” sẽ bị xoá khỏi project.`, `“${d.title}” will be removed from the project.`), t('Xoá', 'Delete'), () => {
    onChange?.({ pages: pages.filter((x) => x.id !== d.id) }); open(README)
  })

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <nav aria-label={t('Trang tài liệu', 'Doc pages')} className="min-w-0 rounded-lg border border-line bg-surface p-2 lg:sticky lg:top-4">
        <label className="relative mb-2 block">
          <Search size={13} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-3" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tìm trong tài liệu…', 'Search docs…')} aria-label={t('Tìm trong tài liệu', 'Search docs')} className="h-8 pl-7 text-xs" />
        </label>
        <ul className="scroll-x flex gap-1 lg:grid lg:gap-0.5">
          {shown.map((d) => (
            <li key={d.id} className="shrink-0 lg:shrink"><button type="button" onClick={() => open(d.id)} aria-current={cur.id === d.id ? 'page' : undefined}
              className={cn('flex min-h-8 w-full items-center gap-2 whitespace-nowrap rounded-md px-2 py-1 text-left text-sm lg:whitespace-normal', cur.id === d.id ? 'bg-primary-soft text-primary' : 'text-fg-2 hover:bg-surface-2')}>
              {d.body.includes('```mermaid') ? <GitBranch size={13} className="shrink-0" /> : <BookOpen size={13} className="shrink-0" />}
              <span className="min-w-0 max-w-[220px] flex-1 truncate lg:max-w-none">{d.title || t('(không tên)', '(untitled)')}</span>
            </button></li>
          ))}
          {shown.length === 0 && <li className="px-2 py-1 text-xs text-fg-3">{t('Không thấy trang nào.', 'No matching page.')}</li>}
        </ul>
        {editable && (adding ? (
          <div className="mt-2 grid gap-1 border-t border-line pt-2">
            {templates.map((x) => <button key={x.key} type="button" onClick={() => add(x)} className="rounded-md px-2 py-1 text-left text-xs text-fg-2 hover:bg-surface-2">{t(x.vi, x.en)}</button>)}
            <button type="button" onClick={() => setAdding(false)} className="px-2 py-1 text-left text-2xs text-fg-3 hover:text-fg">{t('Huỷ', 'Cancel')}</button>
          </div>
        ) : <div className="mt-2 grid gap-1">
          <Button size="sm" className="w-full" icon={<FilePlus2 size={13} />} onClick={() => setAdding(true)}>{t('Trang mới', 'New page')}</Button>
          <div className="grid grid-cols-2 gap-1">
            <Button size="sm" icon={<Upload size={13} />} onClick={() => fileIn.current?.click()} title={t('Nhập một hay nhiều file .md', 'Import .md files')}>{t('File .md', '.md files')}</Button>
            <Button size="sm" icon={<FolderUp size={13} />} onClick={() => dirIn.current?.click()} title={t('Nhập cả thư mục, ví dụ docs/ của repo', 'Import a whole folder, e.g. the repo docs/')}>{t('Thư mục', 'Folder')}</Button>
          </div>
          <input ref={fileIn} type="file" multiple accept=".md,.markdown,.mdx,.txt" className="hidden" onChange={(e) => { void importFiles(e.target.files); e.target.value = '' }} />
          <input ref={dirIn} type="file" multiple className="hidden" {...{ webkitdirectory: '' }} onChange={(e) => { void importFiles(e.target.files); e.target.value = '' }} />
          {note && <p role="status" className="px-1 text-2xs text-info">{note}</p>}
        </div>)}
        <p className="mt-2 hidden px-2 text-2xs text-fg-3 lg:block">{t('Vẽ sơ đồ bằng khối ```mermaid trong trang.', 'Draw diagrams with a ```mermaid block.')}</p>
      </nav>

      <article className="min-w-0 rounded-lg border border-line bg-surface">
        <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          {editable && cur.id !== README
            ? <Input value={cur.title} onChange={(e) => setPage(cur.id, { title: e.target.value.slice(0, 120) })} aria-label={t('Tên trang', 'Page title')} className="h-8 max-w-[420px] flex-1 font-medium" />
            : <h2 className="flex-1 text-md font-semibold">{cur.title}</h2>}
          {!editable && <Badge>{t('chỉ xem', 'read-only')}</Badge>}
          <span className="font-mono text-2xs text-fg-3">{fmtDateTime(cur.updated)}</span>
          <IconButton label={t('Tải file .md', 'Download .md')} onClick={() => download(`${slugify(cur.title) || 'doc'}.md`, cur.body, 'text/markdown;charset=utf-8')}><Download size={14} /></IconButton>
          {editable && cur.id !== README && <IconButton label={t('Xoá trang', 'Delete page')} onClick={() => remove(cur)}><Trash2 size={14} /></IconButton>}
        </header>
        {editable ? (
          <div className="p-3"><MarkdownEditor key={cur.id} value={cur.body} onChange={(body) => setPage(cur.id, { body })} minHeight={520} /></div>
        ) : cur.body.trim() ? (
          <div className="grid gap-6 p-4 sm:p-6 xl:grid-cols-[minmax(0,1fr)_220px]">
            <Markdown src={cur.body} className="md min-w-0 text-sm" />
            {heads.length > 2 && (
              <aside className="hidden xl:block"><p className="mb-1.5 text-2xs font-medium text-fg-3">{t('Mục lục', 'Contents')}</p>
                <ul className="grid gap-1 text-xs">{heads.map((h) => <li key={h.id} style={{ paddingLeft: (h.level - 1) * 10 }}><a href={`#${h.id}`} className="text-fg-2 hover:text-primary">{h.text}</a></li>)}</ul>
              </aside>
            )}
          </div>
        ) : <EmptyState icon={<BookOpen size={26} />} title={t('Trang này chưa có nội dung', 'This page is empty')} />}
      </article>
      {confirm.node}
    </div>
  )
}
