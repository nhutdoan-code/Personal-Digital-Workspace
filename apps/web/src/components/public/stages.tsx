import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { ArrowUpRight, ChevronsDown } from 'lucide-react'
import { getLang, pick, useT } from '@/i18n'
import type { ProjectDoc } from '@/data/projectDocs'
import type { PubProject } from '@/pages/public/shared'
import { ProjectStatusBadge } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useFrame } from './space'

/**
 * v0.1.16 projects: each project is a short 3D story told by scrolling. The stage stays pinned to the
 * screen while the page scrolls underneath it, and the scroll position drives the scene: a train comes
 * from far away in the top left and grows until it bursts out of the bottom right corner, a dandelion
 * grows from a seed and blows its seeds at the viewer, a book flies in and turns its pages, a phone turns
 * round, parcels leave a marketplace, the camera flies through a knowledge graph. The highlights float in
 * as annotations at the moment of the story they belong to. All text comes from the project data.
 * Narrow screens: the scene plays as it scrolls past and the facts follow underneath.
 */

type StageProps = { p: PubProject; d: ProjectDoc; w: number; h: number; prog: MotionValue<number>; on: boolean; live: boolean; near?: boolean; mobile: boolean; idx: number; total: number }

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const seg = (v: number, a: number, b: number) => clamp01((v - a) / (b - a))
const ease = [0.16, 1, 0.3, 1] as const
/** Story length per scene, in viewport heights (desktop). */
// v0.1.19: about a fifth shorter, so every wheel turn visibly moves the story (no long stretches where nothing changes)
const LEN: Record<ProjectDoc['icon'], number> = { train: 280, leaf: 265, book: 250, phone: 235, mobile: 240, workspace: 250 }

/** Height of the sticky site header (one row on desktop, two on phones), published by the shell as --hdr. */
const hdr = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 64

/** 0 → 1 while the section scrolls through its pinned stage (phones too since v0.1.20). */
function useStageProgress(ref: React.RefObject<HTMLElement | null>, mobile: boolean) {
  const mv = useMotionValue(0)
  useEffect(() => {
    let raf = 0
    const f = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect(), vh = window.innerHeight
      const top = hdr()
      const v = (top - r.top) / Math.max(1, r.height - (vh - top))
      mv.set(clamp01(v))
    }
    const q = () => { if (!raf) raf = requestAnimationFrame(f) }
    f()
    window.addEventListener('scroll', q, { passive: true })
    window.addEventListener('resize', q)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', q); window.removeEventListener('resize', q) }
  }, [ref, mobile, mv])
  return mv
}

export function ProjectStage({ p, idx, total }: { p: PubProject; idx: number; total: number }) {
  const d = p.doc!
  const sec = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const on = useInView(box, { once: true, amount: 0.3 })
  const live = useInView(box)
  // WebGL scenes are built only around the viewport and freed when far away, so the page loads light
  const near = useInView(box, { margin: '150% 0px 150% 0px' })
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // phones, and tablets held upright (no room beside the scene for notes), use the phone layout
  const vw = typeof window === 'undefined' ? 0 : window.innerWidth, vh0 = typeof window === 'undefined' ? 0 : window.innerHeight
  const mobile = size.w > 0 && (size.w < 820 || (vw < 1100 && vh0 > vw * 1.15))
  const prog = useStageProgress(sec, mobile)
  const gl = useGL(d.icon)
  const S = gl ? GLStage : stages[d.icon] ?? GraphStage
  return (
    <>
    <section ref={sec} id={`p-${p.id}`} aria-label={p.name} className="relative left-1/2 w-screen -translate-x-1/2 scroll-mt-16" style={{ ['--acc' as string]: d.accent, height: !size.w ? undefined : `${Math.round((LEN[d.icon] ?? 300) * (mobile ? 0.6 : 1))}vh` }}>
      {/* v0.1.20: phones pin the scene full-screen too (a shorter story), so the 3D plays as on desktop */}
      <div ref={box} className={cn('sticky overflow-hidden', mobile ? 'top-[var(--hdr,104px)] h-[calc(100svh-var(--hdr,104px))] min-h-[420px]' : 'top-16 h-[calc(100dvh-64px)] min-h-[620px]')}>
        <div aria-hidden className="stage-glow pointer-events-none absolute inset-0" />
        {size.w > 0 && <S p={p} d={d} w={size.w} h={size.h} prog={prog} on={on} live={live} near={near} mobile={mobile} idx={idx} total={total} />}
        {size.w > 0 && <StoryBar prog={prog} />}
      </div>
    </section>
    {/* the full facts follow the pinned scene (outside the section, so they never slide over it) */}
    {mobile && <div className="relative left-1/2 w-screen -translate-x-1/2 bg-bg" style={{ ['--acc' as string]: d.accent }}><MobileFacts p={p} d={d} idx={idx} total={total} /></div>}
    </>
  )
}

/* ---------------------------------------------------------------- shared pieces */

/** A hairline at the bottom that fills as the story plays, with a scroll hint at the start. */
function StoryBar({ prog }: { prog: MotionValue<number> }) {
  const t = useT()
  const hint = useTransform(prog, [0, 0.06], [1, 0])
  return (
    <>
      <motion.div aria-hidden className="absolute bottom-0 left-0 z-20 h-[2px] w-full origin-left" style={{ scaleX: prog, background: 'var(--acc)' }} />
      <motion.p className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 text-xs text-fg-3" style={{ opacity: hint }}>
        <ChevronsDown size={14} className="wiggle" />{t('Cuộn để xem câu chuyện', 'Scroll to play the story')}
      </motion.p>
    </>
  )
}

function Title({ p, d, idx, total, on, style, className }: { p: PubProject; d: ProjectDoc; idx: number; total: number; on: boolean; style?: CSSProperties; className?: string }) {
  const t = useT()
  const show = (k: number) => ({ initial: { opacity: 0, y: 24 }, animate: on ? { opacity: 1, y: 0 } : {}, transition: { delay: 0.1 + k * 0.08, duration: 0.8, ease } })
  return (
    <div className={cn('absolute z-20 max-w-[min(440px,40vw)]', className)} style={style}>
      <motion.p {...show(0)} className="flex flex-wrap items-center gap-2 font-mono text-xs text-fg-3"><span style={{ color: d.accent }}>{String(idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span><ProjectStatusBadge s={p.status} /><span>{pick(d.platform)}</span></motion.p>
      <motion.h2 {...show(1)} className="mt-2 text-[clamp(32px,3.8vw,56px)] leading-[0.98] font-[650] tracking-[-0.035em]">{p.name}</motion.h2>
      <motion.p {...show(2)} className="mt-3 text-[15px] leading-relaxed text-fg-2">{pick(d.tagline)}</motion.p>
      <motion.p {...show(3)} className="mt-3 font-mono text-[11.5px] leading-relaxed text-fg-3">{p.stack.join(' / ')}</motion.p>
      <motion.div {...show(4)} className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link to={`/projects/${p.id}`} className="group inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-white" style={{ background: d.accent }}>{t('Đọc tài liệu', 'Read the docs')}<ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>
        {p.demo && <a href={p.demo} target="_blank" rel="noreferrer" className="text-sm font-medium underline decoration-[var(--acc)] decoration-2 underline-offset-4 hover:text-[var(--acc)]">{p.demo.replace(/^https?:\/\//, '').replace(/\/$/, '')} ↗</a>}
      </motion.div>
    </div>
  )
}

/** Plain floating text with a mono index; it drifts gently once it has arrived. */
function NoteText({ k, children, side = 'right' }: { k?: string; children: ReactNode; side?: 'left' | 'right' }) {
  return (
    <span className={cn('note-float block text-[14px] leading-snug text-fg', side === 'left' && 'text-right')} style={{ animationDelay: `${(Number(k) || 0) * -1.3}s` }}>
      {k && <span className="mb-1 block font-mono text-[10.5px] tracking-wide" style={{ color: 'var(--acc)' }}>{k}</span>}
      {children}
    </span>
  )
}

/** An annotation: a dot on the picture, a leader line, and floating text, revealed by `show` (0 → 1). */
function Note({ ax, ay, nx, ny, show, side = 'right', width = 230, k, children, valign = 'middle' }: { ax: number; ay: number; nx: number; ny: number; show: MotionValue<number>; side?: 'left' | 'right'; width?: number; k?: string; children: ReactNode; valign?: 'top' | 'middle' | 'bottom' }) {
  const ty = valign === 'top' ? '0%' : valign === 'bottom' ? '-100%' : '-50%'
  const x = useTransform(show, [0, 1], [side === 'left' ? 22 : -22, 0])
  return (
    <>
      <svg className="pointer-events-none absolute top-0 left-0 z-10 overflow-visible" width="1" height="1" aria-hidden>
        <motion.line x1={ax} y1={ay} x2={nx} y2={ny} stroke="var(--acc)" strokeOpacity="0.7" strokeWidth="1" style={{ pathLength: show, opacity: show }} />
        <motion.circle cx={ax} cy={ay} r="4" fill="var(--acc)" style={{ scale: show }} />
        <motion.circle cx={ax} cy={ay} r="4" fill="none" stroke="var(--acc)" className="note-ping" style={{ opacity: show }} />
      </svg>
      <motion.div className="absolute z-10" style={{ left: nx, top: ny, width, translate: `${side === 'left' ? 'calc(-100% - 12px)' : '12px'} ${ty}`, opacity: show, x }}>
        <NoteText k={k} side={side}>{children}</NoteText>
      </motion.div>
    </>
  )
}

/** A floating annotation without a leader (for scenes whose anchors move in 3D). */
function Float({ show, style, k, children, side = 'right', width = 240 }: { show: MotionValue<number>; style: CSSProperties; k?: string; children: ReactNode; side?: 'left' | 'right'; width?: number }) {
  const y = useTransform(show, [0, 1], [26, 0])
  const blur = useTransform(show, (v) => `blur(${(1 - v) * 6}px)`)
  return (
    <motion.div className="absolute z-10" style={{ ...style, width, opacity: show, y, filter: blur }}>
      <span className={cn('mb-2 block h-px w-10', side === 'left' && 'ml-auto')} style={{ background: 'var(--acc)' }} />
      <NoteText k={k} side={side}>{children}</NoteText>
    </motion.div>
  )
}

function Metrics({ d, show, className, style, light }: { d: ProjectDoc; show: MotionValue<number>; className?: string; style?: CSSProperties; light?: boolean }) {
  const y = useTransform(show, [0, 1], [20, 0])
  return (
    <motion.div className={cn('note-halo absolute z-10 flex gap-8', className)} style={{ ...style, opacity: show, y }}>
      {d.metrics.map((m) => (
        <div key={m.label.vi}>
          <p className="font-mono text-[clamp(24px,2.4vw,38px)] leading-none font-semibold tracking-tight" style={{ color: 'var(--acc)' }}>{m.value}</p>
          <p className={cn('mt-1 text-xs', light ? 'text-[#8a7a62]' : 'text-fg-3')}>{pick(m.label)}</p>
        </div>
      ))}
    </motion.div>
  )
}

function MobileFacts({ p, d, idx, total }: { p: PubProject; d: ProjectDoc; idx: number; total: number }) {
  const t = useT()
  return (
    <div className="relative px-4 pt-2 pb-14 sm:px-6">
      <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-fg-3"><span style={{ color: d.accent }}>{String(idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span><ProjectStatusBadge s={p.status} /><span>{pick(d.platform)}</span></p>
      <h2 className="mt-2 text-[32px] leading-none font-[650] tracking-[-0.03em]">{p.name}</h2>
      <p className="mt-2 text-[15px] text-fg-2">{pick(d.tagline)}</p>
      <ul className="mt-4 grid gap-2 border-l pl-4" style={{ borderColor: d.accent }}>
        {d.highlights.map((h) => <li key={h.vi} className="text-sm text-fg-2">{pick(h)}</li>)}
      </ul>
      <div className="mt-5 grid grid-cols-2 gap-4">{d.metrics.map((m) => <div key={m.label.vi}><p className="font-mono text-2xl font-semibold" style={{ color: d.accent }}>{m.value}</p><p className="text-xs text-fg-3">{pick(m.label)}</p></div>)}</div>
      <p className="mt-4 font-mono text-[11px] text-fg-3">{p.stack.join(' / ')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Link to={`/projects/${p.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-white" style={{ background: d.accent }}>{t('Đọc tài liệu', 'Read the docs')}<ArrowUpRight size={15} /></Link>
        {p.demo && <a href={p.demo} target="_blank" rel="noreferrer" className="text-sm font-medium underline decoration-2 underline-offset-4" style={{ textDecorationColor: d.accent }}>{p.demo.replace(/^https?:\/\//, '').replace(/\/$/, '')} ↗</a>}
      </div>
    </div>
  )
}

/** Maps a scroll window [a, b] of the story to 0 → 1. */
const useSeg = (prog: MotionValue<number>, a: number, b: number) => useTransform(prog, [a, b], [0, 1])

/* ---------------------------------------------------------------- train: comes from far away and bursts out of the screen */

type Pt = [number, number]
type TrackPoint = { x: number; y: number; nx: number; ny: number; k: number; z: number }

/**
 * The track is a curve on screen from the top left (far) to past the bottom right (near). Everything on
 * it is scaled by k(u), which grows exponentially along the curve, and distance along the real track is
 * screen length divided by k: sleepers bunch up in the distance and spread out up close, and a carriage
 * grows as it comes towards the viewer. Perspective without a 3D engine.
 */
function trainGeo(w: number, h: number, mobile: boolean) {
  const P: Pt[] = (mobile ? [[0.1, 0.06], [0.62, 0.1], [0.12, 0.62], [1.02, 1.02]] : [[0.07, 0.1], [0.38, 0.06], [0.42, 0.6], [1.0, 1.02]]).map(([x, y]) => [x * w, y * h])
  const kf = (mobile ? 0.03 : 0.017) * w, kn = (mobile ? 0.2 : 0.14) * w
  const UMAX = 1.8, UT = 4
  const raw = (u: number) => {
    const c = Math.min(u, 1), m = 1 - c
    let x = m * m * m * P[0][0] + 3 * m * m * c * P[1][0] + 3 * m * c * c * P[2][0] + c * c * c * P[3][0]
    let y = m * m * m * P[0][1] + 3 * m * m * c * P[1][1] + 3 * m * c * c * P[2][1] + c * c * c * P[3][1]
    const dx = 3 * m * m * (P[1][0] - P[0][0]) + 6 * m * c * (P[2][0] - P[1][0]) + 3 * c * c * (P[3][0] - P[2][0])
    const dy = 3 * m * m * (P[1][1] - P[0][1]) + 6 * m * c * (P[2][1] - P[1][1]) + 3 * c * c * (P[3][1] - P[2][1])
    if (u > 1) { x += dx * (u - 1); y += dy * (u - 1) }
    return { x, y, dx, dy }
  }
  const kAt = (u: number) => kf * (kn / kf) ** u
  const atU = (u: number): TrackPoint => { const r = raw(u), n = Math.hypot(r.dx, r.dy) || 1; return { x: r.x, y: r.y, nx: -r.dy / n, ny: r.dx / n, k: kAt(u), z: u } }
  // cumulative real distance along the track
  const M = 900, U: number[] = [], W: number[] = []
  let acc = 0
  for (let i = 0; i <= M; i++) { const u = (i / M) * UT; if (i) { const r = raw(u); acc += (Math.hypot(r.dx, r.dy) * (UT / M)) / kAt(u) } U.push(u); W.push(acc) }
  const uAt = (wd: number) => {
    if (wd <= 0) return 0
    if (wd >= W[M]) return UT
    let lo = 0, hi = M
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (W[mid] < wd) lo = mid; else hi = mid }
    return U[lo] + ((wd - W[lo]) / (W[hi] - W[lo] || 1)) * (U[hi] - U[lo])
  }
  const wAtU = (u: number) => W[Math.min(M, Math.round((u / UT) * M))]
  const at = (wd: number) => atU(uAt(wd))
  const side = (q: TrackPoint, o: number): Pt => [q.x + q.nx * o * q.k, q.y + q.ny * o * q.k]
  const us = Array.from({ length: 180 }, (_, i) => (i / 179) * UMAX)
  const poly = (a: number, b: number, list = us) => {
    const qs = list.map(atU)
    return 'M' + qs.map((q) => side(q, a).map((v) => v.toFixed(1)).join(' ')).join('L') + 'L' + qs.reverse().map((q) => side(q, b).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z'
  }
  const sleepers: string[] = []
  for (let d = 0, e = wAtU(UMAX); d < e; d += 0.5) {
    const a = at(d - 0.08), b = at(d + 0.08)
    const pts = [side(a, -0.7), side(b, -0.7), side(b, 0.7), side(a, 0.7)]
    sleepers.push('M' + pts.map((v) => v.map((c) => c.toFixed(1)).join(' ')).join('L') + 'Z')
  }
  const poles: { x1: number; y1: number; x2: number; y2: number; ax: number; ay: number; o: number }[] = []
  for (let d = 0.4, e = wAtU(UMAX); d < e; d += 3.2) {
    const q = at(d)
    const [bx, by] = side(q, -1.5)
    const [tx] = side(q, -0.1)
    poles.push({ x1: bx, y1: by, x2: bx, y2: by - 2.9 * q.k, ax: tx, ay: by - 2.75 * q.k, o: clamp01(0.35 + q.z) })
  }
  return { P, at, side, wAtU, uAt, bed: poly(-0.82, 0.82), railA: poly(-0.5, -0.42), railB: poly(0.42, 0.5), sleepers: sleepers.join(''), poles, reveal: (r: number) => poly(-1.4, 1.4, us.filter((u) => u <= r * UMAX)) }
}

const fmt = (ps: Pt[]) => ps.map((v) => `${v[0].toFixed(1)},${v[1].toFixed(1)}`).join(' ')

function TrainStage({ p, d, w, h, prog, on, live, mobile, idx, total }: StageProps) {
  const mShow = useSeg(prog, 0.12, 0.22)
  const reduce = useReducedMotion()
  const geo = useMemo(() => trainGeo(w, h, mobile), [w, h, mobile])
  const N = 5
  const cars = useRef<(SVGGElement | null)[]>([])
  const clip = useRef<SVGPathElement>(null)
  const notes = useRef<{ line: SVGLineElement | null; dot: SVGCircleElement | null; text: HTMLDivElement | null }[]>([])
  const glow = useRef<SVGCircleElement>(null)
  const st = useRef({ v: -1, t0: 0, rev: 0 })
  const notePos: Pt[] = mobile ? [] : [[0.6, 0.2], [0.76, 0.31], [0.62, 0.43], [0.76, 0.55]].map(([x, y]) => [x * w, y * h])
  const highlights = d.highlights.slice(0, 4)

  useFrame((dt, now) => {
    const s = st.current
    const target = prog.get()
    s.v = s.v < 0 ? target : s.v + (target - s.v) * Math.min(1, dt / 130)
    const v = s.v
    // the track lays itself from the far end the first time the stage is seen
    if (on && s.rev < 1) {
      if (!s.t0) s.t0 = now
      s.rev = reduce ? 1 : Math.min(1, (now - s.t0) / 1500)
      clip.current?.setAttribute('d', s.rev >= 1 ? geo.reveal(1) : geo.reveal(1 - (1 - s.rev) ** 3))
    }
    const LEN = 1.5, GAP = 0.2
    // most of the story the train runs across the screen, then it bursts out of the bottom right corner
    const mid = geo.wAtU(0.74), end = geo.wAtU(1.5) + N * (LEN + GAP)
    const head = v < 0.8 ? mid * seg(v, 0.03, 0.8) : mid + (end - mid) * seg(v, 0.8, 0.95) ** 1.5
    const away = seg(v, 0.8, 0.85)
    const hw = 0.48, lift = 0.16, H = 1.12
    for (let i = 0; i < N; i++) {
      const g = cars.current[i]
      if (!g) continue
      const sf = head - i * (LEN + GAP), sb = sf - LEN
      if (sf <= 0.02 || geo.uAt(sb) >= 1.5) { g.style.display = 'none'; if (i > 0 && notes.current[i - 1]?.line) notes.current[i - 1].line!.style.display = 'none'; continue }
      g.style.display = ''
      const F = geo.at(sf), B = geo.at(Math.max(sb, 0))
      const S = (q: TrackPoint, o: number) => geo.side(q, o)
      const up = (pt: Pt, k: number, hh: number): Pt => [pt[0], pt[1] - hh * k]
      const Bl = S(B, -hw), Br = S(B, hw), Fl = S(F, -hw), Fr = S(F, hw)
      const sideAt = (u: number, vv: number): Pt => { const k = B.k + (F.k - B.k) * u; return up([Br[0] + (Fr[0] - Br[0]) * u, Br[1] + (Fr[1] - Br[1]) * u], k, lift + vv * (H - lift)) }
      const frontAt = (u: number, vv: number): Pt => up([Fl[0] + (Fr[0] - Fl[0]) * u, Fl[1] + (Fr[1] - Fl[1]) * u], F.k, lift + vv * (H - lift))
      const el = g.children
      ;(el[0] as SVGPolygonElement).setAttribute('points', fmt([S(B, -hw - 0.12), S(F, -hw - 0.12), S(F, hw + 0.2), S(B, hw + 0.2)]))
      ;(el[1] as SVGPolygonElement).setAttribute('points', fmt([sideAt(0, 0), sideAt(1, 0), sideAt(1, 1), sideAt(0, 1)]))
      ;(el[2] as SVGPolygonElement).setAttribute('points', fmt([sideAt(0, 0.2), sideAt(1, 0.2), sideAt(1, 0.3), sideAt(0, 0.3)]))
      for (let j = 0; j < 4; j++) {
        const u0 = 0.07 + j * 0.225, u1 = u0 + 0.17
        ;(el[3 + j] as SVGPolygonElement).setAttribute('points', fmt([sideAt(u0, 0.5), sideAt(u1, 0.5), sideAt(u1, 0.84), sideAt(u0, 0.84)]))
      }
      ;(el[7] as SVGPolygonElement).setAttribute('points', fmt([up(Bl, B.k, H), up(Fl, F.k, H), up(Fr, F.k, H), up(Br, B.k, H)]))
      ;(el[8] as SVGPolygonElement).setAttribute('points', fmt([frontAt(0, 0), frontAt(1, 0), frontAt(1, 1), frontAt(0, 1)]))
      if (i === 0) {
        ;(el[9] as SVGPolygonElement).setAttribute('points', fmt([frontAt(0.12, 0.55), frontAt(0.88, 0.55), frontAt(0.88, 0.88), frontAt(0.12, 0.88)]))
        const l1 = frontAt(0.2, 0.22), l2 = frontAt(0.8, 0.22)
        for (const [c, q] of [[el[10], l1], [el[11], l2]] as const) { c.setAttribute('cx', String(q[0])); c.setAttribute('cy', String(q[1])); c.setAttribute('r', String(Math.max(1.2, 0.07 * F.k))) }
        const gl = glow.current
        if (gl) { const c = frontAt(0.5, 0.25); gl.setAttribute('cx', String(c[0])); gl.setAttribute('cy', String(c[1])); gl.setAttribute('r', String(1.1 * F.k)); gl.style.opacity = String(clamp01((F.z - 0.55) / 0.5) * 0.9) }
      }
      // leader line from the note to the roof of this carriage
      if (i > 0 && i <= highlights.length && notePos.length) {
        const n = notes.current[i - 1]
        const show = seg(v, 0.3 + (i - 1) * 0.1, 0.38 + (i - 1) * 0.1) * (1 - away)
        const roof = up([(Bl[0] + Fr[0]) / 2, (Bl[1] + Fr[1]) / 2], (B.k + F.k) / 2, H)
        if (n?.line && n.dot) {
          n.line.style.display = ''
          n.line.setAttribute('x1', String(roof[0])); n.line.setAttribute('y1', String(roof[1]))
          n.line.setAttribute('x2', String(notePos[i - 1][0])); n.line.setAttribute('y2', String(notePos[i - 1][1]))
          n.line.style.opacity = String(show * 0.75)
          n.dot.setAttribute('cx', String(roof[0])); n.dot.setAttribute('cy', String(roof[1])); n.dot.style.opacity = String(show)
        }
      }
    }
    notes.current.forEach((n, k) => {
      if (!n?.text) return
      const mid = seg(v, 0.3 + k * 0.1, 0.38 + k * 0.1) * (1 - away)
      const show = Math.max(mid, seg(v, 0.93 + k * 0.012, 0.97 + k * 0.01))
      if (mid === 0 && n.line) n.line.style.opacity = '0'
      n.text.style.opacity = String(show)
      n.text.style.transform = `translate(${(1 - show) * -24}px, -50%)`
    })
  }, live || st.current.v < 0)

  return (
    <>
      <svg className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <clipPath id={`trk-${p.id}`}><path ref={clip} d="M0 0Z" /></clipPath>
          <linearGradient id={`trf-${p.id}`} gradientUnits="userSpaceOnUse" x1={geo.P[0][0]} y1={geo.P[0][1]} x2={geo.P[0][0] + w * 0.3} y2={geo.P[0][1] + h * 0.3}>
            <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="1" />
          </linearGradient>
          <mask id={`trm-${p.id}`}><rect width={w} height={h} fill={`url(#trf-${p.id})`} /></mask>
          <radialGradient id={`trg-${p.id}`}><stop offset="0" stopColor="#fffbe6" stopOpacity="1" /><stop offset="0.25" stopColor="#ffe9a8" stopOpacity="0.55" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        </defs>
        <g clipPath={`url(#trk-${p.id})`} mask={`url(#trm-${p.id})`}>
          <path d={geo.bed} className="tr-bed" />
          <path d={geo.sleepers} className="tr-sleeper" />
          <path d={geo.railA} className="tr-rail" />
          <path d={geo.railB} className="tr-rail" />
          {geo.poles.map((q, i) => <g key={i} className="tr-pole" style={{ opacity: q.o }}><line x1={q.x1} y1={q.y1} x2={q.x2} y2={q.y2} /><line x1={q.x2} y1={q.ay} x2={q.ax} y2={q.ay} /></g>)}
        </g>
        {Array.from({ length: N }, (_, k) => N - 1 - k).map((i) => (
          <g key={i} ref={(el) => { cars.current[i] = el }} style={{ display: 'none' }} className={cn('tr-car', i === 0 && 'is-loco')}>
            <polygon className="tr-shadow" /><polygon className="tr-side" /><polygon className="tr-stripe" />
            <polygon className="tr-win" /><polygon className="tr-win" /><polygon className="tr-win" /><polygon className="tr-win" />
            <polygon className="tr-roof" /><polygon className="tr-front" />
            {i === 0 && <><polygon className="tr-shield" /><circle className="tr-lamp" /><circle className="tr-lamp" /></>}
          </g>
        ))}
        <circle ref={glow} fill={`url(#trg-${p.id})`} style={{ opacity: 0, mixBlendMode: 'screen' }} />
        {!mobile && highlights.map((_, k) => (
          <g key={k}>
            <line ref={(el) => { (notes.current[k] ??= { line: null, dot: null, text: null }).line = el }} stroke="var(--acc)" strokeWidth="1" style={{ opacity: 0 }} />
            <circle ref={(el) => { (notes.current[k] ??= { line: null, dot: null, text: null }).dot = el }} r="4" fill="var(--acc)" style={{ opacity: 0 }} />
          </g>
        ))}
      </svg>
      {!mobile && (
        <>
          {highlights.map((x, k) => (
            <div key={x.vi} ref={(el) => { (notes.current[k] ??= { line: null, dot: null, text: null }).text = el }} className="absolute z-10 w-[230px] pl-3" style={{ left: notePos[k][0], top: notePos[k][1], opacity: 0 }}>
              <NoteText k={String(k + 1).padStart(2, '0')}>{pick(x)}</NoteText>
            </div>
          ))}
          <Title p={p} d={d} idx={idx} total={total} on={on} style={{ left: w * 0.05, bottom: h * 0.1 }} />
          <Metrics d={d} show={mShow} className="top-[6%] right-[5%] text-right" />
        </>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- dandelion: seed → roots → stem → leaves → flower → seeds fly at you */

function Root({ prog, i, d }: { prog: MotionValue<number>; i: number; d: string }) {
  const l = useSeg(prog, 0.08 + i * 0.02, 0.2 + i * 0.02)
  return <motion.path d={d} className="dl-root" fill="none" style={{ pathLength: l }} />
}
function Leaf({ prog, a, d, origin }: { prog: MotionValue<number>; a: number; d: string; origin: string }) {
  const s = useSeg(prog, a, a + 0.08)
  return <motion.path d={d} className="dl-leaf" style={{ transformOrigin: origin, scale: s }} />
}
function Seed({ prog, i, a, l, R }: { prog: MotionValue<number>; i: number; a: number; l: number; R: number }) {
  const s = useSeg(prog, 0.5 + i * 0.0026, 0.55 + i * 0.0026)
  return (
    <motion.g style={{ scale: s, opacity: s }}>
      <line x1={Math.cos(a) * 6} y1={Math.sin(a) * 6} x2={Math.cos(a) * l} y2={Math.sin(a) * l} className="dl-thread" />
      {[-0.6, -0.3, 0, 0.3, 0.6].map((f) => <line key={f} x1={Math.cos(a) * l} y1={Math.sin(a) * l} x2={Math.cos(a) * l + Math.cos(a + f) * R * 0.2} y2={Math.sin(a) * l + Math.sin(a + f) * R * 0.2} className="dl-pappus" />)}
    </motion.g>
  )
}
/** A seed that leaves the flower and flies towards the viewer, growing until it leaves the screen. */
function Flier({ prog, x, y, dx, dy, j }: { prog: MotionValue<number>; x: number; y: number; dx: number; dy: number; j: number }) {
  const a = 0.66 + (j % 9) * 0.022
  const t = useSeg(prog, a, Math.min(1, a + 0.24))
  const transform = useTransform(t, (v) => `translate(-50%, -50%) translate(${dx * v * v}px, ${dy * v + -60 * Math.sin(v * 3 + j)}px) rotate(${(j % 2 ? 1 : -1) * v * 40}deg) scale(${1 + v * v * (2.5 + (j % 4) * 1.4)})`)
  const opacity = useTransform(t, [0, 0.06, 0.8, 1], [0, 1, 1, 0])
  const filter = useTransform(t, (v) => `blur(${Math.max(0, v - 0.6) * (2 + (j % 3))}px)`)
  return (
    <motion.span aria-hidden className="absolute" style={{ left: x, top: y, transform, opacity, filter }}>
      <svg width="30" height="30" viewBox="-15 -15 30 30"><line x1="0" y1="12" x2="0" y2="-4" className="dl-thread" />{[-50, -25, 0, 25, 50].map((a) => <line key={a} x1="0" y1="-4" x2={11 * Math.sin((a * Math.PI) / 180)} y2={-4 - 10 * Math.cos((a * Math.PI) / 180)} className="dl-pappus" />)}</svg>
    </motion.span>
  )
}

function DandelionStage({ p, d, w, h, prog, on, live, mobile, idx, total }: StageProps) {
  const mShow = useSeg(prog, 0.66, 0.74)
  const reduce = useReducedMotion()
  const gy = h * (mobile ? 0.86 : 0.82)
  const x = w * (mobile ? 0.5 : 0.6)
  const H = h * (mobile ? 0.62 : 0.6)
  const R = H * 0.22
  const top = gy - H
  const stem = `M ${x} ${gy} C ${x - H * 0.08} ${gy - H * 0.35}, ${x + H * 0.07} ${gy - H * 0.7}, ${x} ${top}`
  const seeds = Array.from({ length: 52 }, (_, i) => ({ a: (i / 52) * Math.PI * 2, l: R * (0.86 + (i % 3) * 0.07) }))
  const fliers = Array.from({ length: mobile ? 8 : 18 }, (_, j) => { const a = (j / (mobile ? 8 : 18)) * Math.PI * 2 + 0.4; return { x: x + Math.cos(a) * R * 0.8, y: top + Math.sin(a) * R * 0.8, dx: Math.cos(a) * w * (0.35 + (j % 3) * 0.12) - w * 0.08, dy: Math.sin(a) * h * 0.45 - h * 0.15 } })
  const ground = `M 0 ${gy} Q ${w * 0.25} ${gy - 18} ${w * 0.5} ${gy + 4} T ${w} ${gy - 8} V ${h} H 0 Z`
  const fallY = useTransform(prog, [0, 0.09], [-gy - 40, 0])
  const fallO = useTransform(prog, [0, 0.015, 0.08, 0.11], [0, 1, 1, 0])
  const stemL = useSeg(prog, 0.18, 0.42)
  const core = useSeg(prog, 0.48, 0.52)
  const notes = [
    { i: 3, at: 0.2, ax: x + 20, ay: gy + 40, nx: x + 170, ny: gy + 40, side: 'right' as const },
    { i: 1, at: 0.38, ax: x + H * 0.02, ay: gy - H * 0.55, nx: x + 150, ny: gy - H * 0.55, side: 'right' as const },
    { i: 2, at: 0.5, ax: x - H * 0.18, ay: gy - H * 0.44, nx: x - H * 0.18 - 120, ny: gy - H * 0.38, side: 'left' as const },
    { i: 0, at: 0.62, ax: x + R * 0.7, ay: top - R * 0.5, nx: x + R + 90, ny: top - R - 10, side: 'right' as const },
  ]
  const shows = [useSeg(prog, 0.2, 0.26), useSeg(prog, 0.38, 0.44), useSeg(prog, 0.5, 0.56), useSeg(prog, 0.62, 0.68)]
  return (
    <>
      <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
        <path d={ground} className="dl-soil" />
        {Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 97) % w} cy={gy + 14 + ((i * 37) % Math.max(10, h - gy - 20))} r={1 + (i % 3) * 0.6} className="dl-grain" />)}
        <motion.g style={{ y: fallY, opacity: fallO }}>
          <ellipse cx={x} cy={gy - 4} rx="3" ry="6" className="dl-core" />
          {[-40, -20, 0, 20, 40].map((a) => <line key={a} x1={x} y1={gy - 10} x2={x + 10 * Math.sin((a * Math.PI) / 180)} y2={gy - 10 - 10 * Math.cos((a * Math.PI) / 180)} className="dl-pappus" />)}
        </motion.g>
        {[[-30, 40], [20, 55], [-8, 70], [34, 30]].map(([dx, dy], i) => <Root key={i} prog={prog} i={i} d={`M ${x} ${gy} q ${dx * 0.3} ${dy * 0.5} ${dx} ${dy}`} />)}
        <g className={cn(!reduce && live && 'dl-sway-late')} style={{ transformOrigin: `${x}px ${gy}px` }}>
          <motion.path d={stem} className="dl-stem" fill="none" style={{ pathLength: stemL }} />
          {[[-1, 0.12, 0.36], [1, 0.22, 0.4], [-1, 0.34, 0.44]].map(([s, f, a], i) => (
            <Leaf key={i} prog={prog} a={a} origin={`${x}px ${gy - H * f}px`} d={`M ${x} ${gy - H * f} q ${s * H * 0.12} ${-H * 0.02} ${s * H * 0.2} ${-H * 0.12} q ${-s * H * 0.1} ${H * 0.02} ${-s * H * 0.2} ${H * 0.12} z`} />
          ))}
          <g transform={`translate(${x} ${top})`}>
            {seeds.map((s, i) => <Seed key={i} prog={prog} i={i} a={s.a} l={s.l} R={R} />)}
            <motion.circle r={R * 0.12} className="dl-core" style={{ scale: core }} />
          </g>
        </g>
      </svg>
      {fliers.map((f, j) => <Flier key={j} prog={prog} j={j} {...f} />)}
      {!mobile && (
        <>
          <Title p={p} d={d} idx={idx} total={total} on={on} style={{ left: w * 0.05, top: h * 0.1 }} />
          {notes.map((n, k) => d.highlights[n.i] && <Note key={n.i} show={shows[k]} {...n} k={String(n.i + 1).padStart(2, '0')}>{pick(d.highlights[n.i])}</Note>)}
          <Metrics d={d} show={mShow} className="bottom-[3%] left-[5%]" />
        </>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- book: flies in closed, opens, turns its pages */

function Leaf3D({ prog, i, pw, back }: { prog: MotionValue<number>; i: number; pw: number; back?: ReactNode }) {
  const r = useTransform(prog, [0.36 + i * 0.1, 0.46 + i * 0.1], [0, -180])
  return (
    <motion.div className="absolute top-0 left-1/2 h-full origin-left [transform-style:preserve-3d]" style={{ width: pw, z: 10 + i * 2, rotateY: r }}>
      <span className="book-face absolute inset-0 rounded-r-md [backface-visibility:hidden]" />
      <span className="book-face is-back absolute inset-0 overflow-hidden rounded-l-md p-[7%] [backface-visibility:hidden] [transform:rotateY(180deg)]" style={back ? { backgroundImage: 'none' } : undefined}>{back}</span>
    </motion.div>
  )
}

function BookStage({ p, d, w, h, prog, on, mobile, idx, total }: StageProps) {
  const reduce = useReducedMotion()
  const pw = mobile ? Math.min(w * 0.42, 180) : Math.min(w * 0.22, 330)
  const ph = pw * 1.36
  const cx = mobile ? w / 2 : w * 0.58, cy = mobile ? h * 0.5 : h * 0.55
  const scale = useTransform(prog, [0, 0.24, 0.8, 1], [0.42, 1, 1, 1.06])
  const rotateX = useTransform(prog, [0, 0.24, 0.8, 1], [64, 32, 32, 24])
  const rotateZ = useTransform(prog, [0, 0.24], [-28, -4])
  const y = useTransform(prog, [0, 0.24], [-h * 0.25, 0])
  const coverR = useTransform(prog, [0.18, 0.34], [0, -180])
  const leftShow = useSeg(prog, 0.6, 0.66)
  const rightShow = useSeg(prog, 0.66, 0.72)
  const leftPage = (
    <motion.div style={{ opacity: leftShow }} className="flex h-full flex-col text-[#3b3328]">
      <p className="font-mono text-[10px] tracking-widest text-[#8a7a62] uppercase">{pick(d.platform)}</p>
      <p className="mt-3 font-serif text-[clamp(20px,1.9vw,30px)] leading-tight">{p.name}</p>
      <p className="mt-3 text-[12.5px] leading-relaxed text-[#5b5040]">{pick(d.tagline)}</p>
      <div className="mt-auto flex h-8 items-end gap-[3px]" aria-hidden>{Array.from({ length: 22 }, (_, i) => <span key={i} className={cn('book-wave w-[3px] rounded-full', !reduce && 'is-on')} style={{ animationDelay: `${-i * 0.11}s` }} />)}</div>
    </motion.div>
  )
  // highlights float up from the pages as each leaf turns
  const shows = [useSeg(prog, 0.42, 0.5), useSeg(prog, 0.52, 0.6), useSeg(prog, 0.62, 0.7), useSeg(prog, 0.72, 0.8)]
  const spots: CSSProperties[] = [
    { left: cx - pw * 0.7, top: h * 0.08 },
    { left: cx + pw * 0.35, top: h * 0.08 },
    { left: cx + pw * 1.15, top: h * 0.4 },
    { left: cx + pw * 1.15, top: h * 0.62 },
  ]
  return (
    <>
      <div className="absolute inset-0 [perspective:1600px]">
        <motion.div className="absolute [transform-style:preserve-3d]" style={{ left: cx - pw, top: cy - ph / 2, width: pw * 2, height: ph, scale, rotateX, rotateZ, y }}>
          <div className="book-shadow absolute -inset-10 rounded-[50%]" style={{ transform: 'translateZ(-40px)' }} aria-hidden />
          <div className="book-cover-in absolute top-0 left-0 h-full rounded-l-lg" style={{ width: pw }} />
          <div className="book-pages absolute top-0 right-0 h-full rounded-r-md" style={{ width: pw }} />
          <div className="book-face absolute top-0 right-0 grid h-full content-end overflow-hidden rounded-r-md p-[8%] !bg-none" style={{ width: pw, transform: 'translateZ(1px)' }}>
            {!mobile && <motion.div style={{ opacity: rightShow }} className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-[#d8ccb4] pt-3">
              {d.metrics.map((m) => <div key={m.label.vi}><p className="font-serif text-2xl leading-none" style={{ color: d.accent }}>{m.value}</p><p className="mt-0.5 text-[10.5px] text-[#8a7a62]">{pick(m.label)}</p></div>)}
            </motion.div>}
          </div>
          {[0, 1, 2].map((i) => <Leaf3D key={i} prog={prog} i={i} pw={pw} back={i === 2 ? leftPage : undefined} />)}
          <motion.div className="book-cover absolute top-0 left-1/2 h-full origin-left rounded-r-lg [transform-style:preserve-3d]" style={{ width: pw, z: 4, rotateY: coverR }}>
            <span className="absolute inset-0 grid place-items-center rounded-r-lg [backface-visibility:hidden]"><span className="font-serif text-[clamp(22px,2.4vw,40px)] text-white/90">{p.name}</span></span>
            <span className="book-cover-in absolute inset-0 rounded-l-lg [backface-visibility:hidden] [transform:rotateY(180deg)]" />
          </motion.div>
        </motion.div>
      </div>
      {!mobile && (
        <>
          <Title p={p} d={d} idx={idx} total={total} on={on} style={{ left: w * 0.05, top: h * 0.1, maxWidth: Math.min(380, w * 0.27) }} />
          {d.highlights.slice(0, 4).map((x, i) => <Float key={x.vi} show={shows[i]} style={spots[i]} k={String(i + 1).padStart(2, '0')} width={210}>{pick(x)}</Float>)}
        </>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- phone (PhoneNest): turns round, lights up, leans out at you */

function PhoneStage({ p, d, w, h, prog, on, mobile, idx, total }: StageProps) {
  const mShow = useSeg(prog, 0.62, 0.7)
  const ph = h * (mobile ? 0.78 : 0.68), pw = ph * 0.49
  const cx = mobile ? w / 2 : w * 0.62, cy = h * 0.5
  const R = pw * 0.16
  const rotateY = useTransform(prog, [0, 0.3, 0.78, 1], [200, 0, 0, -26])
  const rotateX = useTransform(prog, [0, 0.3, 0.78, 1], [48, 0, 0, 8])
  const scale = useTransform(prog, [0, 0.3, 0.78, 1], [0.55, 1, 1, 1.22])
  const yy = useTransform(prog, [0, 0.3], [h * 0.2, 0])
  const ring = useTransform(prog, [0, 0.35], [0.3, 1])
  const parts = [useSeg(prog, 0.32, 0.38), useSeg(prog, 0.4, 0.46), useSeg(prog, 0.48, 0.54), useSeg(prog, 0.56, 0.62)]
  const anchors = [
    { ax: cx - pw * 0.15, ay: cy - ph * 0.28, nx: cx - pw * 0.5 - 70, ny: cy - ph * 0.3, side: 'left' as const },
    { ax: cx + pw * 0.3, ay: cy - ph * 0.02, nx: cx + pw * 0.5 + 90, ny: cy - ph * 0.12, side: 'right' as const },
    { ax: cx - pw * 0.2, ay: cy + ph * 0.18, nx: cx - pw * 0.5 - 70, ny: cy + ph * 0.16, side: 'left' as const },
    { ax: cx + pw * 0.2, ay: cy + ph * 0.36, nx: cx + pw * 0.5 + 90, ny: cy + ph * 0.3, side: 'right' as const },
  ]
  const leave = useTransform(prog, [0.78, 0.86], [1, 0])
  const noteShow = parts.map((s) => s)
  return (
    <>
      <div className="absolute inset-0 [perspective:1400px]">
        {[1.5, 2.1, 2.8].map((r, i) => <motion.span key={r} aria-hidden className="nest-ring absolute rounded-full" style={{ left: cx - pw * r / 2, top: cy + ph * 0.42 - pw * r / 2, width: pw * r, height: pw * r, rotateX: 80, scale: ring, animationDuration: `${12 + i * 6}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }} />)}
        <motion.div className="absolute [transform-style:preserve-3d]" style={{ left: cx - pw / 2, top: cy - ph / 2, width: pw, height: ph, rotateY, rotateX, scale, y: yy }}>
          <span className="phone-edge absolute inset-0" style={{ transform: 'translateZ(-7px)', borderRadius: R }} />
          <span className="phone-back absolute inset-0 grid place-items-center [backface-visibility:hidden]" style={{ transform: 'translateZ(-8px) rotateY(180deg)', borderRadius: R }}>
            <span className="grid size-[30%] grid-cols-2 gap-[10%] rounded-[22%] bg-black/30 p-[8%]">{[0, 1, 2, 3].map((i) => <span key={i} className="rounded-full bg-black/60 ring-2 ring-white/10" />)}</span>
          </span>
          <span className="phone-front absolute inset-0 overflow-hidden [backface-visibility:hidden]" style={{ borderRadius: R }}>
            <span className="absolute inset-[4%] grid content-start gap-[4%] overflow-hidden bg-[var(--scene-bg,#0d1210)] p-[8%]" style={{ borderRadius: R * 0.8 }}>
              <span className="mx-auto h-[5px] w-1/3 rounded-full bg-white/20" />
              <motion.span style={{ opacity: parts[0] }} className="flex items-center justify-between"><span className="h-2 w-1/3 rounded bg-white/25" /><span className="size-4 rounded-full bg-white/15" /></motion.span>
              <motion.span style={{ opacity: parts[0], scale: parts[0] }} className="phone-hero aspect-square rounded-xl" />
              <motion.span style={{ opacity: parts[1] }} className="h-2.5 w-3/4 rounded bg-white/30" /><motion.span style={{ opacity: parts[1] }} className="h-2 w-1/2 rounded bg-white/15" />
              <motion.span style={{ opacity: parts[2], background: d.accent }} className="h-4 w-1/3 rounded" />
              <motion.span style={{ opacity: parts[3], background: d.accent }} className="mt-[6%] h-9 rounded-full" />
            </span>
          </span>
        </motion.div>
      </div>
      {!mobile && (
        <>
          <Title p={p} d={d} idx={idx} total={total} on={on} style={{ left: w * 0.05, top: h * 0.08, maxWidth: Math.min(360, w * 0.28) }} />
          <motion.div className="absolute inset-0" style={{ opacity: leave }}>
            {anchors.map((n, i) => d.highlights[i] && <Note key={i} show={noteShow[i]} {...n} width={210} k={String(i + 1).padStart(2, '0')}>{pick(d.highlights[i])}</Note>)}
          </motion.div>
          <Metrics d={d} show={mShow} className="bottom-[7%] left-[5%]" />
        </>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- marketplace: a city of shops on a tilted ground, parcels fly out */

function Route({ prog, d, a }: { prog: MotionValue<number>; d: string; a: number }) {
  const l = useSeg(prog, a, a + 0.12)
  return <motion.path d={d} className="mk-route" fill="none" style={{ pathLength: l }} />
}
function Parcel({ prog, path, a, last }: { prog: MotionValue<number>; path: string; a: number; last?: boolean }) {
  const t = useSeg(prog, a, a + 0.16)
  const dist = useTransform(t, (v) => `${v * 100}%`)
  const o = useTransform(t, [0, 0.05, 0.92, 1], [0, 1, 1, last ? 1 : 0])
  return <motion.span aria-hidden className="absolute top-0 left-0" style={{ offsetPath: `path("${path}")`, offsetDistance: dist, opacity: o }}><span className="mk-box2 block size-[18px] rotate-12 rounded-[3px]" /></motion.span>
}

function MarketStage({ p, d, w, h, prog, on, mobile, idx, total }: StageProps) {
  const mShow = useSeg(prog, 0.72, 0.8)
  // the ground plane: shops stand on it, routes are drawn on it
  const GW = mobile ? w * 1.4 : w * 0.9, GH = mobile ? h * 1.1 : h * 0.95
  const gx = mobile ? (w - GW) / 2 : w * 0.38 - GW * 0.25, gy = h * (mobile ? 0.12 : 0.2)
  const tilt = useTransform(prog, [0, 0.3, 1], [78, 58, 52])
  const spin = useTransform(prog, [0, 1], [-30, 12])
  const lift = useSeg(prog, 0.02, 0.2)
  const shops: Pt[] = [[0.16, 0.18], [0.3, 0.7], [0.12, 0.5], [0.42, 0.12], [0.62, 0.82], [0.8, 0.22], [0.86, 0.62]]
  const hub: Pt = [0.5, 0.48], home: Pt = [0.86, 0.94]
  const at = ([u, v]: Pt): Pt => [u * GW, v * GH]
  const routes = shops.map((s) => { const a = at(s), b = at(hub); return `M ${a[0]} ${a[1]} Q ${(a[0] + b[0]) / 2} ${a[1]} ${b[0]} ${b[1]}` })
  const outD = (() => { const a = at(hub), b = at(home); return `M ${a[0]} ${a[1]} C ${a[0] + GW * 0.2} ${a[1]}, ${b[0] - GW * 0.1} ${b[1] - GH * 0.3}, ${b[0]} ${b[1]}` })()
  const pinShow = useSeg(prog, 0.4, 0.48)
  const pinY = useTransform(pinShow, [0, 1], [140, 0])
  // the last parcel leaves the ground and flies at the viewer
  const fly = useSeg(prog, 0.84, 1)
  const flyT = useTransform(fly, (v) => `translate(-50%, -50%) translate(${v * w * 0.12}px, ${v * h * 0.25}px) rotate(${v * 50}deg) scale(${v === 0 ? 0 : 0.6 + v * v * 14})`)
  const flyO = useTransform(fly, [0, 0.05, 0.85, 1], [0, 1, 1, 0])
  const shows = [useSeg(prog, 0.22, 0.3), useSeg(prog, 0.34, 0.42), useSeg(prog, 0.5, 0.58), useSeg(prog, 0.62, 0.7)]
  const spots: CSSProperties[] = [
    { left: w * 0.05, top: h * 0.66 },
    { left: w * 0.73, top: h * 0.08 },
    { left: w * 0.05, top: h * 0.8 },
    { left: w * 0.74, top: h * 0.3 },
  ]
  return (
    <>
      <div className="absolute inset-0 [perspective:1300px] [perspective-origin:55%_20%]">
        <motion.div className="mk-ground absolute [transform-style:preserve-3d]" style={{ left: gx, top: gy, width: GW, height: GH, rotateX: tilt, rotateZ: spin }}>
          <span aria-hidden className="mk-grid absolute inset-0" />
          <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
            {routes.map((r, i) => <Route key={i} prog={prog} d={r} a={0.12 + i * 0.025} />)}
            <Route prog={prog} d={outD} a={0.36} />
          </svg>
          {shops.map((s, i) => { const [sx, sy] = at(s); const sz = (mobile ? 34 : 54) * (0.85 + (i % 3) * 0.18), hh = sz * 0.85, dep = sz * 0.8; return (
            <motion.div key={i} className="absolute [transform-style:preserve-3d]" style={{ left: sx, top: sy, scaleZ: lift }}>
              <span className="mk-shade absolute rounded-sm" style={{ left: -sz / 2 - 4, top: -dep - 4, width: sz + 8, height: dep + 8 }} />
              <span className="mk-wall absolute" style={{ left: -sz / 2, top: -hh, width: sz, height: hh, transformOrigin: '50% 100%', transform: 'rotateX(-90deg)' }}><span className="mk-awning absolute inset-x-0 top-0 h-[30%]" /></span>
              <span className="mk-wall is-side absolute" style={{ left: sz / 2, top: -dep, width: hh, height: dep, transformOrigin: '0% 50%', transform: 'rotateY(-90deg)' }} />
              <span className="mk-wall is-side absolute" style={{ left: -sz / 2 - hh, top: -dep, width: hh, height: dep, transformOrigin: '100% 50%', transform: 'rotateY(90deg)' }} />
              <span className="mk-roof absolute" style={{ left: -sz / 2, top: -dep, width: sz, height: dep, transform: `translateZ(${hh}px)` }} />
            </motion.div>
          ) })}
          {/* the app, standing in the middle of the square */}
          {(() => { const [hx, hy] = at(hub); const pw = mobile ? 70 : 104, ph = pw * 2; return (
            <motion.div className="absolute" style={{ left: hx - pw / 2, top: hy - ph, width: pw, height: ph, transformOrigin: '50% 100%', rotateX: -90, opacity: lift }}>
              <span className="phone-front absolute inset-0 overflow-hidden" style={{ borderRadius: pw * 0.16 }}>
                <span className="absolute inset-[6%] grid grid-cols-2 content-start gap-[8%] bg-[var(--scene-bg,#0d1210)] p-[9%]" style={{ borderRadius: pw * 0.12 }}>
                  {Array.from({ length: 6 }, (_, i) => <span key={i} className="aspect-[4/5] rounded-md" style={{ background: `color-mix(in srgb, ${d.accent} ${22 + (i % 3) * 14}%, transparent)` }} />)}
                </span>
              </span>
            </motion.div>
          ) })()}
          {(() => { const [px, py] = at(home); return (
            <motion.div className="absolute" style={{ left: px - 22, top: py - 56, width: 44, height: 56, transformOrigin: '50% 100%', rotateX: -90, opacity: pinShow, z: pinY }}>
              <svg width="44" height="56" viewBox="0 0 44 56" aria-hidden><path d="M22 54 C10 38 2 30 2 20 a20 20 0 0 1 40 0 c0 10 -8 18 -20 34z" className="mk-pin" /><circle cx="22" cy="20" r="7" fill="var(--bg)" /></svg>
            </motion.div>
          ) })()}
          {[0, 1, 2].map((i) => <Parcel key={i} prog={prog} path={outD} a={0.46 + i * 0.1} last={i === 2} />)}
        </motion.div>
      </div>
      <motion.span aria-hidden className="absolute z-30" style={{ left: w * 0.62, top: h * 0.55, transform: flyT, opacity: flyO }}><span className="mk-box2 block size-[22px] rounded-[3px]" /></motion.span>
      {!mobile && (
        <>
          <Title p={p} d={d} idx={idx} total={total} on={on} style={{ left: w * 0.05, top: h * 0.08, maxWidth: Math.min(360, w * 0.27) }} className="[&_h2]:!text-[clamp(30px,3.2vw,48px)]" />
          {d.highlights.slice(0, 4).map((x, i) => <Float key={x.vi} show={shows[i]} style={spots[i]} k={String(i + 1).padStart(2, '0')} width={230}>{pick(x)}</Float>)}
          <Metrics d={d} show={mShow} className="right-[5%] bottom-[7%] text-right" />
        </>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- knowledge graph (PDW): grows, then the camera flies through it */

function GraphStage({ p, d, w, h, prog, on, live, mobile, idx, total }: StageProps) {
  const mShow = useSeg(prog, 0.56, 0.64)
  const reduce = useReducedMotion()
  const labels = p.stack
  const N = mobile ? 30 : 56
  const cx = mobile ? w / 2 : w * 0.62, cy = h * 0.5, R = Math.min(w, h) * (mobile ? 0.36 : 0.33)
  const pts = useMemo(() => Array.from({ length: N }, (_, i) => { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963; const j = 0.75 + ((i * 7) % 5) * 0.08; return [Math.cos(a) * r * j, y * j, Math.sin(a) * r * j] as [number, number, number] }), [N])
  const links = useMemo(() => { const L: [number, number][] = []; pts.forEach((p1, i) => pts.map((q, j) => [j, (p1[0] - q[0]) ** 2 + (p1[1] - q[1]) ** 2 + (p1[2] - q[2]) ** 2] as const).filter(([j]) => j > i).sort((a, b) => a[1] - b[1]).slice(0, 2).forEach(([j]) => L.push([i, j]))); return L }, [pts])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const lines = useRef<(SVGLineElement | null)[]>([])
  const tags = useRef<(HTMLSpanElement | null)[]>([])
  const core = useRef<HTMLDivElement>(null)
  const st = useRef({ a: 0, v: -1 })
  useFrame((dt) => {
    const s = st.current
    const target = prog.get()
    s.v = s.v < 0 ? target : s.v + (target - s.v) * Math.min(1, dt / 140)
    const v = s.v
    if (!reduce) s.a += dt * 0.00008
    const g = 1 - (1 - seg(v, 0, 0.22)) ** 3
    const ang = s.a + v * 2.4
    const D = 3.2 - 2.35 * seg(v, 0.5, 1) ** 1.4
    const F = R * 3
    const sn = Math.sin(ang), cs = Math.cos(ang), st2 = Math.sin(0.35), ct = Math.cos(0.35)
    const P = pts.map(([x, y, z]) => {
      const x1 = x * cs + z * sn, z1 = -x * sn + z * cs
      const y2 = y * ct - z1 * st2, z2 = y * st2 + z1 * ct
      const dep = D - z2 * g
      return dep < 0.12 ? null : [cx + (x1 * g * F) / dep, cy + (y2 * g * F) / dep, z2, F / dep / R] as [number, number, number, number]
    })
    P.forEach((q, i) => {
      const e = dots.current[i]
      if (!e) return
      if (!q) { e.style.opacity = '0'; return }
      e.setAttribute('cx', q[0].toFixed(1)); e.setAttribute('cy', q[1].toFixed(1)); e.setAttribute('r', Math.min(40, 1.6 + q[3] * 2.2).toFixed(2))
      e.style.opacity = String(Math.min(1, (0.25 + (q[2] + 1) * 0.37) * g))
    })
    links.forEach(([i, j], k) => {
      const l = lines.current[k], a = P[i], b = P[j]
      if (!l) return
      if (!a || !b) { l.style.opacity = '0'; return }
      l.setAttribute('x1', a[0].toFixed(1)); l.setAttribute('y1', a[1].toFixed(1)); l.setAttribute('x2', b[0].toFixed(1)); l.setAttribute('y2', b[1].toFixed(1))
      l.style.opacity = String((0.06 + ((a[2] + b[2]) / 2 + 1) * 0.2) * g)
      l.style.strokeWidth = String(Math.min(3, 0.5 + (a[3] + b[3]) * 0.25))
    })
    tags.current.forEach((tg, k) => {
      const q = P[(k * 4 + 1) % N]
      if (!tg) return
      if (!q) { tg.style.opacity = '0'; return }
      tg.style.transform = `translate(${q[0]}px, ${q[1]}px) translate(-50%, -160%) scale(${Math.min(2.6, 0.6 + q[3] * 0.35)})`
      tg.style.opacity = String(Math.max(0, q[2]) * g)
      tg.style.zIndex = q[2] > 0 ? '5' : '1'
    })
    if (core.current) { const sc = (F / D / R) * g; core.current.style.transform = `translate(-50%, -50%) scale(${sc})`; core.current.style.opacity = String(g) }
  }, live || st.current.v < 0)
  const shows = [useSeg(prog, 0.16, 0.24), useSeg(prog, 0.26, 0.34), useSeg(prog, 0.36, 0.44), useSeg(prog, 0.46, 0.54)]
  const spots: CSSProperties[] = [
    { left: w * 0.05, top: h * 0.6 },
    { left: w * 0.8, top: h * 0.14 },
    { left: w * 0.8, top: h * 0.62 },
    { left: w * 0.3, top: h * 0.8 },
  ]
  return (
    <>
      <div ref={core} aria-hidden className="graph-core absolute rounded-full" style={{ left: cx, top: cy, width: 60, height: 60, opacity: 0 }} />
      <svg className="absolute inset-0 size-full" aria-hidden>
        {links.map((_, k) => <line key={k} ref={(el) => { lines.current[k] = el }} className="graph-link" style={{ opacity: 0 }} />)}
        {pts.map((_, i) => <circle key={i} ref={(el) => { dots.current[i] = el }} className={cn('graph-dot', i % 3 === 0 && 'is-hub')} style={{ opacity: 0 }} />)}
      </svg>
      {!mobile && labels.slice(0, 12).map((l, k) => <span key={l} ref={(el) => { tags.current[k] = el }} className="absolute top-0 left-0 font-mono text-[11.5px] whitespace-nowrap text-fg-2" style={{ opacity: 0 }}>{l}</span>)}
      {!mobile && (
        <>
          <Title p={p} d={d} idx={idx} total={total} on={on} style={{ left: w * 0.05, top: h * 0.1, maxWidth: Math.min(400, w * 0.3) }} />
          {d.highlights.slice(0, 4).map((x, i) => <Float key={x.vi} show={shows[i]} style={spots[i]} k={String(i + 1).padStart(2, '0')} width={220}>{pick(x)}</Float>)}
          <Metrics d={d} show={mShow} className="right-[5%] bottom-[7%] text-right" />
        </>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- semi-realistic WebGL scenes (v0.1.17) */

/** Kinds that have a WebGL scene; the SVG scenes below stay as the fallback. */
const GL_KINDS = new Set<string>(['train', 'leaf', 'book', 'phone', 'mobile', 'workspace'])
let glSupport: boolean | null = null
function useGL(kind: string) {
  if (!GL_KINDS.has(kind)) return false
  if (glSupport == null) { try { const c = document.createElement('canvas'); glSupport = !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { glSupport = false } }
  return glSupport
}
function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(document.documentElement.dataset.theme === 'dark'))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  return dark
}

type GLConf = {
  /** where the floating notes sit, as fractions of the stage */
  notes: Pt[]
  /** how visible note k is at progress v */
  show: (v: number, k: number) => number
  title: (w: number, h: number) => CSSProperties
  metrics: { className: string; from: number }
}
const GL: Record<string, GLConf> = {
  train: {
    notes: [[0.6, 0.2], [0.76, 0.31], [0.62, 0.43], [0.76, 0.55]],
    show: (v, k) => Math.max(seg(v, 0.3 + k * 0.1, 0.38 + k * 0.1) * (1 - seg(v, 0.8, 0.85)), seg(v, 0.93 + k * 0.012, 0.97 + k * 0.01)),
    title: (w, h) => ({ left: w * 0.05, bottom: h * 0.1 }),
    metrics: { className: 'top-[6%] right-[5%] text-right', from: 0.12 },
  },
  leaf: {
    // anchors: head, stem, leaf, root; revealed bottom-up as the plant grows
    notes: [[0.7, 0.2], [0.74, 0.42], [0.72, 0.6], [0.7, 0.82]],
    show: (v, k) => seg(v, [0.66, 0.4, 0.52, 0.18][k], [0.66, 0.4, 0.52, 0.18][k] + 0.08) * (1 - seg(v, 0.8, 0.86) * (k === 0 ? 0 : 0.6)),
    title: (w, h) => ({ left: w * 0.05, top: h * 0.1, maxWidth: Math.min(420, w * 0.32) }),
    metrics: { className: 'bottom-[5%] left-[5%]', from: 0.7 },
  },
  book: {
    // anchors: cover title, open page, fore-edge, ribbon
    notes: [[0.74, 0.16], [0.78, 0.34], [0.8, 0.56], [0.74, 0.78]],
    show: (v, k) => seg(v, [0.08, 0.36, 0.5, 0.62][k], [0.08, 0.36, 0.5, 0.62][k] + 0.07) * (1 - seg(v, k === 0 ? 0.2 : 0.8, k === 0 ? 0.26 : 0.86)),
    title: (w, h) => ({ left: w * 0.05, top: h * 0.1, maxWidth: Math.min(400, w * 0.3) }),
    metrics: { className: 'bottom-[6%] left-[5%]', from: 0.3 },
  },
  phone: {
    // anchors: camera module, side button, screen, top of screen
    notes: [[0.78, 0.2], [0.8, 0.4], [0.8, 0.6], [0.78, 0.8]],
    show: (v, k) => k === 0 ? seg(v, 0.12, 0.18) * (1 - seg(v, 0.28, 0.33)) : seg(v, [0, 0.4, 0.55, 0.64][k], [0, 0.46, 0.61, 0.7][k]) * (1 - seg(v, 0.8, 0.85)),
    title: (w, h) => ({ left: w * 0.05, top: h * 0.1, maxWidth: Math.min(400, w * 0.3) }),
    metrics: { className: 'bottom-[6%] left-[5%]', from: 0.5 },
  },
  mobile: {
    // anchors: admin tower, a chat arc, a shop front, a delivery van
    notes: [[0.74, 0.14], [0.8, 0.3], [0.78, 0.48], [0.74, 0.64]],
    show: (v, k) => seg(v, [0.12, 0.34, 0.46, 0.56][k], [0.12, 0.34, 0.46, 0.56][k] + 0.07) * (1 - seg(v, 0.72, 0.78)),
    title: (w, h) => ({ left: w * 0.05, top: h * 0.1, maxWidth: Math.min(400, w * 0.3) }),
    metrics: { className: 'bottom-[6%] left-[5%]', from: 0.4 },
  },
  workspace: {
    // anchors: laptop terminal (compose services), home server LEDs (only web/api published), monitor (bilingual bento), notebook (check list)
    notes: [[0.8, 0.2], [0.8, 0.38], [0.8, 0.56], [0.78, 0.74]],
    show: (v, k) => seg(v, [0.14, 0.27, 0.4, 0.54][k], [0.14, 0.27, 0.4, 0.54][k] + 0.07) * (1 - seg(v, 0.72, 0.78)),
    title: (w, h) => ({ left: w * 0.05, top: h * 0.1, maxWidth: Math.min(400, w * 0.3) }),
    metrics: { className: 'bottom-[6%] left-[5%]', from: 0.3 },
  },
}

type Stage3D = { resize(w: number, h: number): void; frame(p: number, t: number, dt: number): void; project(i: number): { x: number; y: number } | null; dispose(): void }

/** Canvas text only uses a web font that is already loaded: ask for the Vietnamese glyphs first (at most 1.5 s). */
let fontsP: Promise<void> | null = null
function fontsReady() {
  const f = document.fonts
  if (!f?.load) return Promise.resolve()
  if (!fontsP) {
    const faces = ['400 32px "Noto Serif"', '600 32px "Noto Serif"', '700 32px "Noto Serif"', 'italic 400 32px "Noto Serif"', '300 32px Inter', '400 32px Inter', '600 32px Inter', '700 32px Inter', '800 32px Inter']
    const all = Promise.all(faces.map((x) => f.load(x, 'Aaếệữỹđ').catch(() => []))).then(() => undefined)
    fontsP = Promise.race([all, new Promise<void>((r) => setTimeout(r, 1500))])
  }
  return fontsP
}

function GLStage(props: StageProps) {
  const { p, d, w, h, prog, on, live, near, mobile, idx, total } = props
  const conf = GL[d.icon]
  const dark = useDark()
  const cv = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage3D | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const notes = useRef<{ line: SVGLineElement | null; dot: SVGCircleElement | null; text: HTMLDivElement | null }[]>([])
  const sm = useRef(-1)
  const mNotes = useRef<(HTMLLIElement | null)[]>([])
  const size = useRef({ w, h })
  size.current = { w, h }
  const mShow = useSeg(prog, conf.metrics.from, conf.metrics.from + 0.1)

  useEffect(() => {
    if (!near) return
    setState('loading')
    let alive = true, st: Stage3D | null = null
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (dark ? '#151917' : '#f6f7f5')
    import('./three').then((m) => new Promise<typeof m>((res) => {
      // build when the browser is idle, so scrolling does not stutter while a scene is assembled
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
      if (ric) ric(() => res(m), { timeout: 500 }); else setTimeout(() => res(m), 30)
    })).then((m) => fontsReady().then(() => m)).then((m) => {
      const b = m.builders[d.icon]
      if (!alive || !cv.current || !b) { if (alive && !b) setState('failed'); return }
      // NFC keeps each Vietnamese letter and its marks as one character, so canvas text never splits an accent off
      const nfc = (x: string) => x.normalize('NFC')
      const texts = { lang: getLang(), name: nfc(p.name), tagline: nfc(pick(d.tagline)), highlights: d.highlights.map((x) => nfc(pick(x))), metrics: d.metrics.map((x) => ({ value: nfc(x.value), label: nfc(pick(x.label)) })),
        // the same copy in the other language, for scenes that show the site switching languages
        other: (() => { const o = getLang() === 'vi' ? 'en' : 'vi'; return { tagline: nfc(pick(d.tagline, o)), metrics: d.metrics.map((x) => nfc(pick(x.label, o))) } })() }
      st = m.createStage(cv.current, b, { accent: d.accent, bg, dark, mobile, texts })
      st.resize(size.current.w, size.current.h)
      stage.current = st
      sm.current = -1
      setState('ready')
    }).catch(() => alive && setState('failed'))
    return () => { alive = false; st?.dispose(); stage.current = null }
  }, [d.icon, d.accent, dark, mobile, near])
  useEffect(() => { stage.current?.resize(w, h) }, [w, h, state])

  useFrame((dt, now) => {
    const st = stage.current
    if (!st) return
    const target = prog.get()
    // a slightly longer follow (~0.2 s) so wheel notches blend into one motion instead of start-stop steps
    sm.current = sm.current < 0 ? target : sm.current + (target - sm.current) * Math.min(1, dt / 200)
    const v = sm.current
    st.frame(v, now / 1000, dt / 1000)
    if (mobile) {
      // phones: the highlights are a caption list over the bottom of the scene, each fading in on cue
      mNotes.current.forEach((el, k) => { if (el) { const s2 = conf.show(v, k); el.style.opacity = String(s2); el.style.transform = `translateY(${(1 - s2) * 10}px)` } })
      return
    }
    notes.current.forEach((n, k) => {
      if (!n) return
      const show = conf.show(v, k)
      const [fx, fy] = conf.notes[k]
      const nx = fx * size.current.w, ny = fy * size.current.h
      if (n.text) { n.text.style.opacity = String(show); n.text.style.transform = `translate(${(1 - show) * -24}px, -50%)` }
      const a = st.project(k)
      if (n.line && n.dot) {
        if (!a || show <= 0.01) { n.line.style.opacity = '0'; n.dot.style.opacity = '0'; return }
        n.line.setAttribute('x1', a.x.toFixed(1)); n.line.setAttribute('y1', a.y.toFixed(1)); n.line.setAttribute('x2', String(nx)); n.line.setAttribute('y2', String(ny))
        n.line.style.opacity = String(show * 0.8)
        n.dot.setAttribute('cx', a.x.toFixed(1)); n.dot.setAttribute('cy', a.y.toFixed(1)); n.dot.style.opacity = String(show)
      }
    })
  }, live || state === 'ready' && sm.current < 0)

  if (state === 'failed') { const S = stages[d.icon] ?? GraphStage; return <S {...props} /> }
  const highlights = d.highlights.slice(0, conf.notes.length)
  return (
    <>
      <canvas ref={cv} aria-hidden className={cn('absolute inset-0 size-full transition-opacity duration-700', state === 'ready' ? 'opacity-100' : 'opacity-0')} />
      <div aria-hidden className="gl-scrim pointer-events-none absolute inset-0" />
      {mobile && (
        <>
          <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 bg-gradient-to-b from-bg/85 to-transparent px-4 pt-3 pb-10">
            <p className="font-mono text-[11px] text-fg-3"><span style={{ color: d.accent }}>{String(idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span> · {pick(d.platform)}</p>
            <p className="mt-1 text-[22px] leading-tight font-[650] tracking-[-0.03em]">{p.name}</p>
          </div>
          <ul className="pointer-events-none absolute right-0 bottom-0 left-0 z-10 grid gap-1.5 bg-gradient-to-t from-bg via-bg/75 to-transparent pt-16 pr-20 pb-7 pl-4">
            {highlights.map((x, k) => (
              <li key={x.vi} ref={(el) => { mNotes.current[k] = el }} className="flex gap-2.5 text-[13.5px] leading-snug text-fg" style={{ opacity: 0 }}>
                <span className="font-mono text-[10.5px] leading-5" style={{ color: 'var(--acc)' }}>{String(k + 1).padStart(2, '0')}</span>{pick(x)}
              </li>
            ))}
          </ul>
        </>
      )}
      {!mobile && (
        <>
          <svg className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible" aria-hidden>
            {highlights.map((_, k) => (
              <g key={k}>
                <line ref={(el) => { (notes.current[k] ??= { line: null, dot: null, text: null }).line = el }} stroke="var(--acc)" strokeWidth="1.2" style={{ opacity: 0 }} />
                <circle ref={(el) => { (notes.current[k] ??= { line: null, dot: null, text: null }).dot = el }} r="4.5" fill="var(--acc)" stroke="#fff" strokeWidth="1.5" style={{ opacity: 0 }} />
              </g>
            ))}
          </svg>
          {highlights.map((x, k) => (
            <div key={x.vi} ref={(el) => { (notes.current[k] ??= { line: null, dot: null, text: null }).text = el }} className="absolute z-10 w-[230px] pl-3" style={{ left: conf.notes[k][0] * w, top: conf.notes[k][1] * h, opacity: 0 }}>
              <NoteText k={String(k + 1).padStart(2, '0')}>{pick(x)}</NoteText>
            </div>
          ))}
          <Title p={p} d={d} idx={idx} total={total} on={on} style={conf.title(w, h)} />
          <Metrics d={d} show={mShow} className={conf.metrics.className} />
        </>
      )}
    </>
  )
}

const stages: Record<ProjectDoc['icon'], (p: StageProps) => ReactNode> = {
  train: TrainStage, leaf: DandelionStage, book: BookStage, phone: PhoneStage, mobile: MarketStage, workspace: GraphStage,
}
