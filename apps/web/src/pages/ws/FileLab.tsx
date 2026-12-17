import { lazy, Suspense, useRef, useState } from 'react'
import { Download, FileImage, FileText, FileType2, Trash2, Upload } from 'lucide-react'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, EmptyState, Field, IconButton, ImplBadge, PageHeader, Select, type Impl } from '@/components/ui'
import { download, fmtBytes } from '@/lib/download'
import { cn } from '@/lib/cn'

// v0.3.0: tables and PDF live in the shared tool suite (also offered to collaborators)
const Suite = lazy(() => import('@/components/tools/Tools'))

type Tool = { key: string; group: 'Bảng & PDF' | 'PDF' | 'Word' | 'Ảnh' | 'Văn bản' | 'OCR'; label: string; accept: string; impl: Impl; why?: string }
const tools: Tool[] = [
  { key: 'suite', group: 'Bảng & PDF', label: 'Bảng dữ liệu, PDF (gộp, tách, ảnh → PDF)', accept: '.csv,.xlsx,.json,.pdf,image/*', impl: 'done' },
  { key: 'img-convert', group: 'Ảnh', label: 'Chuyển định dạng ảnh', accept: 'image/*', impl: 'done' },
  { key: 'img-resize', group: 'Ảnh', label: 'Đổi kích thước / nén ảnh', accept: 'image/*', impl: 'done' },
  { key: 'text-extract', group: 'Văn bản', label: 'TXT / MD / HTML → văn bản sạch', accept: '.txt,.md,.html,.htm,.json,.csv', impl: 'done' },
  { key: 'md-html', group: 'Văn bản', label: 'Markdown → HTML', accept: '.md,.txt', impl: 'done' },
  { key: 'pdf-word', group: 'PDF', label: 'PDF → Word', accept: '.pdf', impl: 'planned', why: 'Cần dịch vụ chuyển đổi phía server.' },
  { key: 'pdf-img', group: 'PDF', label: 'PDF → ảnh', accept: '.pdf', impl: 'planned', why: 'Cần pdf.js để render trang.' },
  { key: 'pdf-text', group: 'PDF', label: 'PDF → văn bản', accept: '.pdf', impl: 'planned', why: 'Cần pdf.js.' },
  { key: 'docx-pdf', group: 'Word', label: 'DOCX → PDF', accept: '.docx', impl: 'planned', why: 'Cần dịch vụ chuyển đổi phía server.' },
  { key: 'docx-txt', group: 'Word', label: 'DOCX → văn bản', accept: '.docx', impl: 'planned', why: 'Cần thư viện đọc DOCX (mammoth).' },
  { key: 'ocr', group: 'OCR', label: 'Ảnh / bản scan → văn bản (giữ cấu trúc)', accept: 'image/*,.pdf', impl: 'planned', why: 'Cần OCR engine (Tesseract WASM hoặc dịch vụ) — nặng, sẽ chạy trong Web Worker.' },
]

type Out = { name: string; blob: Blob; note: string }

export default function FileLab() {
  usePageTitle('File Lab')
  const [toolKey, setToolKey] = useState('img-convert')
  const [files, setFiles] = useState<File[]>([])
  const [outs, setOuts] = useState<Out[]>([])
  const [fmt, setFmt] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/webp')
  const [quality, setQuality] = useState(0.82)
  const [maxW, setMaxW] = useState(1600)
  const [busy, setBusy] = useState(0)
  const [preview, setPreview] = useState('')
  const [msg, setMsg] = useState('')
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const tool = tools.find((t) => t.key === toolKey)!
  const groups = [...new Set(tools.map((t) => t.group))]

  const accept = (list: FileList | null) => {
    if (!list) return
    const ok = [...list].filter((f) => tool.accept.split(',').some((a) => (a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.name.toLowerCase().endsWith(a))))
    if (ok.length < list.length) setMsg(`${list.length - ok.length} file không phù hợp với công cụ này đã bị bỏ qua.`)
    setFiles((f) => [...f, ...ok])
  }

  const run = async () => {
    setOuts([]); setPreview(''); setMsg('')
    const res: Out[] = []
    for (let i = 0; i < files.length; i++) {
      setBusy(Math.round((i / files.length) * 100))
      const f = files[i]
      try {
        if (tool.key.startsWith('img')) {
          const bmp = await createImageBitmap(f)
          const scale = tool.key === 'img-resize' ? Math.min(1, maxW / bmp.width) : 1
          const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
          const ctx = c.getContext('2d')!; if (fmt === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height) }
          ctx.drawImage(bmp, 0, 0, c.width, c.height)
          const blob: Blob = await new Promise((r, j) => c.toBlob((b) => (b ? r(b) : j(new Error('encode'))), fmt, quality))
          res.push({ name: f.name.replace(/\.\w+$/, '') + '.' + fmt.split('/')[1].replace('jpeg', 'jpg'), blob, note: `${bmp.width}×${bmp.height} → ${c.width}×${c.height} · ${fmtBytes(f.size)} → ${fmtBytes(blob.size)}` })
        } else {
          let text = await f.text()
          if (tool.key === 'text-extract') {
            if (/\.html?$/i.test(f.name)) text = new DOMParser().parseFromString(text, 'text/html').body.innerText
            text = text.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
            res.push({ name: f.name.replace(/\.\w+$/, '') + '.txt', blob: new Blob([text], { type: 'text/plain' }), note: `${text.length} ký tự` })
            if (i === 0) setPreview(text.slice(0, 4000))
          } else {
            const html = mdToHtml(text)
            res.push({ name: f.name.replace(/\.\w+$/, '') + '.html', blob: new Blob([html], { type: 'text/html' }), note: `${fmtBytes(html.length)}` })
            if (i === 0) setPreview(html.slice(0, 4000))
          }
        }
      } catch { res.push({ name: f.name, blob: new Blob(), note: 'Lỗi: không xử lý được file này' }) }
    }
    setBusy(100); setOuts(res); setTimeout(() => setBusy(0), 400)
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'File Lab' }]} title="File Lab" impl="partial" implNote="Ảnh, văn bản, bảng dữ liệu và gộp/tách PDF chạy trong trình duyệt. PDF → Word, DOCX, OCR chưa triển khai."
        meta={<span>Xử lý ngay trong trình duyệt, file không rời máy bạn</span>} />
      <div className="grid min-h-0 flex-1 md:grid-cols-[260px_minmax(0,1fr)]">
        <nav className="border-b border-line bg-surface p-2 md:border-r md:border-b-0" aria-label="Công cụ">
          {groups.map((g) => (
            <div key={g} className="mb-2">
              <p className="px-2 py-1 text-2xs font-medium text-fg-3">{g}</p>
              {tools.filter((t) => t.group === g).map((t) => (
                <button key={t.key} onClick={() => { setToolKey(t.key); setFiles([]); setOuts([]); setPreview(''); setMsg('') }} className={cn('flex min-h-8 w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm', toolKey === t.key ? 'bg-primary-soft font-medium text-primary' : 'hover:bg-surface-2', t.impl === 'planned' && toolKey !== t.key && 'text-fg-3')}>
                  <span className="flex-1">{t.label}</span>{t.impl === 'planned' && <span className="text-2xs">sau</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        {toolKey === 'suite' ? <div className="min-w-0 p-4 sm:p-6"><Suspense fallback={<div className="h-40" />}><Suite /></Suspense></div> : <div className="min-w-0 p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2"><h2 className="text-md font-semibold">{tool.label}</h2><ImplBadge s={tool.impl} /><span className="font-mono text-2xs text-fg-3">{tool.accept}</span></div>
          {tool.impl === 'planned' ? (
            <div className="rounded-lg border border-line bg-surface"><EmptyState icon={<FileType2 size={26} />} title="Công cụ này chưa được triển khai" body={tool.why} /></div>
          ) : (
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
              <div className="grid content-start gap-4">
                <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); accept(e.dataTransfer.files) }}
                  className={cn('flex flex-wrap items-center gap-3 rounded-lg border border-dashed px-4 py-4', drag ? 'border-primary bg-primary-soft' : 'border-line-strong bg-surface')}>
                  <Upload size={18} className="text-fg-3" />
                  <p className="flex-1 text-sm text-fg-2">Kéo thả file vào đây hoặc</p>
                  <Button onClick={() => input.current?.click()}>Chọn file</Button>
                  <input ref={input} type="file" multiple accept={tool.accept} className="hidden" onChange={(e) => { accept(e.target.files); e.target.value = '' }} />
                </div>
                {msg && <Badge tone="warn">{msg}</Badge>}
                <section className="rounded-lg border border-line bg-surface">
                  <header className="flex h-10 items-center border-b border-line px-3 text-sm font-semibold">File đầu vào<span className="ml-2 font-mono text-2xs text-fg-3">{files.length}</span>{files.length > 0 && <Button size="sm" variant="ghost" className="ml-auto" onClick={() => { setFiles([]); setOuts([]) }}>Xoá hết</Button>}</header>
                  {files.length === 0 ? <p className="px-3 py-6 text-center text-sm text-fg-3">Chưa có file.</p> : (
                    <ul className="divide-y divide-line">{files.map((f, i) => (
                      <li key={i} className="flex items-center gap-3 px-3 py-2 text-sm">{f.type.startsWith('image') ? <FileImage size={15} className="text-fg-3" /> : <FileText size={15} className="text-fg-3" />}<span className="flex-1 truncate font-mono text-xs">{f.name}</span><span className="font-mono text-2xs text-fg-3">{f.type || '—'} · {fmtBytes(f.size)}</span><IconButton label="Bỏ file" onClick={() => setFiles(files.filter((_, j) => j !== i))}><Trash2 size={13} /></IconButton></li>
                    ))}</ul>
                  )}
                </section>
                {busy > 0 && <div className="h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full bg-primary transition-all" style={{ width: `${busy}%` }} /></div>}
                {outs.length > 0 && (
                  <section className="rounded-lg border border-line bg-surface">
                    <header className="flex h-10 items-center border-b border-line px-3 text-sm font-semibold">Kết quả</header>
                    <ul className="divide-y divide-line">{outs.map((o) => (
                      <li key={o.name} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm"><span className="flex-1 truncate font-mono text-xs">{o.name}</span><span className="text-2xs text-fg-2">{o.note}</span>
                        <Button size="sm" icon={<Download size={12} />} disabled={!o.blob.size} onClick={() => setMsg(download(o.name, o.blob) ? '' : 'Trình duyệt chặn tải file trong khung xem trước.')}>Tải</Button></li>
                    ))}</ul>
                  </section>
                )}
                {preview && <section className="rounded-lg border border-line bg-surface"><header className="flex h-10 items-center border-b border-line px-3 text-sm font-semibold">Xem trước</header><pre className="scroll-y max-h-[320px] p-3 font-mono text-xs whitespace-pre-wrap">{preview}</pre></section>}
              </div>
              <aside className="grid content-start gap-3 rounded-lg border border-line bg-surface p-3">
                <p className="text-sm font-semibold">Cấu hình</p>
                {tool.key.startsWith('img') && <>
                  <Field label="Định dạng đầu ra"><Select value={fmt} onChange={(e) => setFmt(e.target.value as typeof fmt)}><option value="image/webp">WebP</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></Select></Field>
                  {fmt !== 'image/png' && <Field label={`Chất lượng · ${Math.round(quality * 100)}%`}><input type="range" min={0.4} max={1} step={0.02} value={quality} onChange={(e) => setQuality(+e.target.value)} className="accent-[var(--primary)]" /></Field>}
                  {tool.key === 'img-resize' && <Field label="Chiều rộng tối đa (px)"><Select value={maxW} onChange={(e) => setMaxW(+e.target.value)}>{[640, 1024, 1280, 1600, 1920, 2560].map((w) => <option key={w} value={w}>{w}</option>)}</Select></Field>}
                </>}
                {!tool.key.startsWith('img') && <p className="text-xs text-fg-2">Không có tuỳ chọn cho công cụ này.</p>}
                <Button variant="primary" disabled={!files.length || busy > 0} onClick={run}>Xử lý {files.length || ''} file</Button>
              </aside>
            </div>
          )}
        </div>}
      </div>
    </div>
  )
}

function mdToHtml(md: string) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
  const inline = (s: string) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>')
  const out: string[] = []; let list = false, code = false
  for (const l of md.split('\n')) {
    if (l.startsWith('```')) { out.push(code ? '</code></pre>' : '<pre><code>'); code = !code; continue }
    if (code) { out.push(esc(l)); continue }
    const h = /^(#{1,3})\s+(.*)/.exec(l)
    if (/^\s*[-*]\s+/.test(l)) { if (!list) { out.push('<ul>'); list = true } out.push(`<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`); continue }
    if (list) { out.push('</ul>'); list = false }
    if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`)
    else if (l.trim()) out.push(`<p>${inline(l)}</p>`)
  }
  if (list) out.push('</ul>')
  return `<!doctype html>\n<meta charset="utf-8">\n${out.join('\n')}\n`
}
