import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight, ExternalLink, Move3d } from 'lucide-react'
import { pick, useT } from '@/i18n'
import { ProjectStatusBadge } from '@/components/ui'
import { Chip, icons } from '@/components/public/fx'
import { cn } from '@/lib/cn'
import type { PubProject } from '@/pages/public/shared'

/**
 * v0.1.13 project showcase: the projects stand on a slowly turning ring in 3D. Drag, scroll sideways,
 * use the arrows or click a side card to bring it forward; click the front card to open its docs.
 * The front card tilts with the pointer and its layers separate in depth.
 */
export function Carousel3D({ items }: { items: PubProject[] }) {
  const t = useT()
  const nav = useNavigate()
  const reduce = useReducedMotion()
  const n = items.length
  const step = 360 / Math.max(n, 3)
  const [w, setW] = useState(1200)
  useEffect(() => { const f = () => setW(window.innerWidth); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const cardW = w < 640 ? 250 : w < 1024 ? 300 : 340
  const R = Math.round(cardW / 2 / Math.tan(Math.PI / Math.max(n, 3)) + (w < 640 ? 40 : 90))

  const rot = useMotionValue(0)
  const [active, setActive] = useState(0)
  useMotionValueEvent(rot, 'change', (v) => { const k = ((Math.round(-v / step) % n) + n) % n; if (k !== active) setActive(k) })
  const idle = useRef(true)
  const to = (target: number) => animate(rot, target, { type: 'spring', stiffness: 70, damping: 16 })
  const goto = (k: number) => {
    // shortest way round to item k
    const cur = -rot.get() / step
    let d = ((k - cur) % n + n) % n
    if (d > n / 2) d -= n
    to(-(cur + d) * step)
  }
  const nudge = (d: number) => { idle.current = false; to((Math.round(rot.get() / step) - d) * step) }

  // gentle auto-advance until the visitor touches it
  useEffect(() => {
    if (reduce || n < 2) return
    const id = setInterval(() => { if (idle.current && !document.hidden) to((Math.round(rot.get() / step) - 1) * step) }, 5200)
    return () => clearInterval(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, step, reduce])

  // drag
  const drag = useRef<{ x: number; r: number; moved: boolean } | null>(null)
  const onDown = (e: React.PointerEvent) => { idle.current = false; drag.current = { x: e.clientX, r: rot.get(), moved: false }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }
  const onMove = (e: React.PointerEvent) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 4) d.moved = true; rot.set(d.r + dx * (180 / (R * Math.PI)) * 1.4) }
  const onUp = () => { const d = drag.current; drag.current = null; if (d?.moved) to(Math.round(rot.get() / step) * step) }
  const wheel = useRef(0)
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.2) return
    wheel.current += e.deltaX
    if (Math.abs(wheel.current) > 60) { nudge(wheel.current > 0 ? 1 : -1); wheel.current = 0 }
  }

  const cur = items[active]
  const acc = cur?.doc?.accent ?? 'var(--primary)'

  return (
    <div className="relative" style={{ ['--acc' as string]: acc }}>
      <div className="relative select-none [perspective:1600px] [perspective-origin:50%_35%]" style={{ height: Math.round(cardW * (cardW < 300 ? 1.5 : 1.32)) + 80, touchAction: 'pan-y' }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}
        onMouseEnter={() => { idle.current = false }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') nudge(1); if (e.key === 'ArrowLeft') nudge(-1); if (e.key === 'Enter' && cur) nav(`/projects/${cur.id}`) }}
        tabIndex={0} role="listbox" aria-label={t('Dự án, kéo để xoay', 'Projects, drag to turn')} aria-activedescendant={cur ? `pc-${cur.id}` : undefined}>
        {/* floor glow */}
        <div aria-hidden className="carousel-floor absolute inset-x-0 bottom-0 mx-auto h-[140px] max-w-[900px]" />
        <motion.div className="absolute top-6 left-1/2 [transform-style:preserve-3d]" style={{ width: cardW, marginLeft: -cardW / 2, rotateY: rot, z: -R }}>
          {items.map((p, i) => (
            <Card key={p.id} p={p} i={i} step={step} R={R} rot={rot} width={cardW} active={i === active}
              onClick={() => { if (drag.current?.moved) return; idle.current = false; if (i === active) nav(`/projects/${p.id}`); else goto(i) }} />
          ))}
        </motion.div>
      </div>

      {/* controls */}
      <div className="mt-2 flex items-center justify-center gap-3">
        <button onClick={() => nudge(-1)} aria-label={t('Dự án trước', 'Previous project')} className="grid size-10 place-items-center rounded-full border border-line bg-surface/80 backdrop-blur hover:border-line-strong"><ArrowLeft size={16} /></button>
        <div className="flex items-center gap-1.5">
          {items.map((p, i) => (
            <button key={p.id} onClick={() => { idle.current = false; goto(i) }} aria-label={p.name} className="grid h-6 place-items-center">
              <motion.span className="block h-1.5 rounded-full" animate={{ width: i === active ? 28 : 8, background: i === active ? (p.doc?.accent ?? 'var(--primary)') : 'var(--line-strong)' }} />
            </button>
          ))}
        </div>
        <button onClick={() => nudge(1)} aria-label={t('Dự án sau', 'Next project')} className="grid size-10 place-items-center rounded-full border border-line bg-surface/80 backdrop-blur hover:border-line-strong"><ArrowRight size={16} /></button>
      </div>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-2xs text-fg-3"><Move3d size={12} />{t('Kéo, cuộn ngang hoặc dùng phím ← → để xoay · nhấn thẻ phía trước để mở tài liệu', 'Drag, scroll sideways or use ← → to turn · click the front card to open its docs')}</p>

      {/* details of the front project */}
      <div className="relative mt-8 min-h-[220px]">
        <AnimatePresence mode="wait">
          {cur?.doc && (
            <motion.div key={cur.id} initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }} transition={{ duration: 0.4 }}
              className="grid gap-6 rounded-3xl border border-line bg-surface/70 p-5 backdrop-blur-md sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div>
                <div className="flex flex-wrap items-center gap-2"><ProjectStatusBadge s={cur.status} /><span className="text-xs text-fg-3">{pick(cur.doc.platform)}</span></div>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{cur.name}</p>
                <ul className="mt-3 grid gap-1.5">
                  {cur.doc.highlights.map((h, i) => <motion.li key={h.vi} className="flex gap-2 text-sm text-fg-2" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}><span className="mt-2 size-1.5 shrink-0 rounded-full" style={{ background: acc }} />{pick(h)}</motion.li>)}
                </ul>
              </div>
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-2">
                  {cur.doc.metrics.map((m, i) => (
                    <motion.div key={m.label.vi} className="rounded-xl border border-line bg-bg/50 px-3 py-2.5" initial={{ opacity: 0, rotateX: -60 }} animate={{ opacity: 1, rotateX: 0 }} transition={{ delay: 0.12 + i * 0.06 }}>
                      <p className="font-mono text-xl font-semibold" style={{ color: acc }}>{m.value}</p><p className="text-2xs text-fg-3">{pick(m.label)}</p>
                    </motion.div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">{cur.stack.map((s) => <Chip key={s}>{s}</Chip>)}</div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Link to={`/projects/${cur.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-white" style={{ background: acc }}>{t('Đọc tài liệu', 'Read the docs')}<ArrowUpRight size={14} /></Link>
                  {cur.demo && <a href={cur.demo} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-medium hover:border-line-strong"><ExternalLink size={14} />{t('Bản chạy thật', 'Live site')}</a>}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Card({ p, i, step, R, rot, width, active, onClick }: { p: PubProject; i: number; step: number; R: number; rot: MotionValue<number>; width: number; active: boolean; onClick: () => void }) {
  const d = p.doc!
  const Icon = icons[d.icon]
  // how far this card faces away from the viewer, 0 = front, 1 = back
  const away = useTransform(rot, (r) => { const a = (((i * step + r) % 360) + 540) % 360 - 180; return Math.abs(a) / 180 })
  const opacity = useTransform(away, [0, 0.5, 1], [1, 0.55, 0.15])
  const filter = useTransform(away, (a) => `blur(${Math.max(0, (a - 0.25) * 3)}px) saturate(${1 - a * 0.6})`)
  const [tilt, setTilt] = useState({ x: 0, y: 0 })
  const h = Math.round(width * (width < 300 ? 1.5 : 1.32))
  return (
    <motion.div id={`pc-${p.id}`} role="option" aria-selected={active} className="absolute top-0 left-0 [transform-style:preserve-3d]"
      style={{ width, height: h, transform: `rotateY(${i * step}deg) translateZ(${R}px)`, opacity, filter, backfaceVisibility: 'hidden' }}>
      <motion.button type="button" onClick={onClick}
        onPointerMove={(e) => { if (!active) return; const r = e.currentTarget.getBoundingClientRect(); setTilt({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }) }}
        onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        animate={{ rotateX: -tilt.y * 14, rotateY: tilt.x * 16, scale: active ? 1 : 0.92 }} transition={{ type: 'spring', stiffness: 160, damping: 16 }}
        className={cn('pcard group relative flex size-full flex-col overflow-hidden rounded-[22px] text-left [transform-style:preserve-3d]', active && 'is-active')}
        style={{ ['--acc' as string]: d.accent }}>
        {/* art with depth layers */}
        <div className="relative h-[46%] shrink-0 overflow-hidden [transform-style:preserve-3d]" style={{ background: `linear-gradient(140deg, color-mix(in srgb, ${d.accent} 34%, var(--surface)), color-mix(in srgb, ${d.accent} 8%, var(--surface)) 75%)` }}>
          <div className="grid-bg absolute inset-0 opacity-50 [mask-image:linear-gradient(160deg,#000,transparent_80%)]" />
          <svg className="pcard-orbit absolute -right-10 -bottom-16 h-[170%] w-auto opacity-40" viewBox="0 0 100 100" aria-hidden>
            <circle cx="50" cy="50" r="46" fill="none" stroke={d.accent} strokeWidth=".5" strokeDasharray="2 3" />
            <circle cx="50" cy="50" r="31" fill="none" stroke={d.accent} strokeWidth=".5" />
            <circle cx="50" cy="4" r="2" fill={d.accent} />
          </svg>
          <Icon strokeWidth={1.1} className="absolute right-5 bottom-4 size-20 transition-transform duration-500" style={{ color: d.accent, transform: `translateZ(50px) translate(${tilt.x * 14}px, ${tilt.y * 10}px)` }} />
          <span className="absolute top-4 left-4 font-mono text-[11px] text-fg-2" style={{ transform: 'translateZ(30px)' }}>{String(i + 1).padStart(2, '0')}</span>
        </div>
        <div className="flex flex-1 flex-col p-4 sm:p-5" style={{ transform: 'translateZ(24px)' }}>
          <div className="flex items-center gap-2"><ProjectStatusBadge s={p.status} /></div>
          <p className="mt-2 text-xl leading-tight font-semibold tracking-tight">{p.name}</p>
          <p className="mt-0.5 text-2xs text-fg-3">{pick(d.platform)}</p>
          <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-fg-2">{pick(d.tagline)}</p>
          <div className="mt-auto flex flex-wrap gap-1 pt-2">{p.stack.slice(0, 3).map((s) => <Chip key={s}>{s}</Chip>)}</div>
        </div>
        <span className="pcard-glare pointer-events-none absolute inset-0" style={{ background: `radial-gradient(300px circle at ${(tilt.x + 0.5) * 100}% ${(tilt.y + 0.5) * 100}%, rgb(255 255 255 / .16), transparent 60%)` }} aria-hidden />
      </motion.button>
    </motion.div>
  )
}

