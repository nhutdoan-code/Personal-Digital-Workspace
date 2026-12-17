import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Maximize2, Minus, Plus, Search } from 'lucide-react'
import { useWS } from '@/store/ws'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Button, IconButton, Input, PageHeader, Toolbar } from '@/components/ui'
import { extractWikilinks } from '@/lib/md'
import { cn } from '@/lib/cn'

type Kind = 'note' | 'project' | 'tech'
type N = { id: string; label: string; kind: Kind; to?: string; x: number; y: number; vx: number; vy: number }
type E = { a: string; b: string; kind: 'ref' | 'used' | 'stack' }

const color: Record<Kind, string> = { note: 'var(--primary)', project: 'var(--info)', tech: 'var(--fg-3)' }
const kindLabel: Record<Kind, string> = { note: 'Ghi chú', project: 'Dự án', tech: 'Công nghệ' }
const edgeLabel: Record<E['kind'], string> = { ref: 'tham chiếu [[...]]', used: 'dùng trong dự án', stack: 'stack của dự án' }

/** Deterministic force layout (runs once per data change). */
function layout(nodes: N[], edges: E[], W: number, H: number) {
  const idx = new Map(nodes.map((n, i) => [n.id, i]))
  nodes.forEach((n, i) => { const a = (i / nodes.length) * Math.PI * 2; n.x = W / 2 + Math.cos(a) * W * 0.35; n.y = H / 2 + Math.sin(a) * H * 0.35 })
  for (let it = 0; it < 320; it++) {
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y; const d2 = dx * dx + dy * dy + 0.01
      const f = 7000 / d2; const d = Math.sqrt(d2); dx /= d; dy /= d
      a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f
    }
    for (const e of edges) {
      const a = nodes[idx.get(e.a)!], b = nodes[idx.get(e.b)!]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.sqrt(dx * dx + dy * dy) || 1
      const f = (d - (e.kind === 'stack' ? 70 : 110)) * 0.02; a.vx += (dx / d) * f; a.vy += (dy / d) * f; b.vx -= (dx / d) * f; b.vy -= (dy / d) * f
    }
    for (const n of nodes) { n.vx += (W / 2 - n.x) * 0.004; n.vy += (H / 2 - n.y) * 0.005; n.x += n.vx * 0.5; n.y += n.vy * 0.5; n.vx *= 0.6; n.vy *= 0.6 }
  }
}

export default function Graph() {
  usePageTitle('Knowledge graph')
  const notes = useWS((s) => s.notes)
  const projects = useWS((s) => s.projects)
  const [show, setShow] = useState<Record<Kind, boolean>>({ note: true, project: true, tech: false })
  const [focus, setFocus] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null)
  const W = 900, H = 620

  const { nodes, edges, bb } = useMemo(() => {
    const nodes: N[] = []; const edges: E[] = []
    const add = (n: Omit<N, 'x' | 'y' | 'vx' | 'vy'>) => nodes.push({ ...n, x: 0, y: 0, vx: 0, vy: 0 })
    if (show.note) notes.forEach((n) => add({ id: 'n:' + n.id, label: n.title, kind: 'note', to: `/w/garden/${n.id}` }))
    if (show.project) projects.forEach((p) => add({ id: 'p:' + p.id, label: p.name, kind: 'project', to: `/w/projects/${p.id}` }))
    const has = (id: string) => nodes.some((n) => n.id === id)
    if (show.note) notes.forEach((n) => {
      extractWikilinks(n.body).forEach((l) => has('n:' + l) && edges.push({ a: 'n:' + n.id, b: 'n:' + l, kind: 'ref' }))
      if (show.project) n.projects.forEach((p) => has('p:' + p) && edges.push({ a: 'n:' + n.id, b: 'p:' + p, kind: 'used' }))
    })
    if (show.tech && show.project) projects.forEach((p) => p.stack.forEach((s) => { const id = 't:' + s.replace(/\s*\d.*$/, ''); if (!has(id)) add({ id, label: s.replace(/\s*\d.*$/, ''), kind: 'tech' }); edges.push({ a: 'p:' + p.id, b: id, kind: 'stack' }) }))
    layout(nodes, edges, W, H)
    const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y)
    const bb = nodes.length ? { x: Math.min(...xs) - 90, y: Math.min(...ys) - 40, w: Math.max(...xs) - Math.min(...xs) + 180, h: Math.max(...ys) - Math.min(...ys) + 90 } : { x: 0, y: 0, w: W, h: H }
    if (bb.w < 900) { bb.x -= (900 - bb.w) / 2; bb.w = 900 }
    if (bb.h < 560) { bb.y -= (560 - bb.h) / 2; bb.h = 560 }
    return { nodes, edges, bb }
  }, [notes, projects, show])

  const byId = new Map(nodes.map((n) => [n.id, n]))
  const neighbors = useMemo(() => {
    if (!focus) return null
    const s = new Set([focus]); edges.forEach((e) => { if (e.a === focus) s.add(e.b); if (e.b === focus) s.add(e.a) }); return s
  }, [focus, edges])
  const match = q.trim() ? new Set(nodes.filter((n) => n.label.toLowerCase().includes(q.toLowerCase())).map((n) => n.id)) : null
  const focused = focus ? byId.get(focus) : null
  const degree = (id: string) => edges.filter((e) => e.a === id || e.b === id).length
  const orphans = nodes.filter((n) => n.kind === 'note' && degree(n.id) === 0)

  return (
    <div className="flex h-full min-h-[calc(100dvh-56px)] flex-col">
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Garden', to: '/w/garden' }, { label: 'Knowledge graph' }]} title="Knowledge graph" impl="done"
        meta={<><span>{nodes.length} nút</span><span>{edges.length} liên kết</span><span>{orphans.length} ghi chú chưa liên kết</span></>} />
      <Toolbar>
        <div className="relative w-full sm:w-56"><Search size={13} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-3" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm nút" className="h-8 pl-8" aria-label="Tìm nút" /></div>
        {(Object.keys(show) as Kind[]).map((k) => (
          <label key={k} className="flex h-8 items-center gap-1.5 rounded-md border border-line px-2 text-xs">
            <input type="checkbox" checked={show[k]} onChange={() => setShow({ ...show, [k]: !show[k] })} className="accent-[var(--primary)]" />
            <span className="size-2 rounded-full" style={{ background: color[k] }} />{kindLabel[k]}
          </label>
        ))}
        <div className="ml-auto flex items-center gap-1">
          <IconButton label="Thu nhỏ" onClick={() => setView((v) => ({ ...v, k: Math.max(0.4, v.k / 1.25) }))}><Minus size={15} /></IconButton>
          <span className="w-10 text-center font-mono text-2xs text-fg-2">{Math.round(view.k * 100)}%</span>
          <IconButton label="Phóng to" onClick={() => setView((v) => ({ ...v, k: Math.min(3, v.k * 1.25) }))}><Plus size={15} /></IconButton>
          <IconButton label="Vừa khung" onClick={() => { setView({ x: 0, y: 0, k: 1 }); setFocus(null) }}><Maximize2 size={14} /></IconButton>
        </div>
      </Toolbar>
      <div className="flex min-h-0 flex-1">
        <div className="relative min-h-[420px] flex-1 overflow-hidden bg-bg">
          <svg viewBox={`${bb.x} ${bb.y} ${bb.w} ${bb.h}`} className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" role="img" aria-label="Đồ thị kiến thức"
            onPointerDown={(e) => { if ((e.target as Element).tagName === 'svg') { drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; (e.target as Element).setPointerCapture(e.pointerId) } }}
            onPointerMove={(e) => { const d = drag.current; if (d) setView((v) => ({ ...v, x: d.vx + (e.clientX - d.x) / v.k, y: d.vy + (e.clientY - d.y) / v.k })) }}
            onPointerUp={() => { drag.current = null }}
            onWheel={(e) => setView((v) => ({ ...v, k: Math.min(3, Math.max(0.4, v.k * (e.deltaY < 0 ? 1.1 : 0.9))) }))}>
            <g transform={`translate(${bb.x + bb.w / 2} ${bb.y + bb.h / 2}) scale(${view.k}) translate(${-(bb.x + bb.w / 2) + view.x} ${-(bb.y + bb.h / 2) + view.y})`}>
              {edges.map((e, i) => {
                const a = byId.get(e.a)!, b = byId.get(e.b)!
                const dim = neighbors && !(neighbors.has(e.a) && neighbors.has(e.b))
                return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={e.kind === 'ref' ? 'var(--primary)' : e.kind === 'used' ? 'var(--info)' : 'var(--line-strong)'} strokeOpacity={dim ? 0.08 : 0.55} strokeWidth={e.kind === 'ref' ? 1.4 : 1} strokeDasharray={e.kind === 'stack' ? '3 3' : undefined} />
              })}
              {nodes.map((n) => {
                const dim = (neighbors && !neighbors.has(n.id)) || (match && !match.has(n.id))
                const r = n.kind === 'project' ? 9 : n.kind === 'tech' ? 4.5 : 6 + Math.min(degree(n.id), 4)
                return (
                  <g key={n.id} opacity={dim ? 0.18 : 1} className="cursor-pointer" onClick={() => setFocus(focus === n.id ? null : n.id)}>
                    <circle cx={n.x} cy={n.y} r={r} fill={n.kind === 'tech' ? 'var(--surface)' : color[n.kind]} stroke={n.kind === 'tech' ? 'var(--fg-3)' : focus === n.id ? 'var(--fg)' : 'var(--surface)'} strokeWidth={focus === n.id ? 2 : 1.5} />
                    <text x={n.x} y={n.y + r + 13} textAnchor="middle" fontSize={n.kind === 'tech' ? 10 : 11.5} fill="var(--fg)" fontFamily="var(--font-sans)" style={{ paintOrder: 'stroke', stroke: 'var(--bg)', strokeWidth: 3 }}>{n.label.length > 26 ? n.label.slice(0, 25) + '…' : n.label}</text>
                  </g>
                )
              })}
            </g>
          </svg>
          <div className="absolute bottom-3 left-3 rounded-md border border-line bg-surface/95 p-2.5 text-2xs text-fg-2">
            <p className="mb-1 font-medium text-fg">Chú giải</p>
            <p className="flex items-center gap-1.5"><span className="h-px w-4 bg-primary" />{edgeLabel.ref}</p>
            <p className="flex items-center gap-1.5"><span className="h-px w-4 bg-info" />{edgeLabel.used}</p>
            <p className="flex items-center gap-1.5"><span className="h-px w-4 border-t border-dashed border-fg-3" />{edgeLabel.stack}</p>
            <p className="mt-1 text-fg-3">Kéo nền để di chuyển · cuộn để zoom · bấm nút để focus</p>
          </div>
        </div>
        <aside className="hidden w-[280px] shrink-0 border-l border-line bg-surface p-3 lg:block">
          {focused ? (
            <div>
              <p className="text-2xs text-fg-3">{kindLabel[focused.kind]}</p>
              <p className="mt-0.5 text-md font-semibold">{focused.label}</p>
              {focused.to && <Link to={focused.to} className="mt-1 inline-block text-xs text-primary hover:underline">Mở →</Link>}
              <p className="mt-4 mb-1 text-2xs font-semibold text-fg-3">Kết nối · {degree(focused.id)}</p>
              <ul className="space-y-1">
                {edges.filter((e) => e.a === focused.id || e.b === focused.id).map((e, i) => {
                  const other = byId.get(e.a === focused.id ? e.b : e.a)!
                  return <li key={i}><button onClick={() => setFocus(other.id)} className="w-full text-left text-xs hover:text-primary"><span className="mr-1.5 inline-block size-1.5 rounded-full" style={{ background: color[other.kind] }} />{other.label}<span className="block pl-3 text-2xs text-fg-3">{edgeLabel[e.kind]}</span></button></li>
                })}
              </ul>
              <Button size="sm" className="mt-4" onClick={() => setFocus(null)}>Bỏ focus</Button>
            </div>
          ) : (
            <div className="text-xs text-fg-2">
              <p className="font-medium text-fg">Chọn một nút để xem các kết nối.</p>
              <p className="mt-2">Đồ thị được tạo từ liên kết [[...]] trong ghi chú và trường “Dự án” của từng ghi chú, không có cạnh ngẫu nhiên.</p>
              {orphans.length > 0 && <>
                <p className="mt-4 mb-1 text-2xs font-semibold text-fg-3">Ghi chú chưa liên kết · {orphans.length}</p>
                {orphans.map((o) => <Link key={o.id} to={o.to!} className={cn('block py-0.5 hover:text-primary')}>{o.label}</Link>)}
              </>}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
