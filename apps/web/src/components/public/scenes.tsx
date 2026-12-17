import { useRef, type CSSProperties, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { ProjectDoc } from '@/data/projectDocs'
import { cn } from '@/lib/cn'
import { Planet, useFrame } from './space'

/**
 * v0.1.14: one 3D scene per project, drawn from the project's own subject. A train pulls into the
 * station for the ticketing app, a dandelion sheds seeds into the wind for Lucent, a book opens and
 * turns its pages for Zenith Books, a phone turns in its nest for PhoneNest, parcels leave a phone
 * for the marketplace app, and a knowledge graph turns around a core for PDW. Decoration only: no
 * text is drawn inside a scene. The pointer tilts every scene (CSS vars --px / --py).
 */

export function ProjectScene({ doc, className, compact }: { doc: ProjectDoc; className?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const S = scenes[doc.icon] ?? GraphScene
  const small = compact ?? (typeof window !== 'undefined' && window.innerWidth < 640)
  return (
    <div ref={ref} className={cn('scene relative overflow-hidden', className)} style={{ ['--acc' as string]: doc.accent }}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); e.currentTarget.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)) }}
      onPointerLeave={(e) => { e.currentTarget.style.setProperty('--px', '0'); e.currentTarget.style.setProperty('--py', '0') }}>
      <div aria-hidden className="scene-sky absolute inset-0" />
      <S compact={small} />
    </div>
  )
}

type SceneProps = { compact?: boolean }

const tilt = (rx: number, ry: number, k = 1): CSSProperties => ({ transform: `rotateX(calc(${rx}deg + var(--py, 0) * ${-10 * k}deg)) rotateY(calc(${ry}deg + var(--px, 0) * ${16 * k}deg))` })

/* ---------------------------------------------------------------- train */

function TrainScene() {
  const reduce = useReducedMotion()
  const car = (x: number, loco?: boolean) => (
    <g transform={`translate(${x} 0)`} key={x}>
      {loco
        ? <path d="M0 40 h170 q60 0 80 40 l12 34 q3 10 -8 10 H0 z" className="train-body" />
        : <rect x="0" y="40" width="250" height="84" rx="10" className="train-body" />}
      <rect x={loco ? 0 : 0} y="100" width={loco ? 262 : 250} height="7" className="train-stripe" />
      {Array.from({ length: loco ? 3 : 5 }, (_, i) => <rect key={i} x={14 + i * 46} y="54" width="34" height="26" rx="4" className="train-window" />)}
      {loco && <path d="M196 52 q30 2 48 30 h-48 z" className="train-window" />}
      {loco && <path d="M60 40 l20 -22 h30 l-14 22" className="train-panto" fill="none" />}
      {[40, 80, loco ? 190 : 170, loco ? 230 : 210].map((wx) => (
        <g key={wx} transform={`translate(${wx} 128)`}><g className={cn('train-wheel', !reduce && 'is-spin')}><circle r="12" className="train-wheel-rim" /><path d="M-12 0h24M0-12v24" className="train-wheel-spoke" /></g></g>
      ))}
    </g>
  )
  return (
    <div className="absolute inset-0 [perspective:900px]">
      <div className="absolute inset-0 transition-transform duration-300 [transform-style:preserve-3d]" style={tilt(6, -22)}>
        {/* catenary + poles */}
        <svg className="absolute top-[14%] left-[-30%] h-[70%] w-[160%]" viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden>
          <path d="M0 30 Q200 50 400 30 T800 30 T1200 30 T1600 30" className="train-wire" fill="none" />
          {[100, 500, 900, 1300].map((x) => <path key={x} d={`M${x} 20 V260`} className="train-pole" />)}
        </svg>
        {/* platform + rails */}
        <div className="train-ground absolute bottom-[8%] left-[-40%] h-[38%] w-[180%]" />
        <svg className="absolute bottom-[22%] left-[-40%] w-[180%]" viewBox="0 0 1800 40" aria-hidden>
          <path d="M0 10 H1800 M0 30 H1800" className="train-rail" />
          {Array.from({ length: 60 }, (_, i) => <rect key={i} x={i * 30} y="6" width="10" height="28" className="train-sleeper" />)}
        </svg>
        {/* the train */}
        <motion.svg className="absolute bottom-[24%] left-0 w-[130%]" viewBox="0 0 1300 160" aria-hidden
          initial={reduce ? false : { x: '-120%' }} animate={{ x: '-4%' }} transition={{ duration: 2.8, ease: [0.15, 0.7, 0.25, 1] }}>
          {[car(0), car(262), car(524), car(786, true)]}
        </motion.svg>
        {/* a ticket rises once the train stops */}
        <motion.div className="absolute top-[16%] right-[12%] [transform-style:preserve-3d]" initial={reduce ? false : { opacity: 0, y: 40, rotateY: -90 }} animate={{ opacity: 1, y: 0, rotateY: -18 }} transition={{ delay: 2.6, duration: 1, ease: [0.16, 1, 0.3, 1] }}>
          <div className="floaty" style={{ ['--amp' as string]: '8px', ['--dur' as string]: '5s' }}>
            <div className="train-ticket relative h-[86px] w-[150px] rounded-lg p-2.5">
              <span className="absolute top-1/2 -left-2 size-4 -translate-y-1/2 rounded-full bg-[var(--scene-bg)]" /><span className="absolute top-1/2 -right-2 size-4 -translate-y-1/2 rounded-full bg-[var(--scene-bg)]" />
              <div className="grid h-full grid-cols-[1fr_44px] gap-2">
                <div className="grid content-start gap-1.5"><span className="h-2 w-16 rounded bg-[var(--acc)]/70" /><span className="h-1.5 w-20 rounded bg-fg/20" /><span className="h-1.5 w-12 rounded bg-fg/20" /><span className="h-1.5 w-16 rounded bg-fg/20" /></div>
                <div className="qr grid grid-cols-5 gap-px self-center">{Array.from({ length: 25 }, (_, i) => <span key={i} className={cn('aspect-square', [0, 1, 3, 5, 6, 8, 9, 12, 14, 16, 17, 19, 20, 21, 23, 24].includes(i) ? 'bg-fg/80' : 'bg-transparent')} />)}</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- dandelion */

function DandelionScene({ compact }: SceneProps) {
  const reduce = useReducedMotion()
  const N = 44
  const seeds = Array.from({ length: N }, (_, i) => ({ a: (i / N) * 360 + (i % 2) * 4, l: 50 + (i % 3) * 6, gone: i % 5 === 2 }))
  const fliers = Array.from({ length: compact ? 7 : 12 }, (_, i) => ({ d: i * 1.1, tx: 140 + (i % 4) * 90, ty: -120 - (i % 3) * 70, s: 0.7 + (i % 3) * 0.25 }))
  return (
    <div className="absolute inset-0 [perspective:900px]">
      <div aria-hidden className="absolute top-[10%] right-[14%]"><Planet size={compact ? 50 : 70} className="opacity-70" /></div>
      <svg className="absolute bottom-0 left-0 w-full" viewBox="0 0 800 140" preserveAspectRatio="none" aria-hidden><path d="M0 90 Q150 40 320 80 T640 70 T800 60 V140 H0 z" className="dl-hill" /><path d="M0 120 Q200 80 420 110 T800 100 V140 H0 z" className="dl-hill2" /></svg>
      <div className="absolute inset-0 transition-transform duration-300 [transform-style:preserve-3d]" style={tilt(0, 0, 0.8)}>
        <div className="absolute bottom-[6%] left-1/2 h-[88%] -translate-x-1/2" style={{ aspectRatio: '1 / 1.4' }}>
          <svg viewBox="0 0 300 420" className={cn('size-full overflow-visible', !reduce && 'dl-sway')} aria-hidden>
            <path d="M150 420 C150 330 140 260 150 150" className="dl-stem" fill="none" />
            <path d="M150 340 q-30 -10 -46 -40 q24 6 46 30" className="dl-leaf" />
            <g transform="translate(150 140)">
              {seeds.map((s, i) => !s.gone && (
                <g key={i} transform={`rotate(${s.a})`}>
                  <line x1="6" y1="0" x2={s.l} y2="0" className="dl-thread" />
                  {[-34, -17, 0, 17, 34].map((f) => <line key={f} x1={s.l} y1="0" x2={s.l + 11 * Math.cos((f * Math.PI) / 180)} y2={11 * Math.sin((f * Math.PI) / 180)} className="dl-pappus" />)}
                </g>
              ))}
              <circle r="9" className="dl-core" />
            </g>
          </svg>
          {!reduce && fliers.map((f, i) => (
            <span key={i} className="dl-flier absolute top-[30%] left-1/2" style={{ ['--tx' as string]: `${f.tx}px`, ['--ty' as string]: `${f.ty}px`, ['--s' as string]: f.s, animationDelay: `${f.d}s` }}>
              <svg width="26" height="26" viewBox="-13 -13 26 26"><line x1="0" y1="10" x2="0" y2="-4" className="dl-thread" />{[-50, -25, 0, 25, 50].map((a) => <line key={a} x1="0" y1="-4" x2={10 * Math.sin((a * Math.PI) / 180)} y2={-4 - 9 * Math.cos((a * Math.PI) / 180)} className="dl-pappus" />)}</svg>
            </span>
          ))}
        </div>
      </div>
      {!reduce && Array.from({ length: 14 }, (_, i) => <span key={i} aria-hidden className="dl-mote absolute rounded-full" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 80}%`, animationDelay: `${-i * 0.9}s` }} />)}
    </div>
  )
}

/* ---------------------------------------------------------------- book */

function BookScene({ compact }: SceneProps) {
  const reduce = useReducedMotion()
  const w = compact ? 100 : 170, h = compact ? 140 : 236
  return (
    <div className="absolute inset-0 grid place-items-center [perspective:1100px]">
      <div className="absolute top-[12%] left-[8%] flex h-12 items-end gap-1" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => <span key={i} className={cn('book-wave w-1.5 rounded-full', !reduce && 'is-on')} style={{ animationDelay: `${-i * 0.13}s` }} />)}
      </div>
      <div className="absolute right-[8%] bottom-[14%] grid gap-1 [transform:rotate(-4deg)]" aria-hidden>
        {[0.9, 1, 0.8].map((k, i) => <span key={i} className="book-spine block h-4 rounded-sm" style={{ width: 90 * k }} />)}
      </div>
      <div className="relative transition-transform duration-300 [transform-style:preserve-3d]" style={{ width: w * 2, height: h, ...tilt(38, -16, 0.7) }}>
        <div className="book-shadow absolute -inset-6 translate-y-6 rounded-full" style={{ transform: 'translateZ(-30px)' }} aria-hidden />
        {/* left: open cover */}
        <div className="book-cover-in absolute top-0 left-0 h-full rounded-l-md" style={{ width: w }} />
        {/* right: page block */}
        <div className="book-pages absolute top-0 right-0 h-full rounded-r-md" style={{ width: w }} />
        {/* turning leaves */}
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn('book-leaf absolute top-0 left-1/2 h-full origin-left [transform-style:preserve-3d]', !reduce && 'is-turning')} style={{ width: w, animationDelay: `${i * 1.6}s` }}>
            <span className="book-face absolute inset-0 rounded-r-md [backface-visibility:hidden]" />
            <span className="book-face is-back absolute inset-0 rounded-l-md [backface-visibility:hidden] [transform:rotateY(180deg)]" />
          </div>
        ))}
        {/* the cover, opening once */}
        <motion.div className="book-cover absolute top-0 left-1/2 h-full origin-left rounded-r-md [transform-style:preserve-3d]" style={{ width: w }}
          initial={reduce ? false : { rotateY: 0 }} animate={{ rotateY: -178 }} transition={{ duration: 1.8, delay: 0.3, ease: [0.6, 0, 0.2, 1] }}>
          <span className="absolute inset-0 grid place-items-center rounded-r-md [backface-visibility:hidden]"><span className="size-14 rounded-full border-2 border-white/40" /></span>
        </motion.div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- phone (PhoneNest) */

function PhoneBody({ w, h, children, className, style }: { w: number; h: number; children?: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={cn('relative [transform-style:preserve-3d]', className)} style={{ width: w, height: h, ...style }}>
      {[-3].map((z) => <span key={z} className="phone-edge absolute inset-0" style={{ transform: `translateZ(${z}px)`, borderRadius: w * 0.16 }} />)}
      <span className="phone-back absolute inset-0 [backface-visibility:hidden]" style={{ transform: 'translateZ(-10px) rotateY(180deg)', borderRadius: w * 0.16 }}><span className="absolute top-[6%] left-[10%] size-[30%] rounded-[30%] border border-white/20 bg-black/30" /></span>
      <span className="phone-front absolute inset-0 overflow-hidden [backface-visibility:hidden]" style={{ borderRadius: w * 0.16 }}>{children}</span>
    </div>
  )
}

function ShopScreen({ grid }: { grid?: boolean }) {
  return (
    <span className="absolute inset-[5%] grid content-start gap-[6%] rounded-[12%] bg-[var(--scene-bg)] p-[8%]">
      <span className="mx-auto h-1.5 w-1/3 rounded-full bg-fg/20" />
      {grid ? (
        <span className="grid grid-cols-2 gap-[8%]">{Array.from({ length: 6 }, (_, i) => <span key={i} className="aspect-[4/5] rounded-md" style={{ background: `color-mix(in srgb, var(--acc) ${18 + (i % 3) * 14}%, transparent)` }} />)}</span>
      ) : (
        <>
          <span className="phone-hero aspect-square rounded-lg" />
          <span className="h-2 w-3/4 rounded bg-fg/25" /><span className="h-2 w-1/2 rounded bg-fg/15" />
          <span className="h-3 w-1/3 rounded bg-[var(--acc)]" />
          <span className="mt-[6%] h-6 rounded-full bg-[var(--acc)]/80" />
        </>
      )}
    </span>
  )
}

function PhoneScene({ compact }: SceneProps) {
  const reduce = useReducedMotion()
  const k = compact ? 0.7 : 1
  return (
    <div className="absolute inset-0 grid place-items-center [perspective:1000px]">
      <div className="relative transition-transform duration-300 [transform-style:preserve-3d]" style={tilt(-8, 0, 0.6)}>
        {[1.6, 2.2, 2.9].map((r, i) => <span key={r} aria-hidden className="nest-ring absolute top-1/2 left-1/2 rounded-full" style={{ width: 120 * r * k, height: 120 * r * k, marginLeft: -60 * r * k, marginTop: -60 * r * k + 150 * k, transform: 'rotateX(78deg)', animationDuration: `${10 + i * 6}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }} />)}
        <div className={cn('[transform-style:preserve-3d]', !reduce && 'phone-turn')}>
          <PhoneBody w={150 * k} h={300 * k}><ShopScreen /></PhoneBody>
        </div>
        {[0, 1].map((i) => (
          <div key={i} aria-hidden className={cn('absolute top-[10%] left-1/2 [transform-style:preserve-3d]', !reduce && 'phone-orbit')} style={{ animationDelay: `${-i * 7}s` }}>
            <PhoneBody w={60 * k} h={120 * k} className="opacity-80"><ShopScreen /></PhoneBody>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- marketplace (mobile) */

function Cube({ s, className, style }: { s: number; className?: string; style?: CSSProperties }) {
  const faces = [`translateZ(${s / 2}px)`, `rotateY(180deg) translateZ(${s / 2}px)`, `rotateY(90deg) translateZ(${s / 2}px)`, `rotateY(-90deg) translateZ(${s / 2}px)`, `rotateX(90deg) translateZ(${s / 2}px)`, `rotateX(-90deg) translateZ(${s / 2}px)`]
  return (
    <div className={cn('relative [transform-style:preserve-3d]', className)} style={{ width: s, height: s, ...style }}>
      {faces.map((f, i) => <span key={i} className={cn('cube-face absolute inset-0', i === 4 && 'is-top')} style={{ transform: f }} />)}
    </div>
  )
}

function MarketScene({ compact }: SceneProps) {
  const reduce = useReducedMotion()
  const k = compact ? 0.72 : 1
  return (
    <div className="absolute inset-0 [perspective:1000px]">
      <svg className="absolute inset-0 size-full" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" aria-hidden>
        {[[110, 90], [90, 200], [120, 310]].map(([x, y], i) => <path key={i} d={`M${x + 30} ${y} Q 220 ${y} 280 200`} className="mk-route" fill="none" />)}
        <path d="M330 200 C 420 200 430 120 520 110" className="mk-route is-out" fill="none" />
      </svg>
      <div className="absolute inset-0 transition-transform duration-300 [transform-style:preserve-3d]" style={tilt(4, -14, 0.6)}>
        {/* shops */}
        {[[18, 22], [14, 50], [20, 78]].map(([l, t], i) => (
          <div key={i} className="absolute floaty" style={{ left: `${l}%`, top: `${t}%`, ['--amp' as string]: '6px', ['--dur' as string]: `${4 + i}s`, animationDelay: `${-i}s` }}>
            <div className="mk-shop relative -translate-x-1/2 -translate-y-1/2 rounded-lg" style={{ width: 54 * k, height: 46 * k }}><span className="mk-awning absolute inset-x-0 top-0 h-[38%] rounded-t-lg" /></div>
          </div>
        ))}
        {/* phone */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 [transform-style:preserve-3d]" style={{ transform: 'translate(-50%, -50%) rotateY(-18deg)' }}>
          <PhoneBody w={140 * k} h={280 * k}><ShopScreen grid /></PhoneBody>
        </div>
        {/* parcels leaving */}
        {!reduce && [0, 1, 2].map((i) => (
          <div key={i} className="mk-parcel absolute top-1/2 left-[55%] [transform-style:preserve-3d]" style={{ animationDelay: `${i * 1.4}s` }}>
            <Cube s={26 * k} className="mk-box" style={{ transform: 'rotateX(-20deg) rotateY(35deg)' }} />
          </div>
        ))}
        {/* destination */}
        <div className="absolute top-[24%] right-[10%] floaty" style={{ ['--amp' as string]: '8px', ['--dur' as string]: '4s' }}>
          <svg width={44 * k} height={56 * k} viewBox="0 0 44 56" aria-hidden><path d="M22 54 C10 38 2 30 2 20 a20 20 0 0 1 40 0 c0 10 -8 18 -20 34z" className="mk-pin" /><circle cx="22" cy="20" r="7" fill="var(--scene-bg)" /></svg>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- knowledge graph (PDW) */

function GraphScene({ compact }: SceneProps) {
  const reduce = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const lines = useRef<(SVGLineElement | null)[]>([])
  const N = compact ? 26 : 38
  const pts = useRef(Array.from({ length: N }, (_, i) => { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [Math.cos(a) * r, y, Math.sin(a) * r] as [number, number, number] }))
  const links = useRef((() => {
    const L: [number, number][] = []
    pts.current.forEach((p, i) => {
      const near = pts.current.map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2] as const).filter(([j]) => j > i).sort((a, b) => a[1] - b[1]).slice(0, 2)
      near.forEach(([j]) => L.push([i, j]))
    })
    return L
  })())
  const a = useRef(0)
  useFrame((dt) => {
    const el = box.current
    if (!el) return
    if (!reduce) a.current += dt * 0.00018
    const w = el.clientWidth, h = el.clientHeight, R = Math.min(w, h) * 0.36
    const s = Math.sin(a.current), c = Math.cos(a.current), tx = 0.35, st = Math.sin(tx), ct = Math.cos(tx)
    const P = pts.current.map(([x, y, z]) => { const x1 = x * c + z * s, z1 = -x * s + z * c; const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct; return [w / 2 + x1 * R, h / 2 + y2 * R, z2] })
    P.forEach((p, i) => { const d = dots.current[i]; if (!d) return; d.setAttribute('cx', p[0].toFixed(1)); d.setAttribute('cy', p[1].toFixed(1)); d.setAttribute('r', (2 + (p[2] + 1) * 2.2).toFixed(2)); d.style.opacity = String(0.3 + (p[2] + 1) * 0.35) })
    links.current.forEach(([i, j], k) => { const l = lines.current[k]; if (!l) return; l.setAttribute('x1', P[i][0].toFixed(1)); l.setAttribute('y1', P[i][1].toFixed(1)); l.setAttribute('x2', P[j][0].toFixed(1)); l.setAttribute('y2', P[j][1].toFixed(1)); l.style.opacity = String(0.08 + ((P[i][2] + P[j][2]) / 2 + 1) * 0.22) })
  })
  return (
    <div ref={box} className="absolute inset-0 transition-transform duration-300" style={tilt(0, 0, 0.5)}>
      <span aria-hidden className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"><Planet size={compact ? 46 : 64} /></span>
      {[0.9, 1.25].map((r, i) => <span key={r} aria-hidden className="nest-ring absolute top-1/2 left-1/2 rounded-full" style={{ width: `${r * 72}%`, aspectRatio: '1', translate: '-50% -50%', transform: `rotateX(72deg) rotateY(${i ? 20 : -14}deg)`, animationDuration: `${18 + i * 8}s` }} />)}
      <svg className="absolute inset-0 size-full" aria-hidden>
        {links.current.map((_, k) => <line key={k} ref={(el) => { lines.current[k] = el }} className="graph-link" />)}
        {pts.current.map((_, i) => <circle key={i} ref={(el) => { dots.current[i] = el }} className={cn('graph-dot', i % 7 === 0 && 'is-hub')} />)}
      </svg>
    </div>
  )
}

const scenes: Record<ProjectDoc['icon'], (p: SceneProps) => ReactNode> = {
  train: TrainScene, leaf: DandelionScene, book: BookScene, phone: PhoneScene, mobile: MarketScene, workspace: GraphScene,
}
