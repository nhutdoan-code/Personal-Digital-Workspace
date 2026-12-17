import { useEffect, useMemo, useRef, useState } from 'react'
import { toggleThemeFrom } from '@/lib/themeReveal'
import { useNavigate } from 'react-router'
import { ArrowRight, BookMarked, Bot, Briefcase, Eye, FileCode2, FolderGit2, Moon, NotebookPen, Plus, Search } from 'lucide-react'
import { useUI } from '@/store/ui'
import { usePublic, useWS } from '@/store/ws'
import { allNavItems, publicNav, navLabel } from './nav'
import { Kbd } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useT } from '@/i18n'

type Cmd = { id: string; group: string; label: string; sub?: string; icon: typeof Search; run: () => void; text?: string }

/** Ctrl/Cmd+K. Workspace mode searches everything; public mode only public content. */
export function CommandPalette({ mode }: { mode: 'ws' | 'public' }) {
  const open = useUI((s) => s.paletteOpen)
  const setPalette = useUI((s) => s.setPalette)
  const ui = useUI()
  const ws = useWS()
  const pub = usePublic()
  const nav = useNavigate()
  const t = useT()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(!useUI.getState().paletteOpen) }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [setPalette])
  useEffect(() => { if (open) { setQ(''); setActive(0); setTimeout(() => input.current?.focus(), 0) } }, [open])

  const cmds = useMemo<Cmd[]>(() => {
    const go = (to: string) => () => nav(to)
    if (mode === 'public') {
      return [
        ...publicNav.map((n) => ({ id: 'n' + n.to, group: t('Trang', 'Pages'), label: navLabel(n), icon: ArrowRight, run: go(n.to) })),
        ...pub.projects.map((p) => ({ id: 'p' + p.id, group: t('Dự án', 'Projects'), label: p.name, sub: p.summary, icon: FolderGit2, run: go(`/projects/${p.id}`), text: p.stack.join(' ') })),
      ]
    }
    const newNote = () => { const id = ws.createNote(t('Ghi chú mới', 'New note'), 'Uncategorized'); nav(`/w/garden/${id}?edit=1`) }
    const newEntry = () => { const id = ws.createEntry(t('Bài viết mới', 'New entry'), 'daily'); nav(`/w/journal/${id}?edit=1`) }
    return [
      { id: 'a-note', group: t('Hành động', 'Actions'), label: t('Tạo ghi chú mới', 'New note'), icon: Plus, run: newNote },
      { id: 'a-entry', group: t('Hành động', 'Actions'), label: t('Viết nhật ký mới', 'New journal entry'), icon: Plus, run: newEntry },
      { id: 'a-project', group: t('Hành động', 'Actions'), label: t('Tạo dự án mới', 'New project'), icon: Plus, run: go('/w/projects?new=1') },
      { id: 'a-ai', group: t('Hành động', 'Actions'), label: t('Mở/đóng AI panel', 'Toggle AI panel'), sub: 'Ctrl J', icon: Bot, run: () => ui.togglePanel('ai') },
      { id: 'a-theme', group: t('Hành động', 'Actions'), label: t('Đổi giao diện sáng/tối', 'Toggle light/dark theme'), icon: Moon, run: () => toggleThemeFrom(null) },
      { id: 'a-public', group: t('Hành động', 'Actions'), label: t('Xem trang công khai', 'View public site'), icon: Eye, run: go('/') },
      ...allNavItems.map((n) => ({ id: 'n' + n.key, group: t('Đi tới', 'Go to'), label: navLabel(n), sub: n.shortcut, icon: n.icon, run: go(n.to) })),
      ...ws.projects.map((p) => ({ id: 'p' + p.id, group: t('Dự án', 'Projects'), label: p.name, sub: p.summary, icon: FolderGit2, run: go(`/w/projects/${p.id}`), text: p.stack.join(' ') + p.tasks.map((x) => x.title).join(' ') })),
      ...ws.notes.map((n) => ({ id: 'k' + n.id, group: 'Garden', label: n.title, sub: n.folder, icon: NotebookPen, run: go(`/w/garden/${n.id}`), text: n.body + n.tags.join(' ') })),
      ...ws.entries.map((e) => ({ id: 'e' + e.id, group: t('Nhật ký', 'Journal'), label: e.title, sub: e.date, icon: BookMarked, run: go(`/w/journal/${e.id}`), text: e.body })),
      ...ws.files.map((f) => ({ id: 'f' + f.id, group: 'Studio', label: f.name, icon: FileCode2, run: go(`/w/studio?file=${f.id}`), text: f.content })),
      ...ws.jobs.map((j) => ({ id: 'j' + j.id, group: 'Career', label: `${j.position} — ${j.company}`, icon: Briefcase, run: go('/w/career?tab=jobs') })),
    ]
  }, [mode, ws, pub, nav, ui, t])

  const results = useMemo(() => {
    const n = q.trim().toLowerCase()
    if (!n) return cmds.filter((c) => c.group === t('Hành động', 'Actions') || c.group === t('Đi tới', 'Go to') || c.group === t('Trang', 'Pages')).slice(0, 14)
    return cmds
      .map((c) => ({ c, score: c.label.toLowerCase().includes(n) ? 2 : (c.sub ?? '').toLowerCase().includes(n) ? 1.5 : (c.text ?? '').toLowerCase().includes(n) ? 1 : 0 }))
      .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 30).map((x) => x.c)
  }, [q, cmds])

  useEffect(() => { listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' }) }, [active])

  if (!open) return null
  const run = (c?: Cmd) => { if (!c) return; setPalette(false); c.run() }
  let lastGroup = ''

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/40 px-3 pt-[12vh]" onMouseDown={() => setPalette(false)}>
      <div role="dialog" aria-label="Command palette" className="anim-in w-full max-w-[620px] overflow-hidden rounded-xl border border-line bg-elevated" style={{ boxShadow: 'var(--shadow)' }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex h-12 items-center gap-2 border-b border-line px-3">
          <Search size={16} className="text-fg-3" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0) }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
              else if (e.key === 'Enter') run(results[active])
              else if (e.key === 'Escape') setPalette(false)
            }}
            placeholder={mode === 'ws' ? t('Tìm dự án, ghi chú, file, lệnh…', 'Search projects, notes, files, commands…') : t('Tìm trang, dự án, công nghệ…', 'Search pages, projects, tech…')}
            className="h-full flex-1 bg-transparent text-[16px] outline-none placeholder:text-fg-3 sm:text-md" aria-label={t('Tìm kiếm', 'Search')} />
          <Kbd>Esc</Kbd>
        </div>
        <ul ref={listRef} className="scroll-y max-h-[56vh] p-1.5" role="listbox">
          {results.length === 0 && <li className="px-3 py-10 text-center text-sm text-fg-2">{t('Không có kết quả cho', 'No results for')} “{q}”.</li>}
          {results.map((c, i) => {
            const head = c.group !== lastGroup ? (lastGroup = c.group) : null
            return (
              <li key={c.id}>
                {head && <p className="px-2 pt-2 pb-1 text-2xs font-medium text-fg-3">{head}</p>}
                <button data-idx={i} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={() => run(c)}
                  className={cn('flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm', i === active && 'bg-surface-2')}>
                  <c.icon size={15} className="shrink-0 text-fg-3" />
                  <span className="truncate">{c.label}</span>
                  {c.sub && <span className="ml-auto max-w-[40%] shrink-0 truncate font-mono text-2xs text-fg-3">{c.sub}</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="flex items-center gap-3 border-t border-line px-3 py-2 text-2xs text-fg-3">
          <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> {t('chọn', 'select')}</span><span className="flex items-center gap-1"><Kbd>Enter</Kbd> {t('mở', 'open')}</span>
          {mode === 'ws' && <span className="ml-auto">{t('Tìm toàn văn trong ghi chú, nhật ký và file Studio', 'Full-text search across notes, journal and Studio files')}</span>}
        </div>
      </div>
    </div>
  )
}
