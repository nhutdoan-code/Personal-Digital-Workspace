import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { ChevronRight, File, Folder, FolderOpen, Pause, Play } from 'lucide-react'
import { pick, useT, type Loc } from '@/i18n'
import type { Endpoint } from '@/data/projectDocs'
import { cn } from '@/lib/cn'

/**
 * v0.1.13 interactive diagrams for the project docs. They only re-draw what data/projectDocs.ts already
 * says (layers, folder tree, flows, states, data groups, endpoints) so the inside of a system is easier
 * to picture; no new facts are added.
 */

/** Steps forward every `ms` while visible and not paused by the visitor. */
function useAutoStep(count: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-15% 0px' })
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(true)
  useEffect(() => {
    if (!inView || !playing || reduce || count < 2) return
    const id = setInterval(() => setI((x) => (x + 1) % count), ms)
    return () => clearInterval(id)
  }, [inView, playing, reduce, count, ms])
  return { ref, i, setI: (k: number) => { setPlaying(false); setI(k) }, playing, toggle: () => setPlaying((p) => !p) }
}

function PlayBtn({ playing, toggle }: { playing: boolean; toggle: () => void }) {
  const t = useT()
  return (
    <button onClick={toggle} aria-label={playing ? t('Tạm dừng', 'Pause') : t('Chạy', 'Play')} className="grid size-8 place-items-center rounded-full border border-line bg-surface hover:border-line-strong">
      {playing ? <Pause size={13} /> : <Play size={13} />}
    </button>
  )
}

/* ------------------------------------------------------------ architecture: exploded isometric stack */

export function LayerStack({ layers, accent }: { layers: { name: string; body: Loc }[]; accent: string }) {
  const t = useT()
  const s = useAutoStep(layers.length, 2600)
  const n = layers.length
  const gap = 56
  return (
    <div ref={s.ref} className="grid items-center gap-6 rounded-3xl border border-line bg-surface/60 p-4 backdrop-blur sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative mx-auto w-full max-w-[420px] [perspective:1200px]" style={{ height: 230 + n * 46 }}>
        <div className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]" style={{ transform: 'translate(-50%, -50%) rotateX(58deg) rotateZ(-38deg)' }}>
          {layers.map((l, k) => {
            const on = k === s.i
            const z = (n - 1 - k) * gap - ((n - 1) * gap) / 2
            return (
              <motion.button key={l.name} onClick={() => s.setI(k)} aria-label={l.name}
                className="layer-plate absolute top-0 left-0 grid place-items-center rounded-2xl border text-center"
                style={{ width: 230, height: 150, marginLeft: -115, marginTop: -75, ['--acc' as string]: accent }}
                initial={{ z: z - 160, opacity: 0 }} animate={{ z: on ? z + 26 : z, scale: on ? 1.04 : 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 140, damping: 16 }}>
                <span className={cn('rounded-lg px-2 py-1 font-mono text-[12px] font-semibold', on ? 'text-white' : 'text-fg-2')} style={on ? { background: accent } : undefined}>{l.name}</span>
                {on && <motion.span layoutId="layer-pulse" className="absolute inset-0 rounded-2xl" style={{ boxShadow: `0 0 0 2px ${accent}, 0 0 40px ${accent}` }} />}
              </motion.button>
            )
          })}
          {/* request beam through the stack */}
          <motion.span aria-hidden className="absolute top-0 left-0 size-3 rounded-full" style={{ background: accent, boxShadow: `0 0 16px ${accent}`, marginLeft: -6, marginTop: -6 }}
            animate={{ z: [((n - 1) * gap) / 2 + 40, -((n - 1) * gap) / 2 - 10] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.4 }} />
        </div>
      </div>
      <div>
        <div className="mb-3 flex items-center justify-between"><p className="eyebrow">{t('Tầng', 'Layer')} {s.i + 1} / {n}</p><PlayBtn playing={s.playing} toggle={s.toggle} /></div>
        <AnimatePresence mode="wait">
          <motion.div key={s.i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.3 }}>
            <p className="font-mono text-lg font-semibold" style={{ color: accent }}>{layers[s.i].name}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-fg-2">{pick(layers[s.i].body)}</p>
          </motion.div>
        </AnimatePresence>
        <ol className="mt-5 grid gap-1">
          {layers.map((l, k) => (
            <li key={l.name}>
              <button onClick={() => s.setI(k)} className={cn('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors', k === s.i ? 'bg-surface-2 font-semibold text-fg' : 'text-fg-3 hover:text-fg')}>
                <span className="grid size-5 place-items-center rounded font-mono text-[10px]" style={{ background: k === s.i ? accent : 'var(--surface-2)', color: k === s.i ? '#fff' : undefined }}>{k + 1}</span>{l.name}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ flows: step player with a travelling token */

export function FlowPlayer({ title, steps, accent }: { title: Loc; steps: Loc[]; accent: string }) {
  const t = useT()
  const s = useAutoStep(steps.length, 2400)
  const pct = steps.length > 1 ? (s.i / (steps.length - 1)) * 100 : 0
  return (
    <div ref={s.ref} className="rounded-3xl border border-line bg-surface/60 p-5 backdrop-blur sm:p-6">
      <div className="flex items-center justify-between gap-3"><p className="font-semibold">{pick(title)}</p><div className="flex items-center gap-2"><span className="font-mono text-2xs text-fg-3">{s.i + 1}/{steps.length}</span><PlayBtn playing={s.playing} toggle={s.toggle} /></div></div>
      {/* track */}
      <div className="relative mt-6 px-3">
        <div className="absolute top-1/2 right-3 left-3 h-0.5 -translate-y-1/2 rounded-full bg-line" />
        <motion.div className="absolute top-1/2 left-3 h-0.5 -translate-y-1/2 rounded-full" style={{ background: accent }} animate={{ width: `calc((100% - 24px) * ${pct / 100})` }} transition={{ type: 'spring', stiffness: 90, damping: 18 }} />
        <div className="relative flex justify-between">
          {steps.map((x, k) => (
            <button key={x.vi} onClick={() => s.setI(k)} aria-label={`${k + 1}. ${pick(x)}`}
              className={cn('relative grid size-7 place-items-center rounded-full border-2 font-mono text-[11px] font-semibold transition-colors', k <= s.i ? 'text-white' : 'bg-surface text-fg-3')}
              style={{ borderColor: k <= s.i ? accent : 'var(--line-strong)', background: k <= s.i ? accent : undefined }}>
              {k + 1}
              {k === s.i && <motion.span layoutId={`tok-${title.vi}`} className="absolute -inset-1.5 rounded-full" style={{ boxShadow: `0 0 0 2px ${accent}, 0 0 22px ${accent}` }} />}
            </button>
          ))}
        </div>
      </div>
      <div className="relative mt-6 min-h-[64px] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p key={s.i} className="text-[15px] leading-relaxed" initial={{ opacity: 0, y: 14, rotateX: -50 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} exit={{ opacity: 0, y: -14, rotateX: 50 }} transition={{ duration: 0.35 }}>
            <span className="mr-2 font-mono text-xs" style={{ color: accent }}>{t('Bước', 'Step')} {s.i + 1}</span>{pick(steps[s.i])}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ states: a ring with a token moving round */

export function StateCycle({ title, states, note, accent }: { title: Loc; states: string[]; note?: Loc; accent: string }) {
  const s = useAutoStep(states.length, 1700)
  const n = states.length
  const R = 42 // % of box
  const pts = states.map((_, k) => { const a = -Math.PI / 2 + (k / n) * Math.PI * 2; return { x: 50 + R * Math.cos(a), y: 50 + R * Math.sin(a) } })
  return (
    <div ref={s.ref} className="grid items-center gap-6 rounded-3xl border border-line bg-surface/60 p-5 backdrop-blur sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="relative mx-auto aspect-square w-full max-w-[340px]">
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--line-strong)" strokeWidth=".4" strokeDasharray="1.5 1.5" />
          <motion.circle cx="50" cy="50" r={R} fill="none" stroke={accent} strokeWidth=".9" strokeLinecap="round" pathLength={1}
            style={{ rotate: -90, transformOrigin: '50px 50px' }} animate={{ pathLength: (s.i + 1) / n }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
        </svg>
        <motion.span aria-hidden className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: accent, boxShadow: `0 0 18px ${accent}` }}
          animate={{ left: `${pts[s.i].x}%`, top: `${pts[s.i].y}%` }} transition={{ type: 'spring', stiffness: 90, damping: 15 }} />
        {states.map((x, k) => (
          <button key={x} onClick={() => s.setI(k)} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${pts[k].x}%`, top: `${pts[k].y}%` }}>
            <motion.span className="block rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] whitespace-nowrap" animate={{ scale: k === s.i ? 1.15 : 1 }}
              style={{ borderColor: k === s.i ? accent : 'var(--line)', background: k === s.i ? accent : 'var(--surface)', color: k === s.i ? '#fff' : 'var(--fg-2)' }}>{x}</motion.span>
          </button>
        ))}
        <div className="absolute inset-0 grid place-items-center text-center">
          <AnimatePresence mode="wait"><motion.p key={s.i} className="font-mono text-2xs text-fg-3" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{s.i + 1} / {n}</motion.p></AnimatePresence>
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between gap-2"><p className="font-semibold">{pick(title)}</p><PlayBtn playing={s.playing} toggle={s.toggle} /></div>
        <ol className="mt-3 flex flex-wrap items-center gap-1 font-mono text-[11px]">
          {states.map((x, k) => <li key={x} className="flex items-center gap-1">{k > 0 && <ChevronRight size={11} className="text-fg-3" />}<span className={k === s.i ? 'font-semibold' : 'text-fg-3'} style={k === s.i ? { color: accent } : undefined}>{x}</span></li>)}
        </ol>
        {note && <p className="mt-4 text-sm leading-relaxed text-fg-2">{pick(note)}</p>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ data model: floating clusters */

export function DataBubbles({ groups, accent }: { groups: { name: Loc; entities: string[] }[]; accent: string }) {
  const t = useT()
  const [open, setOpen] = useState(0)
  const max = Math.max(...groups.map((g) => g.entities.length))
  return (
    <div className="grid gap-5 rounded-3xl border border-line bg-surface/60 p-5 backdrop-blur sm:p-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex flex-wrap content-center items-center justify-center gap-3 py-2">
        {groups.map((g, k) => {
          const size = 64 + (g.entities.length / max) * 70
          return (
            <motion.button key={g.name.vi} onClick={() => setOpen(k)} className="floaty grid place-items-center rounded-full border text-center"
              style={{ width: size, height: size, ['--amp' as string]: `${4 + (k % 3) * 2}px`, ['--dur' as string]: `${4 + (k % 4)}s`, animationDelay: `${-k * 0.7}s`,
                borderColor: k === open ? accent : 'var(--line)', background: k === open ? `color-mix(in srgb, ${accent} 22%, var(--surface))` : `color-mix(in srgb, ${accent} ${6 + (g.entities.length / max) * 10}%, var(--surface))` }}
              whileHover={{ scale: 1.08 }} initial={{ opacity: 0, scale: 0.3 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 160, damping: 14, delay: k * 0.05 }}>
              <span className="px-2"><span className="block font-mono text-sm font-semibold" style={{ color: accent }}>{g.entities.length}</span><span className="block text-[10px] leading-tight text-fg-2">{pick(g.name)}</span></span>
            </motion.button>
          )
        })}
      </div>
      <div className="min-h-[180px]">
        <p className="eyebrow">{groups.length} {t('nhóm', 'groups')} · {t('bấm một cụm để xem', 'click a cluster')}</p>
        <AnimatePresence mode="wait">
          <motion.div key={open} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
            <p className="mt-2 text-lg font-semibold">{pick(groups[open].name)}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {groups[open].entities.map((e, i) => (
                <motion.span key={e} className="rounded-md border border-line bg-bg px-2 py-1 font-mono text-[11.5px] text-fg-2" initial={{ opacity: 0, scale: 0.6, rotateX: -70 }} animate={{ opacity: 1, scale: 1, rotateX: 0 }} transition={{ delay: i * 0.03 }}>{e}</motion.span>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ folder tree you can open and close */

type Node = { name: string; comment: string; depth: number; children: Node[] }

function parseTree(src: string): Node[] {
  const root: Node = { name: '', comment: '', depth: -1, children: [] }
  const stack: Node[] = [root]
  let last: Node | null = null
  for (const raw of src.split('\n')) {
    const bi = Math.max(raw.indexOf('├── '), raw.indexOf('└── '))
    let depth: number, rest: string
    if (bi >= 0) { depth = Math.round(bi / 4) + 1; rest = raw.slice(bi + 4) }
    else { const lead = raw.match(/^[│\s]*/)?.[0] ?? ''; rest = raw.slice(lead.length); depth = lead.length ? -1 : 0 }
    const hash = rest.indexOf('#')
    const name = (hash >= 0 ? rest.slice(0, hash) : rest).trim()
    const comment = hash >= 0 ? rest.slice(hash + 1).trim() : ''
    if (!name) { if (comment && last) last.comment += ' ' + comment; continue }
    if (depth < 0) depth = (last?.depth ?? 0) + 1
    const node: Node = { name, comment, depth, children: [] }
    while (stack.length > 1 && stack[stack.length - 1].depth >= depth) stack.pop()
    stack[stack.length - 1].children.push(node)
    stack.push(node)
    last = node
  }
  return root.children
}

export function FolderTree({ src, accent }: { src: string; accent: string }) {
  const nodes = useMemo(() => parseTree(src), [src])
  return (
    <div className="rounded-3xl border border-line bg-surface/60 p-3 backdrop-blur sm:p-5">
      <div className="mb-3 flex gap-1.5 px-1" aria-hidden><span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" /></div>
      <ul className="font-mono text-[12.5px]">{nodes.map((n, i) => <TreeNode key={i} n={n} accent={accent} i={i} />)}</ul>
    </div>
  )
}

function TreeNode({ n, accent, i }: { n: Node; accent: string; i: number }) {
  const isDir = n.children.length > 0 || /\/$/.test(n.name) || /[{}]/.test(n.name)
  const [open, setOpen] = useState(true)
  const Icon = isDir ? (open ? FolderOpen : Folder) : File
  return (
    <motion.li initial={{ opacity: 0, x: -8 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(i, 10) * 0.03 }}>
      <button onClick={() => n.children.length && setOpen(!open)} className={cn('group flex w-full items-start gap-1.5 rounded-md px-1.5 py-1 text-left hover:bg-surface-2/70', !n.children.length && 'cursor-default')}>
        <ChevronRight size={12} className={cn('mt-[3px] shrink-0 text-fg-3 transition-transform', open && 'rotate-90', !n.children.length && 'opacity-0')} />
        <Icon size={14} className="mt-[1px] shrink-0" style={{ color: isDir ? accent : 'var(--fg-3)' }} />
        <span className={cn('shrink-0', isDir ? 'font-semibold text-fg' : 'text-fg-2')}>{n.name}</span>
        {n.comment && <span className="min-w-0 truncate pl-2 text-fg-3 group-hover:whitespace-normal">{n.comment}</span>}
      </button>
      <AnimatePresence initial={false}>
        {open && n.children.length > 0 && (
          <motion.ul className="ml-[13px] overflow-hidden border-l pl-2" style={{ borderColor: `color-mix(in srgb, ${accent} 30%, var(--line))` }}
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
            {n.children.map((c, k) => <TreeNode key={k} n={c} accent={accent} i={k} />)}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.li>
  )
}

/* ------------------------------------------------------------ API: groups as tabs, endpoints slide in */

const methodTone: Record<string, string> = { GET: 'text-info bg-info-soft', POST: 'text-ok bg-ok-soft', PUT: 'text-warn bg-warn-soft', PATCH: 'text-warn bg-warn-soft', DELETE: 'text-danger bg-danger-soft', WS: 'text-primary bg-primary-soft' }

export function ApiExplorer({ api, accent }: { api: { group: string; endpoints: Endpoint[] }[]; accent: string }) {
  const [g, setG] = useState(0)
  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-surface/60 backdrop-blur">
      <div className="scroll-x flex gap-1 border-b border-line p-2 [scrollbar-width:none]">
        {api.map((x, k) => (
          <button key={x.group} onClick={() => setG(k)} className={cn('relative shrink-0 rounded-full px-3 py-1.5 text-xs font-medium', k === g ? 'text-white' : 'text-fg-2 hover:text-fg')}>
            {k === g && <motion.span layoutId={`api-tab-${accent}`} className="absolute inset-0 rounded-full" style={{ background: accent }} />}
            <span className="relative">{x.group} <span className="opacity-70">{x.endpoints.length}</span></span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.ul key={g} className="divide-y divide-line" initial="h" animate="s" exit="h" variants={{ h: {}, s: { transition: { staggerChildren: 0.04 } } }}>
          {api[g].endpoints.map(([m, path, what]) => (
            <motion.li key={m + path} variants={{ h: { opacity: 0, x: 20 }, s: { opacity: 1, x: 0 } }}
              className="group grid gap-1 px-4 py-3 sm:grid-cols-[64px_minmax(0,1fr)_minmax(0,0.9fr)] sm:items-center sm:gap-3">
              <span className={cn('w-fit rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold', methodTone[m])}>{m}</span>
              <code className="relative truncate font-mono text-xs">{path}<span className="absolute -bottom-1 left-0 h-px w-0 transition-all duration-500 group-hover:w-full" style={{ background: accent }} /></code>
              <span className="text-xs text-fg-2">{pick(what)}</span>
            </motion.li>
          ))}
        </motion.ul>
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------ v0.1.14: features by role, as a turning prism */

export function RolePrism({ modules, accent }: { modules: { actor: Loc; items: Loc[] }[]; accent: string }) {
  const t = useT()
  const n = modules.length
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(560)
  const { ref, i, setI, playing, toggle } = useAutoStep(n, 5200)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const faceW = Math.min(w, 620)
  const narrow = w < 520
  const most = Math.max(...modules.map((m) => m.items.length))
  const faceH = 86 + most * (narrow ? 50 : 32)
  const step = 360 / Math.max(n, 1)
  const r = n >= 3 ? faceW / (2 * Math.tan(Math.PI / n)) : n === 2 ? 2 : 0
  return (
    <div ref={ref} className="grid gap-4" style={{ ['--acc' as string]: accent }}>
      <div className="flex flex-wrap items-center gap-2">
        {modules.map((m, k) => (
          <button key={m.actor.vi} onClick={() => setI(k)} className={cn('relative h-9 rounded-full px-4 text-sm font-medium transition-colors', k === i ? 'text-white' : 'border border-line text-fg-2 hover:text-fg')}>
            {k === i && <motion.span layoutId={`role-${accent}`} className="absolute inset-0 rounded-full" style={{ background: accent }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
            <span className="relative">{pick(m.actor)}</span>
          </button>
        ))}
        {n > 1 && <span className="ml-auto"><PlayBtn playing={playing} toggle={toggle} /></span>}
      </div>
      <div ref={box} className="relative [perspective:1600px]" style={{ height: faceH + 30 }}>
        <div className="prism-floor pointer-events-none absolute inset-x-[10%] bottom-0 h-10 rounded-[50%]" aria-hidden />
        <motion.div className="absolute top-0 left-1/2 [transform-style:preserve-3d]" style={{ width: faceW, height: faceH, marginLeft: -faceW / 2, z: -r }}
          animate={{ rotateY: -i * step }} transition={{ type: 'spring', stiffness: 60, damping: 16 }}>
          {modules.map((m, k) => (
            <div key={m.actor.vi} className="prism-face absolute inset-0 overflow-hidden rounded-2xl p-5 [backface-visibility:hidden]" style={{ transform: `rotateY(${k * step}deg) translateZ(${r}px)` }}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-lg font-semibold" style={{ color: accent }}>{pick(m.actor)}</p>
                <span className="font-mono text-2xs text-fg-3">{m.items.length} {t('nhóm chức năng', 'feature groups')}</span>
              </div>
              <ul className="mt-3 grid gap-1.5">
                {m.items.map((x, j) => (
                  <motion.li key={x.vi} className="flex gap-2.5 text-sm text-fg-2" initial={false} animate={k === i ? { opacity: 1, x: 0 } : { opacity: 0.35, x: 0 }} transition={{ delay: k === i ? 0.25 + j * 0.05 : 0 }}>
                    <span className="mt-[7px] size-1.5 shrink-0 rotate-45" style={{ background: accent }} />{pick(x)}
                  </motion.li>
                ))}
              </ul>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ v0.1.14: flip cards (decision → why, challenge → solution) */

export function FlipCards({ items, accent, front, back }: { items: { a: Loc; b: Loc }[]; accent: string; front: string; back: string }) {
  const [open, setOpen] = useState<Record<number, boolean>>({})
  return (
    <div className="grid gap-3 [perspective:1400px] md:grid-cols-2" style={{ ['--acc' as string]: accent }}>
      {items.map((x, k) => (
        <motion.button key={x.a.vi} onClick={() => setOpen((o) => ({ ...o, [k]: !o[k] }))} className="grid text-left [transform-style:preserve-3d]"
          initial={{ opacity: 0, rotateX: -30, y: 20 }} whileInView={{ opacity: 1, rotateX: 0, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: (k % 2) * 0.08, duration: 0.6 }}>
          <motion.div className="grid [transform-style:preserve-3d]" animate={{ rotateY: open[k] ? 180 : 0 }} transition={{ type: 'spring', stiffness: 90, damping: 15 }}>
            <div className="holo holo-hover flex min-h-[120px] flex-col rounded-2xl p-4 [grid-area:1/1] [backface-visibility:hidden]">
              <span className="font-mono text-2xs" style={{ color: accent }}>{front} · {String(k + 1).padStart(2, '0')}</span>
              <span className="mt-2 text-sm font-semibold">{pick(x.a)}</span>
              <span className="mt-auto pt-3 text-2xs text-fg-3">{back} ↻</span>
            </div>
            <div className="flex min-h-[120px] flex-col rounded-2xl p-4 text-white [grid-area:1/1] [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ background: `linear-gradient(140deg, ${accent}, color-mix(in srgb, ${accent} 55%, #000))` }}>
              <span className="font-mono text-2xs text-white/70">{back}</span>
              <span className="mt-2 text-sm leading-relaxed">{pick(x.b)}</span>
            </div>
          </motion.div>
        </motion.button>
      ))}
    </div>
  )
}
