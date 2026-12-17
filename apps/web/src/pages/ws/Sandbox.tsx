import { useCallback, useEffect, useRef, useState } from 'react'
import { FileCode2, Play, RotateCcw, Trash2 } from 'lucide-react'
import { useWS } from '@/store/ws'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, ImplBadge, Select, Tabs } from '@/components/ui'
import { seedSandbox } from '@/data/seed'
import { cn } from '@/lib/cn'

type FileKey = 'html' | 'css' | 'js'
const names: Record<FileKey, string> = { html: 'index.html', css: 'style.css', js: 'script.js' }
type Log = { level: 'log' | 'warn' | 'error' | 'info'; text: string; at: string }

const bridge = `<script>(function(){const send=(level,args)=>parent.postMessage({__sandbox:1,level,text:args.map(a=>{try{return typeof a==='object'?JSON.stringify(a):String(a)}catch(e){return String(a)}}).join(' ')},'*');['log','warn','error','info'].forEach(l=>{const o=console[l];console[l]=(...a)=>{send(l,a);o.apply(console,a)}});addEventListener('error',e=>send('error',[e.message+' (dòng '+e.lineno+')']));addEventListener('unhandledrejection',e=>send('error',['Promise: '+e.reason]))})()<\/script>`

export default function Sandbox() {
  usePageTitle('Sandbox')
  const { sandbox, setSandbox } = useWS()
  const [file, setFile] = useState<FileKey>('js')
  const [doc, setDoc] = useState('')
  const [logs, setLogs] = useState<Log[]>([])
  const [tab, setTab] = useState<'preview' | 'console' | 'problems'>('preview')
  const [auto, setAuto] = useState(true)
  const [h, setH] = useState(300)
  const dragging = useRef(false)

  const run = useCallback(() => {
    setLogs([])
    setDoc(`<!doctype html><html><head><meta charset="utf-8">${bridge}<style>${sandbox.css}</style></head><body>${sandbox.html}<script>${sandbox.js.replace(/<\/script/gi, '<\\/script')}<\/script></body></html>`)
  }, [sandbox])

  useEffect(() => { if (!auto) return; const t = setTimeout(run, 500); return () => clearTimeout(t) }, [sandbox, auto, run])
  useEffect(() => {
    const f = (e: MessageEvent) => { if (e.data?.__sandbox) setLogs((l) => [...l, { level: e.data.level, text: e.data.text, at: new Date().toLocaleTimeString('vi-VN') }].slice(-200)) }
    window.addEventListener('message', f); return () => window.removeEventListener('message', f)
  }, [])
  useEffect(() => {
    const move = (e: PointerEvent) => { if (dragging.current) setH((x) => Math.min(Math.max(x - e.movementY, 120), window.innerHeight - 220)) }
    const up = () => { dragging.current = false }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [])
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); setTab('preview') } }
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f)
  }, [run])
  const errors = logs.filter((l) => l.level === 'error')

  return (
    <div className="flex h-[calc(100dvh-56px)] flex-col max-md:h-[calc(100dvh-112px)]">
      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-1.5">
        <span className="text-sm font-semibold">Sandbox</span><ImplBadge s="partial" title="Chỉ HTML/CSS/JS trong iframe. Chưa có React/npm/Node/Expo hay project local." />
        <Select className="h-8 w-auto" aria-label="Runtime" value="web" onChange={() => {}}>
          <option value="web">Runtime: HTML · CSS · JS</option>
          <option disabled>React + Vite (chưa hỗ trợ)</option><option disabled>Node.js (cần runtime riêng)</option><option disabled>Expo (cần cloud runtime)</option>
        </Select>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-fg-2"><input type="checkbox" checked={auto} onChange={() => setAuto(!auto)} className="accent-[var(--primary)]" />Tự chạy</label>
          <Button size="md" icon={<RotateCcw size={14} />} onClick={() => setSandbox(seedSandbox)}>Mẫu</Button>
          <Button variant="primary" icon={<Play size={14} />} onClick={() => { run(); setTab('preview') }}>Chạy <span className="font-mono text-2xs opacity-70">Ctrl ↵</span></Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[180px] shrink-0 border-r border-line bg-surface p-1.5 sm:block" aria-label="Files">
          <p className="px-2 py-1 text-2xs font-medium text-fg-3">project</p>
          {(Object.keys(names) as FileKey[]).map((k) => (
            <button key={k} onClick={() => setFile(k)} className={cn('flex h-7 w-full items-center gap-2 rounded px-2 font-mono text-xs', file === k ? 'bg-primary-soft text-primary' : 'text-fg-2 hover:bg-surface-2')}><FileCode2 size={13} />{names[k]}</button>
          ))}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-9 shrink-0 border-b border-line bg-surface-2 sm:hidden">{(Object.keys(names) as FileKey[]).map((k) => <button key={k} onClick={() => setFile(k)} className={cn('px-3 font-mono text-xs', file === k ? 'bg-surface text-fg' : 'text-fg-2')}>{names[k]}</button>)}</div>
          <textarea value={sandbox[file]} onChange={(e) => setSandbox({ [file]: e.target.value })} spellCheck={false} aria-label={names[file]}
            onKeyDown={(e) => { if (e.key === 'Tab') { e.preventDefault(); const el = e.currentTarget, s = el.selectionStart; setSandbox({ [file]: sandbox[file].slice(0, s) + '  ' + sandbox[file].slice(el.selectionEnd) }); requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2)) } }}
            className="min-h-0 flex-1 resize-none bg-[#0f1412] p-4 font-mono text-[13px] leading-[1.65] text-[#dbe5dd] outline-none" />
          <div role="separator" aria-orientation="horizontal" aria-label="Kéo để đổi kích thước" onPointerDown={() => { dragging.current = true }} className="h-1.5 shrink-0 cursor-row-resize border-y border-line bg-surface-2 hover:bg-primary/30" />
          <div className="flex shrink-0 flex-col bg-surface" style={{ height: h }}>
            <div className="flex items-center border-b border-line px-3">
              <Tabs value={tab} onChange={setTab} tabs={[{ key: 'preview', label: 'Preview' }, { key: 'console', label: 'Console', count: logs.length }, { key: 'problems', label: 'Problems', count: errors.length }]} />
              {tab === 'console' && <Button size="sm" variant="ghost" className="ml-auto" icon={<Trash2 size={12} />} onClick={() => setLogs([])}>Xoá</Button>}
            </div>
            <div className="min-h-0 flex-1">
              {tab === 'preview' && <iframe title="Preview" sandbox="allow-scripts allow-modals" srcDoc={doc} className="h-full w-full bg-white" />}
              {tab !== 'preview' && (
                <ul className="scroll-y h-full font-mono text-xs">
                  {(tab === 'console' ? logs : errors).length === 0 && <li className="p-3 text-fg-3">{tab === 'console' ? 'Chưa có log. Dùng console.log trong script.js.' : 'Không có lỗi.'}</li>}
                  {(tab === 'console' ? logs : errors).map((l, i) => (
                    <li key={i} className={cn('flex gap-3 border-b border-line px-3 py-1.5', l.level === 'error' && 'bg-danger-soft text-danger', l.level === 'warn' && 'bg-warn-soft text-warn')}>
                      <span className="text-fg-3">{l.at}</span><Badge tone={l.level === 'error' ? 'danger' : l.level === 'warn' ? 'warn' : 'neutral'}>{l.level}</Badge><span className="break-all whitespace-pre-wrap">{l.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
