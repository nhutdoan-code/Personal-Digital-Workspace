import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ChevronDown, Code2, Copy, FileText, PanelLeft, PenTool, StickyNote, X, NotebookTabs } from 'lucide-react'
import { useWS } from '@/store/ws'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, EmptyState, IconButton, ImplBadge, Input, Menu, Modal, Field, Select, useConfirm } from '@/components/ui'
import { MarkdownEditor } from '@/components/MarkdownEditor'
import { Whiteboard } from '@/components/Whiteboard'
import { highlight } from '@/lib/md'
import { download } from '@/lib/download'
import { fmtDateTime, wordCount } from '@/lib/format'
import type { StudioFile, StudioKind } from '@/data/types'
import { cn } from '@/lib/cn'

const kindIcon: Record<StudioKind, typeof FileText> = { markdown: FileText, code: Code2, note: StickyNote, board: PenTool, scratch: NotebookTabs }
const kindLabel: Record<StudioKind, string> = { markdown: 'Tài liệu', code: 'Code', note: 'Ghi chú nhanh', board: 'Whiteboard', scratch: 'Scratchpad' }
const langs = ['typescript', 'javascript', 'java', 'python', 'sql', 'html', 'css', 'json', 'bash']
const ext: Record<string, string> = { typescript: 'ts', javascript: 'js', java: 'java', python: 'py', sql: 'sql', html: 'html', css: 'css', json: 'json', bash: 'sh' }

export default function Studio() {
  usePageTitle('Studio')
  const { files, createFile, updateFile, deleteFile } = useWS()
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState<string[]>(() => files.slice(0, 2).map((f) => f.id))
  const [active, setActive] = useState<string | undefined>(files[0]?.id)
  const [explorer, setExplorer] = useState(true)
  const [creating, setCreating] = useState<StudioKind | null>(null)
  const [newName, setNewName] = useState('')
  const [status, setStatus] = useState('')
  const confirm = useConfirm()
  const file = files.find((f) => f.id === active)

  useEffect(() => {
    const id = params.get('file')
    if (id && files.some((f) => f.id === id)) { setOpen((o) => (o.includes(id) ? o : [...o, id])); setActive(id); setParams({}, { replace: true }) }
  }, [params, files, setParams])

  const openFile = (id: string) => { setOpen((o) => (o.includes(id) ? o : [...o, id])); setActive(id) }
  const close = (id: string) => { const rest = open.filter((x) => x !== id); setOpen(rest); if (active === id) setActive(rest.at(-1)) }
  const create = () => {
    if (!creating) return
    const defaults: Record<StudioKind, string> = { markdown: 'tai-lieu.md', code: 'snippet.ts', note: 'ghi-chu', board: 'so-do.board', scratch: 'scratch' }
    const id = createFile(newName.trim() || defaults[creating], creating, creating === 'code' ? 'typescript' : undefined)
    openFile(id); setCreating(null); setNewName('')
  }
  const exportFile = (f: StudioFile, as: 'md' | 'txt' | 'html' | 'src' | 'png') => {
    let ok = true
    if (as === 'png') { const b = atob(f.content.split(',')[1] ?? ''); const arr = Uint8Array.from(b, (c) => c.charCodeAt(0)); ok = download(f.name.replace(/\.\w+$/, '') + '.png', new Blob([arr], { type: 'image/png' })) }
    else if (as === 'html') ok = download(f.name.replace(/\.\w+$/, '') + '.html', `<!doctype html><meta charset="utf-8"><pre>${f.content.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!)}</pre>`, 'text/html')
    else ok = download(as === 'src' ? f.name : f.name.replace(/\.\w+$/, '') + '.' + as, f.content)
    setStatus(ok ? 'Đã xuất file' : 'Trình duyệt chặn tải file trong khung này')
  }
  const words = useMemo(() => (file && file.kind !== 'board' ? wordCount(file.content) : 0), [file])

  const menuBtn = (label: string) => (t: () => void) => <button onClick={t} className="flex h-7 items-center gap-1 rounded px-2 text-xs text-fg-2 hover:bg-surface-2 hover:text-fg">{label}<ChevronDown size={11} /></button>

  return (
    <div className="flex h-[calc(100dvh-56px)] flex-col max-md:h-[calc(100dvh-112px)]">
      <div className="flex h-10 shrink-0 items-center gap-0.5 border-b border-line bg-surface px-2">
        <IconButton label={explorer ? 'Ẩn explorer' : 'Hiện explorer'} active={explorer} onClick={() => setExplorer(!explorer)}><PanelLeft size={15} /></IconButton>
        <Menu align="left" trigger={menuBtn('File')} items={[
          ...(Object.keys(kindLabel) as StudioKind[]).map((k) => ({ label: `Mới: ${kindLabel[k]}`, onSelect: () => setCreating(k) })), 'sep' as const,
          { label: 'Đóng tab', disabled: !file, onSelect: () => file && close(file.id) },
          { label: 'Xoá file', danger: true, disabled: !file, onSelect: () => file && confirm.ask('Xoá file?', `${file.name} sẽ bị xoá.`, 'Xoá', () => { close(file.id); deleteFile(file.id) }) },
        ]} />
        <Menu align="left" trigger={menuBtn('Sửa')} items={[
          { label: 'Hoàn tác (Ctrl Z)', onSelect: () => document.execCommand('undo') },
          { label: 'Làm lại (Ctrl Y)', onSelect: () => document.execCommand('redo') },
          { label: 'Chép toàn bộ', disabled: !file, onSelect: async () => { try { await navigator.clipboard.writeText(file!.content); setStatus('Đã chép') } catch { setStatus('Không chép được') } } },
        ]} />
        <Menu align="left" trigger={menuBtn('Xem')} items={[{ label: explorer ? 'Ẩn explorer' : 'Hiện explorer', onSelect: () => setExplorer(!explorer) }]} />
        <Menu align="left" trigger={menuBtn('Xuất')} items={file ? (file.kind === 'board' ? [{ label: 'PNG', onSelect: () => exportFile(file, 'png') }] : [
          { label: 'Markdown (.md)', onSelect: () => exportFile(file, 'md') }, { label: 'Văn bản (.txt)', onSelect: () => exportFile(file, 'txt') },
          { label: 'HTML (.html)', onSelect: () => exportFile(file, 'html') }, ...(file.kind === 'code' ? [{ label: `Mã nguồn (${file.name})`, onSelect: () => exportFile(file, 'src') }] : []),
          { label: 'DOCX / PDF (chưa có)', disabled: true, onSelect: () => {} },
        ]) : [{ label: 'Chưa mở file', disabled: true, onSelect: () => {} }]} />
        <Menu align="left" trigger={menuBtn('Công cụ')} items={[{ label: 'AI hỗ trợ code (chưa kết nối)', disabled: true, onSelect: () => {} }]} />
        <span className="ml-auto"><ImplBadge s="partial" title="Chưa có Monaco, AI, split nhiều editor." /></span>
      </div>
      <div className="flex min-h-0 flex-1">
        {explorer && (
          <aside className="scroll-y hidden w-[220px] shrink-0 border-r border-line bg-surface md:block" aria-label="Explorer">
            {(Object.keys(kindLabel) as StudioKind[]).map((k) => {
              const list = files.filter((f) => f.kind === k)
              if (!list.length) return null
              const I = kindIcon[k]
              return (
                <div key={k} className="p-1.5">
                  <p className="px-2 py-1 text-2xs font-medium text-fg-3">{kindLabel[k]}</p>
                  {list.map((f) => (
                    <button key={f.id} onClick={() => openFile(f.id)} className={cn('flex h-7 w-full items-center gap-2 rounded px-2 text-left font-mono text-xs', f.id === active ? 'bg-primary-soft text-primary' : 'text-fg-2 hover:bg-surface-2 hover:text-fg')}>
                      <I size={13} className="shrink-0" /><span className="truncate">{f.name}</span>
                    </button>
                  ))}
                </div>
              )
            })}
          </aside>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="scroll-x flex h-9 shrink-0 border-b border-line bg-surface-2">
            {open.map((id) => { const f = files.find((x) => x.id === id); if (!f) return null; const I = kindIcon[f.kind]; return (
              <div key={id} className={cn('group flex shrink-0 items-center gap-1.5 border-r border-line pr-1 pl-3 font-mono text-xs', id === active ? 'bg-surface text-fg' : 'text-fg-2')}>
                <button onClick={() => setActive(id)} className="flex h-full items-center gap-1.5"><I size={12} />{f.name}</button>
                <button onClick={() => close(id)} aria-label={`Đóng ${f.name}`} className="grid size-5 place-items-center rounded opacity-60 hover:bg-surface-2 hover:opacity-100"><X size={11} /></button>
              </div>
            ) })}
          </div>
          <div className="min-h-0 flex-1">
            {!file ? <EmptyState title="Chưa mở file nào" body="Chọn file ở Explorer hoặc tạo file mới từ menu File." action={<Button onClick={() => setCreating('markdown')}>Tài liệu mới</Button>} /> :
              file.kind === 'markdown' ? <div className="h-full p-3"><MarkdownEditor key={file.id} value={file.content} onChange={(content) => updateFile(file.id, { content })} className="h-full" minHeight={0} /></div> :
              file.kind === 'code' ? <CodeEditor key={file.id} f={file} onChange={(p) => updateFile(file.id, p)} /> :
              file.kind === 'board' ? <Whiteboard key={file.id} value={file.content} onChange={(content) => updateFile(file.id, { content })} /> :
              <textarea key={file.id} value={file.content} onChange={(e) => updateFile(file.id, { content: e.target.value })} aria-label={file.name} placeholder={file.kind === 'scratch' ? 'Nháp tạm…' : 'Ghi nhanh…'}
                className={cn('h-full w-full resize-none bg-surface p-5 text-fg outline-none', file.kind === 'scratch' ? 'font-mono text-[13px]' : 'text-[15px] leading-relaxed')} />}
          </div>
          <footer className="flex h-7 shrink-0 items-center gap-4 border-t border-line bg-surface px-3 font-mono text-2xs text-fg-3">
            {file && <><span>{kindLabel[file.kind]}</span>{file.lang && <span>{file.lang}</span>}{file.kind !== 'board' && <span>{file.content.split('\n').length} dòng · {words} từ</span>}<span>đã lưu {fmtDateTime(file.updated)}</span></>}
            {status && <Badge tone="info">{status}</Badge>}
          </footer>
        </div>
      </div>
      <Modal open={!!creating} onClose={() => setCreating(null)} title={`Mới: ${creating ? kindLabel[creating] : ''}`} footer={<><Button onClick={() => setCreating(null)}>Huỷ</Button><Button variant="primary" onClick={create}>Tạo</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); create() }}><Field label="Tên file"><Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Để trống để dùng tên mặc định" /></Field></form>
      </Modal>
      {confirm.node}
    </div>
  )
}

function CodeEditor({ f, onChange }: { f: StudioFile; onChange: (p: Partial<StudioFile>) => void }) {
  const [copied, setCopied] = useState(false)
  const lines = f.content.split('\n').length
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
        <Select value={f.lang ?? 'typescript'} onChange={(e) => onChange({ lang: e.target.value, name: f.name.replace(/\.\w+$/, '') + '.' + ext[e.target.value] })} className="h-7 w-auto font-mono text-xs" aria-label="Ngôn ngữ">{langs.map((l) => <option key={l}>{l}</option>)}</Select>
        <Button size="sm" icon={<Copy size={12} />} onClick={async () => { try { await navigator.clipboard.writeText(f.content); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* blocked */ } }}>{copied ? 'Đã chép' : 'Chép'}</Button>
        <span className="ml-auto text-2xs text-fg-3">Tab chèn 2 dấu cách</span>
      </div>
      <div className="scroll-y relative min-h-0 flex-1 bg-[#0f1412] font-mono text-[13px] leading-[1.65]">
        <div className="flex min-h-full">
          <pre aria-hidden className="shrink-0 border-r border-white/10 px-3 py-3 text-right text-[#5d6b62] select-none">{Array.from({ length: lines }, (_, i) => i + 1).join('\n')}</pre>
          <div className="relative min-w-0 flex-1">
            <pre aria-hidden className="pointer-events-none absolute inset-0 m-0 overflow-hidden px-4 py-3 whitespace-pre text-[#dbe5dd]">{highlight(f.content)}{'\n'}</pre>
            <textarea value={f.content} spellCheck={false} aria-label={f.name} onChange={(e) => onChange({ content: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Tab') { e.preventDefault(); const el = e.currentTarget, s = el.selectionStart; onChange({ content: f.content.slice(0, s) + '  ' + f.content.slice(el.selectionEnd) }); requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2)) } }}
              className="relative block h-full min-h-full w-full resize-none overflow-hidden bg-transparent px-4 py-3 whitespace-pre text-transparent caret-[#dbe5dd] outline-none selection:bg-white/20" style={{ height: `${lines * 21.5 + 24}px` }} />
          </div>
        </div>
      </div>
    </div>
  )
}
