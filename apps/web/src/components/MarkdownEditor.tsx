import { useRef, useState } from 'react'
import { Bold, Code, Columns2, Eye, Heading2, Italic, Link2, List, PencilLine } from 'lucide-react'
import { Markdown } from '@/lib/md'
import { IconButton, Segmented } from '@/components/ui'
import { wordCount } from '@/lib/format'
import { cn } from '@/lib/cn'
import { useWS } from '@/store/ws'

type Mode = 'edit' | 'split' | 'preview'

/** Markdown editor with toolbar, edit/split/preview modes, Ctrl+B/I shortcuts and wikilink resolution. Saves on every change. */
export function MarkdownEditor({ value, onChange, initialMode = 'split', minHeight = 420, className, placeholder }: {
  value: string; onChange: (v: string) => void; initialMode?: Mode; minHeight?: number; className?: string; placeholder?: string
}) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const ta = useRef<HTMLTextAreaElement>(null)
  const notes = useWS((s) => s.notes)
  const resolve = (slug: string) => { const n = notes.find((x) => x.id === slug); return n ? { to: `/w/garden/${n.id}`, title: n.title } : null }

  const wrap = (before: string, after = before, ph = 'văn bản') => {
    const el = ta.current; if (!el) return
    const { selectionStart: s, selectionEnd: e } = el
    const sel = value.slice(s, e) || ph
    const next = value.slice(0, s) + before + sel + after + value.slice(e)
    onChange(next)
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length) })
  }
  const linePrefix = (p: string) => {
    const el = ta.current; if (!el) return
    const s = value.lastIndexOf('\n', el.selectionStart - 1) + 1
    onChange(value.slice(0, s) + p + value.slice(s))
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(el.selectionStart + p.length, el.selectionStart + p.length) })
  }

  return (
    <div className={cn('flex flex-col overflow-hidden rounded-lg border border-line bg-surface', className)}>
      <div className="flex h-10 shrink-0 items-center gap-0.5 border-b border-line px-1.5">
        {mode !== 'preview' && <>
          <IconButton label="Tiêu đề (##)" onClick={() => linePrefix('## ')}><Heading2 size={15} /></IconButton>
          <IconButton label="Đậm (Ctrl B)" onClick={() => wrap('**')}><Bold size={15} /></IconButton>
          <IconButton label="Nghiêng (Ctrl I)" onClick={() => wrap('*')}><Italic size={15} /></IconButton>
          <IconButton label="Danh sách" onClick={() => linePrefix('- ')}><List size={15} /></IconButton>
          <IconButton label="Code" onClick={() => wrap('`')}><Code size={15} /></IconButton>
          <IconButton label="Liên kết ghi chú [[...]]" onClick={() => wrap('[[', ']]', 'ten-ghi-chu')}><Link2 size={15} /></IconButton>
        </>}
        <span className="ml-auto mr-2 hidden font-mono text-2xs text-fg-3 sm:inline">{wordCount(value)} từ</span>
        <Segmented label="Chế độ soạn thảo" value={mode} onChange={setMode} options={[
          { key: 'edit', label: 'Soạn', icon: <PencilLine size={13} /> }, { key: 'split', label: 'Chia đôi', icon: <Columns2 size={13} /> }, { key: 'preview', label: 'Xem', icon: <Eye size={13} /> },
        ]} />
      </div>
      <div className={cn('grid min-h-0 flex-1', mode === 'split' && 'md:grid-cols-2')} style={{ minHeight }}>
        {mode !== 'preview' && (
          <textarea ref={ta} value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} placeholder={placeholder ?? 'Viết Markdown… dùng [[ten-ghi-chu]] để liên kết'}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'b') { e.preventDefault(); wrap('**') }
              if ((e.ctrlKey || e.metaKey) && e.key === 'i') { e.preventDefault(); wrap('*') }
              if (e.key === 'Tab') { e.preventDefault(); wrap('  ', '', '') }
            }}
            aria-label="Nội dung Markdown"
            className={cn('scroll-y h-full w-full resize-none bg-surface p-4 font-mono text-[13px] leading-[1.7] text-fg outline-none', mode === 'split' && 'border-b border-line md:border-r md:border-b-0')} />
        )}
        {mode !== 'edit' && (
          <div className="scroll-y h-full p-5">{value.trim() ? <Markdown src={value} resolve={resolve} /> : <p className="text-sm text-fg-3">Chưa có nội dung.</p>}</div>
        )}
      </div>
    </div>
  )
}
