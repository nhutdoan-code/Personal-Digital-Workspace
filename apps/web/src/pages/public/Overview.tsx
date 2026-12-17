import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Hand, MapPin, Mail, Phone } from 'lucide-react'
import { about, capabilities, hero, identity, stats, toolbox, yearNotes } from '@/data/profile'
import { profile } from '@/data/seed'
import { pick, useT } from '@/i18n'
import { CountUp, icons } from '@/components/public/fx'
import { Floaty } from '@/components/public/stage'
import { Planet, useFrame } from '@/components/public/space'
import { Portrait } from '@/components/public/Portrait'
import { useContact } from '@/components/public/ContactDock'
import { BrandIcon } from '@/components/BrandIcon'
import { useWS } from '@/store/ws'
import { cn } from '@/lib/cn'
import { usePubProjects, usePublicTitle, type PubProject } from './shared'

/**
 * v0.1.16 overview. At rest: a small portrait on the left, the name, and eight topics as planets
 * orbiting a soft point of light. Clicking a planet opens that topic in place: the portrait slides out
 * to the left, the planets move into the left part of the screen and turn the chosen one to the front,
 * and the right part fills with the topic, every item tied to the planet by a beam of light.
 * All text comes from data/profile.ts and the project list.
 */

type Item = { k?: string; title: ReactNode; body?: ReactNode; to?: string; href?: string; icon?: ReactNode; big?: boolean }
type Topic = { id: string; label: string; teaser: string; accent: string; ring?: boolean; lead?: ReactNode; items: Item[]; foot?: ReactNode }

const EASE = [0.16, 1, 0.3, 1] as const

export function PublicOverview() {
  const t = useT()
  usePublicTitle(t('Tổng quan', 'Overview'))
  const projects = usePubProjects()
  const topics = useTopics(projects)
  const [focus, setFocus] = useState<number | null>(null)
  const n = topics.length

  useEffect(() => {
    if (focus == null) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocus(null)
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setFocus((f) => ((f ?? 0) + 1) % n) }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setFocus((f) => ((f ?? 0) - 1 + n) % n) }
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [focus, n])

  return (
    <div className="relative">
      <Desktop topics={topics} focus={focus} setFocus={setFocus} />
      <Mobile topics={topics} focus={focus} setFocus={setFocus} />
    </div>
  )
}

/* ---------------------------------------------------------------- desktop */

function Desktop({ topics, focus, setFocus }: { topics: Topic[]; focus: number | null; setFocus: (f: number | null) => void }) {
  const t = useT()
  const reduce = useReducedMotion()
  const sec = useRef<HTMLElement>(null)
  const beams = useRef<SVGGElement>(null)
  const st = useRef({ focus: focus as number | null, at: 0 })
  const open = focus != null
  const tr = { duration: reduce ? 0 : 0.9, ease: [0.65, 0, 0.35, 1] as const }
  useEffect(() => { st.current.focus = focus; st.current.at = performance.now() }, [focus])

  // beams of light from the chosen planet to every item of the topic
  useFrame((_, now) => {
    const g = beams.current, el = sec.current
    if (!g || !el) return
    const f = st.current.focus
    const dots = f == null ? [] : Array.from(el.querySelectorAll<HTMLElement>('[data-beam]'))
    const planet = el.querySelector<HTMLElement>('.orbit-body.is-focus .planet')
    while (g.childNodes.length < dots.length) {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      p.setAttribute('fill', 'none'); p.setAttribute('pathLength', '1'); p.setAttribute('stroke-width', '1')
      g.appendChild(p)
    }
    const r = el.getBoundingClientRect()
    const pr = planet?.getBoundingClientRect()
    const ax = pr ? pr.left + pr.width / 2 - r.left : 0, ay = pr ? pr.top + pr.height / 2 - r.top : 0
    const tt = reduce ? 1 : Math.max(0, Math.min(1, (now - st.current.at - 500) / 1100))
    g.childNodes.forEach((node, i) => {
      const p = node as SVGPathElement
      const d = dots[i]
      if (!d || !pr) { p.style.opacity = '0'; return }
      const b = d.getBoundingClientRect()
      const x = b.left + b.width / 2 - r.left, y = b.top + b.height / 2 - r.top
      const mx = ax + (x - ax) * 0.55
      p.setAttribute('d', `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${mx.toFixed(1)} ${ay.toFixed(1)}, ${mx.toFixed(1)} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`)
      const k = Math.max(0, Math.min(1, tt * 1.8 - i * 0.09))
      p.setAttribute('stroke-dasharray', `${k} 1`)
      p.style.opacity = String(0.55 * Math.min(1, k * 3))
      p.setAttribute('stroke', topics[f!]?.accent ?? 'currentColor')
    })
  })

  return (
    <section ref={sec} className="relative hidden h-[calc(100dvh-96px)] min-h-[680px] lg:block" aria-label={t('Tổng quan', 'Overview')}>
      <svg className="pointer-events-none absolute inset-0 z-[5] size-full overflow-visible" aria-hidden><g ref={beams} /></svg>

      {/* small portrait, slides out to the left when a topic opens */}
      <motion.div className="absolute top-1/2 left-0 w-[21%] max-w-[300px]" initial={false} animate={open ? { x: '-130%', y: '-50%', opacity: 0 } : { x: 0, y: '-50%', opacity: 1 }} transition={tr}>
        <Portrait className="aspect-[4/5] h-auto w-full rounded-[22px]" style={{ minHeight: 0 }} />
        <p className="mt-3 text-2xs leading-relaxed text-fg-3">{pick(hero.status)}</p>
      </motion.div>

      <motion.div className="absolute top-0 left-[25%] right-0" initial={false} animate={open ? { opacity: 0, y: -24, pointerEvents: 'none' } : { opacity: 1, y: 0, pointerEvents: 'auto' }} transition={{ ...tr, duration: reduce ? 0 : 0.5 }}>
        <Heading />
      </motion.div>

      <motion.div className="absolute" initial={false} animate={open ? { left: '0%', width: '40%', top: 56, bottom: 24 } : { left: '25%', width: '75%', top: 120, bottom: 132 }} transition={tr}>
        <SolarSystem topics={topics} focus={focus} onOpen={(i) => setFocus(i)} />
      </motion.div>

      <motion.div className="absolute bottom-0 left-[25%] right-0" initial={false} animate={open ? { opacity: 0, y: 24, pointerEvents: 'none' } : { opacity: 1, y: 0, pointerEvents: 'auto' }} transition={{ ...tr, duration: reduce ? 0 : 0.5 }}>
        <Pitch onStart={() => setFocus(0)} />
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div key="bar" className="absolute top-0 left-0 z-20 flex items-center gap-4" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0, transition: { delay: 0.5 } }} exit={{ opacity: 0 }}>
            <button onClick={() => setFocus(null)} className="group inline-flex items-center gap-2 text-sm text-fg-2 hover:text-fg"><ArrowLeft size={15} className="transition-transform group-hover:-translate-x-0.5" />{t('Tất cả chủ đề', 'All topics')}</button>
            <span className="font-mono text-2xs text-fg-3">Esc · ← →</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="absolute inset-y-0 right-0 w-[56%]">
        <AnimatePresence mode="wait">
          {open && <TopicView key={topics[focus].id} topic={topics[focus]} i={focus} n={topics.length} onNext={() => setFocus((focus + 1) % topics.length)} nextLabel={topics[(focus + 1) % topics.length].label} />}
        </AnimatePresence>
      </div>
    </section>
  )
}

function Heading({ compact }: { compact?: boolean }) {
  return (
    <div className="relative">
      <motion.div className="flex flex-wrap items-center gap-2" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <span className="inline-flex items-center gap-2 rounded-full border border-ok/40 bg-ok-soft px-2.5 py-1 text-xs font-medium text-ok"><span className="dot-live size-1.5 rounded-full bg-ok" />{pick(hero.open)}</span>
        <span className="inline-flex items-center gap-1 text-xs text-fg-3"><MapPin size={12} />{pick(profile.location)}</span>
      </motion.div>
      <h1 className={cn('mt-3 overflow-hidden pb-[0.08em] font-[650] tracking-[-0.03em] whitespace-nowrap', compact ? 'text-[clamp(22px,6vw,32px)] leading-tight' : 'text-[clamp(32px,3vw,44px)] leading-none')}>
        <motion.span className="inline-block" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.15, ease: EASE }}>{profile.name}</motion.span>
      </h1>
      <motion.p className="mt-2 font-medium text-primary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}>{pick(hero.role)} <span className="font-mono text-xs font-normal text-fg-3">· {pick(hero.focus)}</span></motion.p>
    </div>
  )
}

function Pitch({ compact, onStart }: { compact?: boolean; onStart: () => void }) {
  const t = useT()
  const openContact = useContact((s) => s.setOpen)
  return (
    <motion.div className={cn('relative', compact && 'mt-5')} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
      <p className="max-w-[62ch] text-[15px] leading-relaxed text-fg-2">{pick(hero.pitch)}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={onStart} className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-on-primary">
          {t('Bắt đầu từ chủ đề đầu tiên', 'Start with the first topic')}<ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
        </button>
        <button onClick={() => openContact(true)} className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium hover:border-line-strong">{t('Liên hệ', 'Get in touch')}</button>
      </div>
    </motion.div>
  )
}

/* ---------------------------------------------------------------- the orbit */

function SolarSystem({ topics, focus, onOpen, small }: { topics: Topic[]; focus: number | null; onOpen: (i: number) => void; small?: boolean }) {
  const t = useT()
  const reduce = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const bodies = useRef<(HTMLButtonElement | null)[]>([])
  const beam = useRef<SVGLineElement>(null)
  const ring = useRef<SVGEllipseElement>(null)
  const ringBack = useRef<SVGEllipseElement>(null)
  const [hot, setHot] = useState(-1)
  const s = useRef({ a: -Math.PI / 2 + 0.35, v: 0, drag: false, lx: 0, moved: 0, px: 0, py: 0, tx: 0, ty: 0, hot: -1, focus: null as number | null })
  s.current.hot = hot
  s.current.focus = focus
  const n = topics.length

  useFrame((dt) => {
    const el = box.current
    if (!el || !el.offsetParent) return
    const st = s.current
    const w = el.clientWidth, h = el.clientHeight
    st.px += (st.tx - st.px) * 0.05; st.py += (st.ty - st.py) * 0.05
    const f = st.focus
    const cx = w / 2 + (f == null ? st.px * 24 : 0), cy = h * 0.5
    const Rx = w * (small ? 0.31 : f == null ? 0.36 : 0.3), Ry = h * (small ? 0.3 : f == null ? 0.27 + st.py * 0.05 : 0.36)
    if (f != null) {
      // turn the chosen planet to the right-hand side, closest to the text
      const target = -(f * Math.PI * 2) / n
      let diff = (target - st.a) % (Math.PI * 2)
      if (diff > Math.PI) diff -= Math.PI * 2
      if (diff < -Math.PI) diff += Math.PI * 2
      st.a += diff * Math.min(1, dt / (reduce ? 1 : 260))
      st.v = 0
    } else if (!st.drag) {
      const base = reduce || st.hot >= 0 ? 0 : 0.0001
      st.v += (base - st.v) * 0.04
      st.a += st.v * dt
    }
    for (const [r, k] of [[ring.current, 1], [ringBack.current, 0.55]] as const) {
      if (!r) continue
      r.setAttribute('cx', String(cx)); r.setAttribute('cy', String(cy)); r.setAttribute('rx', String(Rx * k)); r.setAttribute('ry', String(Ry * k))
    }
    for (let i = 0; i < n; i++) {
      const b = bodies.current[i]
      if (!b) continue
      const th = st.a + (i * Math.PI * 2) / n
      const sn = Math.sin(th), cs = Math.cos(th)
      const d = (sn + 1) / 2
      const x = cx + cs * Rx, y = cy + sn * Ry
      const chosen = i === f
      const sc = chosen ? 1.55 : (0.6 + d * 0.4) * (i === st.hot ? 1.1 : 1) * (f == null ? 1 : 0.85)
      b.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, ${small ? -18 : -26}px) scale(${sc})`
      b.style.zIndex = chosen ? '80' : String(sn > -0.15 ? 30 + Math.round(d * 20) : 5 + Math.round(d * 10))
      b.style.opacity = chosen ? '1' : String((0.45 + d * 0.55) * (f == null ? 1 : 0.7))
      b.style.filter = !chosen && d < 0.3 ? `blur(${(0.3 - d) * 5}px)` : ''
      b.style.setProperty('--d', chosen ? '1' : d.toFixed(3))
      b.style.setProperty('--lx', `${cs * (small ? 8 : 30)}%`)
      if (i === st.hot && beam.current) { beam.current.setAttribute('x1', String(cx)); beam.current.setAttribute('y1', String(cy)); beam.current.setAttribute('x2', String(x)); beam.current.setAttribute('y2', String(y)) }
    }
  })

  const down = (e: React.PointerEvent) => { const st = s.current; st.moved = 0; if (st.focus != null) return; st.drag = true; st.lx = e.clientX; st.v = 0 }
  const move = (e: React.PointerEvent) => {
    const st = s.current
    const r = box.current!.getBoundingClientRect()
    st.tx = (e.clientX - r.left) / r.width - 0.5; st.ty = (e.clientY - r.top) / r.height - 0.5
    if (!st.drag) return
    const dx = e.clientX - st.lx
    st.lx = e.clientX; st.moved += Math.abs(dx)
    st.a -= dx * 0.004; st.v = (-dx * 0.004) / 16
  }
  const up = () => { s.current.drag = false }

  return (
    <div ref={box} className={cn('relative size-full touch-pan-y select-none', focus == null && 'cursor-grab active:cursor-grabbing', focus != null && 'is-focus')} aria-label={t('Các chủ đề giới thiệu', 'Introduction topics')}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={() => { up(); s.current.tx = 0; s.current.ty = 0 }}>
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
        <ellipse ref={ringBack} fill="none" strokeWidth="1" strokeDasharray="2 6" className="star-path" />
        <ellipse ref={ring} fill="none" strokeWidth="1" className="star-path" />
        <line ref={beam} stroke={hot >= 0 && focus == null ? topics[hot]?.accent : 'transparent'} strokeWidth="1.2" strokeDasharray="3 5" />
      </svg>
      <span aria-hidden className={cn('orbit-core pointer-events-none absolute top-1/2 left-1/2 z-[25] -translate-x-1/2 -translate-y-1/2 rounded-full', small ? 'size-[64px]' : 'size-[90px]')} />
      {topics.map((tp, i) => (
        <button key={tp.id} ref={(el) => { bodies.current[i] = el }} aria-pressed={focus === i}
          className={cn('orbit-body', small ? 'w-[112px]' : 'w-[190px]', hot === i && 'is-hot', focus === i && 'is-focus')} style={{ ['--acc' as string]: tp.accent }}
          onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(-1)} onFocus={() => setHot(i)} onBlur={() => setHot(-1)}
          onClick={() => { if (s.current.moved < 6) onOpen(i) }}>
          <span className="relative"><span className="ob-ping" style={{ animationDelay: `${i * 0.33}s` }} /><Planet color={tp.accent} size={small ? 36 : 52} ring={tp.ring} spin={14 + i * 2} /></span>
          <span className="orbit-label mt-2 w-full text-center" style={{ translate: 'var(--lx) 0' }}>
            <span className="block font-mono text-[10px] text-fg-3">{String(i + 1).padStart(2, '0')}</span>
            <span className={cn('block leading-tight font-semibold tracking-tight', small ? 'text-[11.5px]' : 'text-[13.5px]')}>{tp.label}</span>
            {!small && <span className="orbit-teaser mt-1 line-clamp-2 text-[11.5px] leading-snug text-fg-2">{tp.teaser}</span>}
          </span>
        </button>
      ))}
      <AnimatePresence>
        {focus == null && !small && (
          <motion.p className="pointer-events-none absolute -top-6 right-0 flex items-center gap-2 text-xs text-fg-3" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 1.2 } }} exit={{ opacity: 0 }}>
            <Hand size={13} className="wiggle" />{t('Kéo để xoay, nhấn một hành tinh để mở chủ đề', 'Drag to spin, click a planet to open its topic')}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------------------------------------------------------------- a topic, opened in place */

function TopicView({ topic, i, n, onNext, nextLabel, compact }: { topic: Topic; i: number; n: number; onNext: () => void; nextLabel: string; compact?: boolean }) {
  const t = useT()
  const N = topic.items.length
  const rise = (k: number) => ({ initial: { opacity: 0, y: 22, filter: 'blur(6px)' }, animate: { opacity: 1, y: 0, filter: 'blur(0px)' }, transition: { delay: 0.35 + k * 0.06, duration: 0.7, ease: EASE } })
  return (
    <motion.article className={cn('flex flex-col', compact ? '' : 'h-full justify-center pr-1')} style={{ ['--acc' as string]: topic.accent }}
      exit={{ opacity: 0, x: 30, filter: 'blur(6px)', transition: { duration: 0.3 } }}>
      <motion.p {...rise(0)} className="font-mono text-xs" style={{ color: topic.accent }}>{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</motion.p>
      <h2 className="mt-1 overflow-hidden pb-[0.1em] text-[clamp(30px,3vw,46px)] leading-[1.05] font-[650] tracking-[-0.03em]">
        <motion.span className="inline-block" initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ delay: 0.25, duration: 0.8, ease: EASE }}>{topic.label}</motion.span>
      </h2>
      {topic.lead && <motion.div {...rise(1)} className="mt-3 max-w-[60ch] text-[16.5px] leading-relaxed text-fg-2">{topic.lead}</motion.div>}
      <ul className={cn('relative', compact ? 'mt-6 grid gap-5 border-l pl-5' : 'mt-7 grid gap-[clamp(10px,1.6vh,18px)]')} style={compact ? { borderColor: topic.accent } : undefined}>
        {topic.items.map((it, k) => {
          const bow = compact ? 0 : Math.round(Math.sin((Math.PI * (k + 0.5)) / N) * (N > 4 ? 64 : 40))
          const inner = (
            <>
              {!compact && <span data-beam aria-hidden className="absolute top-[0.55em] -left-5 size-2 rounded-full" style={{ background: topic.accent, boxShadow: `0 0 12px ${topic.accent}` }} />}
              {it.k && <span className="block font-mono text-[10.5px] tracking-wide text-fg-3">{it.k}</span>}
              <span className={cn('flex items-baseline gap-2', it.big ? 'font-mono text-[clamp(40px,4.4vw,64px)] leading-none font-semibold tracking-tighter' : 'text-[15.5px] leading-snug font-semibold')} style={it.big ? { color: topic.accent } : undefined}>
                {it.icon && <span className="relative top-[2px] shrink-0" style={{ color: topic.accent }}>{it.icon}</span>}
                <span className="min-w-0">{it.title}</span>
                {(it.to || it.href) && <ArrowUpRight size={15} className="shrink-0 text-fg-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
              </span>
              {it.body && <span className={cn('mt-0.5 block text-[13.5px] leading-snug text-fg-2', it.big && 'mt-1.5')}>{it.body}</span>}
            </>
          )
          return (
            <motion.li key={k} {...rise(2 + k)} className="relative max-w-[60ch]" style={{ marginLeft: bow }}>
              {it.to ? <Link to={it.to} className="group block hover:[&_span]:text-fg">{inner}</Link>
                : it.href ? <a href={it.href} target={it.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="group block">{inner}</a>
                : <div>{inner}</div>}
            </motion.li>
          )
        })}
      </ul>
      {topic.foot && <motion.div {...rise(3 + N)} className={cn('mt-7', !compact && 'pl-1')}>{topic.foot}</motion.div>}
      <motion.div {...rise(4 + N)} className="mt-6">
        <button onClick={onNext} className="group inline-flex items-center gap-2 text-sm font-medium" style={{ color: topic.accent }}>
          {t('Tiếp theo', 'Next')}: {nextLabel}<ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
        </button>
      </motion.div>
    </motion.article>
  )
}

/* ---------------------------------------------------------------- mobile */

function Mobile({ topics, focus, setFocus }: { topics: Topic[]; focus: number | null; setFocus: (f: number | null) => void }) {
  const t = useT()
  const open = focus != null
  useEffect(() => { if (open && window.innerWidth < 1024) window.scrollTo({ top: 0 }) }, [focus, open])
  return (
    <section className="lg:hidden">
      {!open ? (
        <>
          <div className="grid grid-cols-[96px_minmax(0,1fr)] items-end gap-4 sm:grid-cols-[130px_minmax(0,1fr)]">
            <Portrait className="aspect-[4/5] h-auto w-full rounded-2xl" style={{ minHeight: 0 }} />
            <Heading compact />
          </div>
          <Pitch compact onStart={() => setFocus(0)} />
          {/* v0.1.20: the planet system on phones and tablets too (drag to spin, tap to open), above the plain list */}
          <div className="relative -mx-4 mt-6 h-[clamp(340px,92vw,560px)] overflow-hidden px-2">
            <SolarSystem small topics={topics} focus={null} onOpen={(i) => setFocus(i)} />
          </div>
          <div className="relative mt-4 grid gap-3">
            {topics.map((s, i) => (
              <motion.button key={s.id} onClick={() => setFocus(i)} style={{ ['--acc' as string]: s.accent }} className="flex items-center gap-3 border-t border-line pt-3 text-left"
                initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-30px' }} transition={{ duration: 0.5 }}>
                <Floaty amp={4} dur={4 + (i % 3)} delay={i * 0.5}><Planet color={s.accent} size={38} ring={s.ring} /></Floaty>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold"><span className="mr-2 font-mono text-[10px] font-normal text-fg-3">{String(i + 1).padStart(2, '0')}</span>{s.label}</span>
                  <span className="mt-0.5 line-clamp-1 text-xs text-fg-2">{s.teaser}</span>
                </span>
                <ArrowUpRight size={15} className="shrink-0 text-fg-3" />
              </motion.button>
            ))}
          </div>
        </>
      ) : (
        <div>
          <button onClick={() => setFocus(null)} className="inline-flex items-center gap-2 text-sm text-fg-2"><ArrowLeft size={15} />{t('Tất cả chủ đề', 'All topics')}</button>
          <div className="scroll-x -mx-4 mt-4 flex gap-3 px-4 pt-3 pb-4 [scrollbar-width:none]">
            {topics.map((s, i) => (
              <button key={s.id} onClick={() => setFocus(i)} aria-pressed={focus === i} className={cn('flex shrink-0 flex-col items-center gap-1.5 transition-opacity', focus === i ? 'opacity-100' : 'opacity-45')}>
                <Planet color={s.accent} size={focus === i ? 40 : 30} ring={s.ring} />
                <span className="font-mono text-[10px]">{String(i + 1).padStart(2, '0')}</span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <TopicView key={topics[focus].id} compact topic={topics[focus]} i={focus} n={topics.length} onNext={() => setFocus((focus + 1) % topics.length)} nextLabel={topics[(focus + 1) % topics.length].label} />
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}

/* ---------------------------------------------------------------- the eight topics */

function useTopics(projects: PubProject[]): Topic[] {
  const t = useT()
  const links = useWS((s) => s.links)
  const openContact = useContact((s) => s.setOpen)
  return useMemo(() => {
    const featured = projects.filter((p) => p.doc?.featured).slice(0, 4)
    const thesis = projects.find((p) => p.id === 'personal-workspace')
    const email = links.find((l) => l.kind === 'email')?.label
    const phone = links.find((l) => l.kind === 'phone')?.label
    const github = links.find((l) => l.kind === 'github')?.url
    const [who, want, can] = identity
    const factIcon = (k: string) => { const I = icons[k]; return I ? <I size={15} /> : undefined }
    const more = (to: string, label: string) => <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-medium underline decoration-[var(--acc)] decoration-2 underline-offset-4">{label}<ArrowUpRight size={14} /></Link>

    const list: Topic[] = [
      {
        id: 'who', label: pick(who.q), teaser: pick(who.a), accent: '#0ea5e9', lead: pick(who.a),
        items: about.facts.map((f) => ({ k: pick(f.label), title: pick(f.value), icon: factIcon(f.icon) })),
        foot: more('/about', t('Đọc phần giới thiệu đầy đủ', 'Read the full introduction')),
      },
      {
        id: 'want', label: pick(want.q), teaser: pick(want.a), accent: '#8b5cf6', ring: true, lead: pick(want.a),
        items: [
          ...about.goals.map((g) => ({ k: pick(g.when), title: pick(g.what) })),
          { k: t('Quan tâm', 'Interests'), title: <span className="font-normal text-fg-2">{about.interests.map((x) => pick(x)).join('  ·  ')}</span> },
        ],
      },
      {
        id: 'can', label: pick(can.q), teaser: pick(can.a), accent: '#10b981', lead: pick(can.a),
        items: capabilities.map((c) => { const I = icons[c.icon]; return { title: pick(c.title), body: pick(c.body), icon: <I size={15} /> } }),
        foot: more('/skills', t('Xem bản đồ kỹ năng', 'See the skills map')),
      },
      {
        id: 'stats', label: t('Con số', 'In numbers'), teaser: stats.map((s) => `${s.value} ${pick(s.label)}`).join(' · '), accent: '#f59e0b', ring: true,
        lead: yearNotes[2026] && pick(yearNotes[2026]),
        items: stats.map((s) => ({ title: <CountUp to={s.value} />, body: pick(s.label), big: true })),
      },
      {
        id: 'projects', label: t('Dự án nổi bật', 'Featured projects'), teaser: featured.map((p) => p.name).join(' · '), accent: '#c2410c',
        lead: pick(about.paragraphs[0]),
        items: featured.filter((p) => p.doc).map((p) => ({ k: pick(p.doc!.platform), title: p.name, body: pick(p.doc!.tagline), to: `/projects/${p.id}` })),
        foot: more('/projects', t('Xem tất cả dự án', 'See all projects')),
      },
    ]
    if (thesis?.doc) {
      const d = thesis.doc
      list.push({
        id: 'now', label: t('Đang tập trung', 'Current focus'), teaser: `${t('Khoá luận', 'Thesis')} · ${thesis.name}`, accent: '#14b8a6',
        lead: <><span className="font-semibold text-fg">{t('Khoá luận', 'Thesis')} · {thesis.name}.</span> {pick(d.tagline)}</>,
        items: [...d.highlights.map((h) => ({ title: pick(h) })), { k: t('Công nghệ', 'Stack'), title: <span className="font-mono text-[13px] font-normal text-fg-2">{thesis.stack.join(' / ')}</span> }],
        foot: more(`/projects/${thesis.id}`, t('Đọc tài liệu khoá luận', 'Read the thesis docs')),
      })
    }
    list.push({
      id: 'stack', label: t('Công cụ hằng ngày', 'Daily toolbox'), teaser: toolbox.flatMap((g) => g.items).slice(0, 8).join(' · '), accent: '#6366f1', ring: true,
      lead: pick(hero.focus),
      items: toolbox.map((g) => ({ k: pick(g.group), title: <span className="font-mono text-[14px] font-medium">{g.items.join('  ·  ')}</span> })),
    }, {
      id: 'contact', label: t('Liên hệ', 'Contact'), teaser: [email, phone].filter(Boolean).join(' · '), accent: '#22c55e',
      lead: <>{pick(hero.open)}. {pick(hero.status)}.</>,
      items: [
        ...(email ? [{ k: 'Email', title: email, href: `mailto:${email}`, icon: <Mail size={15} /> }] : []),
        ...(phone ? [{ k: t('Điện thoại', 'Phone'), title: phone, href: `tel:${phone}`, icon: <Phone size={15} /> }] : []),
        ...(github ? [{ k: 'GitHub', title: github.replace('https://', ''), href: github, icon: <BrandIcon kind="github" size={15} /> }] : []),
        { k: t('Địa điểm', 'Location'), title: pick(profile.location), icon: <MapPin size={15} /> },
      ],
      foot: <button onClick={() => openContact(true)} className="inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-medium text-white" style={{ background: '#16a34a' }}>{t('Gửi lời nhắn', 'Send a message')}<ArrowRight size={14} /></button>,
    })
    return list
  }, [projects, links, t, openContact])
}
