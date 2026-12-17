import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, BadgeCheck, Hand, RotateCw } from 'lucide-react'
import { certifications, competencies, toolbox } from '@/data/profile'
import { docById } from '@/data/projectDocs'
import { pick, useT } from '@/i18n'
import { Reveal, icons } from '@/components/public/fx'
import { Floaty } from '@/components/public/stage'
import { cn } from '@/lib/cn'
import { Planet } from '@/components/public/space'
import { usePubProjects, usePublicTitle } from './shared'

/**
 * v0.1.13 skills: a globe you can turn. Each competency is a star on the globe; lines join competencies
 * proven by the same project. Click a star to read what was done and where. Below: the toolbox as
 * rings that roll past, and the certificates as cards that flip. Content is data/profile.ts as before.
 */

type C = (typeof competencies)[number]

export function PublicSkills() {
  const t = useT()
  usePublicTitle(t('Kỹ năng', 'Skills'))
  const projects = usePubProjects()
  const [sel, setSel] = useState(competencies[0].id)
  const c = competencies.find((x) => x.id === sel)!
  const nameOf = (id: string) => id.startsWith('cert:') ? 'Google UX' : projects.find((p) => p.id === id)?.name ?? id
  const linkOf = (id: string) => id.startsWith('cert:') ? '/about' : `/projects/${id}`

  const head = (
    <>
      <Reveal><p className="eyebrow">{t('Kỹ năng', 'Skills')} · {competencies.length} {t('năng lực', 'competencies')}</p></Reveal>
      <Reveal delay={0.05}><h1 className="pub-h1 mt-3">{t('Năng lực kỹ sư, có dự án làm bằng chứng', 'Engineering competencies, backed by projects')}</h1></Reveal>
      <Reveal delay={0.1}><p className="mt-3 text-md text-fg-2">{t('Công nghệ thay đổi theo từng dự án; điều ở lại là cách giải quyết vấn đề. Mỗi năng lực trên quả cầu ghi rõ việc đã làm và dự án chứng minh; bấm vào để đọc chi tiết.', 'Technologies change from project to project; what stays is how problems get solved. Each competency on the globe lists what was done and the project that shows it; click one for details.')}</p></Reveal>
    </>
  )

  return (
    <div className="grid gap-20">
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="lg:hidden">{head}</div>
        <div>
          <SkillGlobe sel={sel} onSel={setSel} />
        </div>
        <div>
          <div className="hidden lg:block">{head}</div>
          <div className="mt-6"><Detail c={c} nameOf={nameOf} linkOf={linkOf} /></div>
        </div>
      </section>

      <Toolbox />
      <Certificates />
    </div>
  )
}

/* ------------------------------------------------------------ globe */

function fib(n: number) {
  const pts: [number, number, number][] = []
  const g = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2
    const r = Math.sqrt(1 - y * y)
    pts.push([Math.cos(g * i) * r, y, Math.sin(g * i) * r])
  }
  return pts
}

function SkillGlobe({ sel, onSel }: { sel: string; onSel: (id: string) => void }) {
  const t = useT()
  const reduce = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const nodes = useRef<(HTMLButtonElement | null)[]>([])
  const lines = useRef<(SVGLineElement | null)[]>([])
  const pts = useMemo(() => fib(competencies.length), [])
  // competencies that share a project are linked
  const links = useMemo(() => {
    const out: [number, number][] = []
    competencies.forEach((a, i) => competencies.forEach((b, j) => {
      if (j <= i) return
      const pa = new Set(a.evidence.map((e) => e.project))
      if (b.evidence.some((e) => pa.has(e.project))) out.push([i, j])
    }))
    return out
  }, [])
  const ang = useRef({ x: -0.3, y: 0, vx: 0, vy: reduce ? 0 : 0.0035 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const selIdx = competencies.findIndex((c) => c.id === sel)
  const pulses = useRef<(SVGCircleElement | null)[]>([])
  const moons = useRef<(HTMLSpanElement | null)[]>([])
  const aura = useRef<HTMLSpanElement>(null)
  const target = useRef<{ x: number; y: number } | null>(null)
  const selRef = useRef(selIdx)
  selRef.current = selIdx
  const selLinks = useMemo(() => links.map((l, k) => [l, k] as const).filter(([[i, j]]) => i === selIdx || j === selIdx), [links, selIdx])
  const moonDocs = useMemo(() => [...new Set((competencies[selIdx]?.evidence ?? []).map((e) => e.project))].slice(0, 5).map((id) => ({ id, accent: docById(id)?.accent ?? 'var(--info)' })), [selIdx])
  // v0.1.14: bring the chosen competency round to the front of the globe
  useEffect(() => {
    const pt = pts[selIdx]
    if (!pt) return
    const [x, y, z] = pt
    let ty = Math.atan2(-x, z)
    const z1 = -x * Math.sin(ty) + z * Math.cos(ty)
    const tx = Math.max(-1.1, Math.min(1.1, Math.atan2(y, z1)))
    const cur = ang.current.y
    ty = cur + ((((ty - cur) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    target.current = { x: tx, y: ty }
  }, [selIdx, pts])

  useEffect(() => {
    let raf = 0
    const frame = (now: number) => {
      const el = box.current
      if (!el) return
      moons.current.length = moonDocs.length
      const size = el.clientWidth
      const R = size * (size < 480 ? 0.3 : 0.37), cx = size / 2, cy = size / 2
      const a = ang.current
      const tg = target.current
      if (tg && !drag.current) {
        a.y += (tg.y - a.y) * 0.08; a.x += (tg.x - a.x) * 0.08; a.vy = 0; a.vx = 0
        if (Math.abs(tg.y - a.y) < 0.002 && Math.abs(tg.x - a.x) < 0.002) { target.current = null; a.vy = reduce ? 0 : 0.0012 }
      } else if (!drag.current) { a.y += a.vy; a.x += a.vx; a.vx *= 0.95; if (Math.abs(a.vy) > 0.0035 || reduce) a.vy *= 0.97; if (!reduce && Math.abs(a.vy) < 0.0012) a.vy = 0.0012 * Math.sign(a.vy || 1) }
      a.x = Math.max(-1.1, Math.min(1.1, a.x))
      const sy = Math.sin(a.y), cyy = Math.cos(a.y), sx = Math.sin(a.x), cxx = Math.cos(a.x)
      const P = pts.map(([x, y, z]) => {
        const x1 = x * cyy + z * sy, z1 = -x * sy + z * cyy
        const y2 = y * cxx - z1 * sx, z2 = y * sx + z1 * cxx
        return { x: cx + x1 * R, y: cy + y2 * R, z: z2 }
      })
      P.forEach((p, i) => {
        const n = nodes.current[i]
        if (!n) return
        const s = 0.62 + (p.z + 1) * 0.28
        const hw = (n.offsetWidth * s) / 2 + 4
        const px = size < 640 ? Math.max(hw, Math.min(size - hw, p.x)) : p.x
        n.style.transform = `translate(-50%, -50%) translate(${px}px, ${p.y}px) scale(${s})`
        const si = selRef.current
        const near = i === si || links.some(([a1, b1]) => (a1 === si && b1 === i) || (b1 === si && a1 === i))
        n.style.opacity = String((0.3 + (p.z + 1) * 0.35) * (near ? 1 : 0.45))
        n.style.zIndex = String(Math.round((p.z + 1) * 100))
        n.style.filter = p.z < -0.4 ? `blur(${(-p.z - 0.4) * 2.2}px)` : ''
      })
      links.forEach(([i, j], k) => {
        const l = lines.current[k]
        if (!l) return
        l.setAttribute('x1', String(P[i].x)); l.setAttribute('y1', String(P[i].y)); l.setAttribute('x2', String(P[j].x)); l.setAttribute('y2', String(P[j].y))
        const hotL = i === selRef.current || j === selRef.current
        l.style.opacity = String(Math.max(0.04, ((P[i].z + P[j].z) / 2 + 1) * (hotL ? 0.45 : 0.12)))
      })
      const si = selRef.current
      const S = P[si]
      selLinks.forEach(([[i, j]], k) => {
        const c = pulses.current[k]
        if (!c || !S) return
        const o = i === si ? P[j] : P[i]
        const f = ((now / 1400) + k * 0.37) % 1
        c.setAttribute('cx', String(S.x + (o.x - S.x) * f)); c.setAttribute('cy', String(S.y + (o.y - S.y) * f))
        c.style.opacity = String(Math.sin(f * Math.PI) * 0.9)
      })
      if (S && aura.current) aura.current.style.transform = `translate(${S.x}px, ${S.y}px) translate(-50%, -50%) scale(${0.7 + (S.z + 1) * 0.3})`
      moons.current.forEach((m, k) => {
        if (!m || !S) return
        const th = now / 1600 + (k * Math.PI * 2) / Math.max(1, moons.current.length)
        const nw = (nodes.current[si]?.offsetWidth ?? 120) * (0.62 + (S.z + 1) * 0.28)
        const rr = nw / 2 + 16
        m.style.transform = `translate(${S.x + Math.cos(th) * rr}px, ${S.y + Math.sin(th) * 30}px) translate(-50%, -50%)`
        m.style.zIndex = String(Math.sin(th) > 0 ? 260 : 150)
      })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [pts, links, reduce, selLinks, moonDocs.length])

  return (
    <div className="relative mx-auto w-full max-w-[560px]">
      <div ref={box} className="globe relative aspect-square w-full cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; ang.current.y += dx * 0.008; ang.current.x += dy * 0.006; ang.current.vy = dx * 0.002; ang.current.vx = dy * 0.0015; d.x = e.clientX; d.y = e.clientY }}
        onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }}>
        <div aria-hidden className="globe-shell absolute inset-[11%] rounded-full" />
        <div aria-hidden className="globe-ring absolute inset-[6%] rounded-full" />
        <svg className="pointer-events-none absolute inset-0 size-full" aria-hidden>
          {links.map(([i, j], k) => <line key={k} ref={(el) => { lines.current[k] = el }} stroke={i === selIdx || j === selIdx ? 'var(--primary)' : 'var(--fg-3)'} strokeWidth={i === selIdx || j === selIdx ? 1.4 : 0.7} />)}
          {selLinks.map(([, k], q) => <circle key={`${selIdx}-${k}`} ref={(el) => { pulses.current[q] = el }} r="3.2" fill="var(--primary)" style={{ filter: 'drop-shadow(0 0 4px var(--primary))' }} />)}
        </svg>
        <span ref={aura} aria-hidden className="globe-aura pointer-events-none absolute top-0 left-0 size-28 rounded-full" style={{ zIndex: 140 }} />
        {moonDocs.map((m, k) => <span key={`${selIdx}-${m.id}`} ref={(el) => { moons.current[k] = el }} title={m.id} aria-hidden className="pointer-events-none absolute top-0 left-0"><Planet color={m.accent} size={14} /></span>)}
        {competencies.map((c, i) => {
          const I = icons[c.icon]
          const on = c.id === sel
          return (
            <button key={c.id} ref={(el) => { nodes.current[i] = el }} onClick={() => onSel(c.id)} onPointerDown={(e) => e.stopPropagation()}
              className={cn('globe-node absolute top-0 left-0 flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 text-left text-[11px] font-medium whitespace-nowrap sm:gap-2 sm:pr-3 sm:text-[13px]', on && 'is-on')}>
              <span className="grid size-7 place-items-center rounded-full"><I size={14} /></span>{pick(c.title)}
            </button>
          )
        })}
      </div>
      <p className="mt-1 flex items-center justify-center gap-3 text-2xs text-fg-3"><span className="inline-flex items-center gap-1"><Hand size={12} />{t('Kéo để xoay quả cầu', 'Drag to turn the globe')}</span><span className="inline-flex items-center gap-1"><RotateCw size={12} />{t('Đường nối: hai năng lực cùng có trong một dự án', 'Lines: two competencies proven in the same project')}</span></p>
    </div>
  )
}

function Detail({ c, nameOf, linkOf }: { c: C; nameOf: (id: string) => string; linkOf: (id: string) => string }) {
  const t = useT()
  const I = icons[c.icon]
  return (
    <AnimatePresence mode="wait">
      <motion.article key={c.id} className="skill-card relative overflow-hidden rounded-3xl p-5 sm:p-6"
        initial={{ opacity: 0, rotateY: -25, x: 30 }} animate={{ opacity: 1, rotateY: 0, x: 0 }} exit={{ opacity: 0, rotateY: 25, x: -30 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
        <div className="flex items-start gap-4">
          <motion.span initial={{ rotate: -40, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }} className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-on-primary"><I size={22} /></motion.span>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight">{pick(c.title)}</h2>
            <p className="mt-1 text-sm text-fg-2">{pick(c.summary)}</p>
          </div>
        </div>
        <p className="mt-5 text-2xs font-medium text-fg-3">{t('Bằng chứng', 'Evidence')}</p>
        <ul className="mt-2 grid gap-2">
          {c.evidence.map((e, i) => {
            const accent = docById(e.project)?.accent ?? 'var(--info)'
            return (
              <motion.li key={e.text.vi} className="flex gap-3 rounded-xl border border-line bg-bg/50 p-3 text-sm" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }}>
                <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: accent, boxShadow: `0 0 10px ${accent}` }} />
                <span className="min-w-0 flex-1">{pick(e.text)} <Link to={linkOf(e.project)} className="ml-0.5 inline-flex items-center gap-0.5 text-xs font-medium whitespace-nowrap hover:underline" style={{ color: accent }}>{nameOf(e.project)}<ArrowUpRight size={11} /></Link></span>
              </motion.li>
            )
          })}
        </ul>
        <div className="mt-4 flex flex-wrap gap-1.5">{c.tools.map((x, i) => <motion.span key={x} className="rounded-full border border-line bg-surface-2/60 px-2.5 py-1 font-mono text-[11px] text-fg-2" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25 + i * 0.04 }}>{x}</motion.span>)}</div>
      </motion.article>
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------ toolbox: rings rolling past */

function Toolbox() {
  const t = useT()
  const projects = usePubProjects()
  const count = (x: string) => projects.filter((p) => p.stack.some((s) => s.toLowerCase().startsWith(x.toLowerCase().split(' ')[0]))).length
  return (
    <section>
      <Reveal><p className="eyebrow">{t('Công cụ', 'Toolbox')}</p><h2 className="pub-h2 mt-2">{t('Công nghệ đã dùng', 'Technologies used')}</h2><p className="mt-2 text-sm text-fg-2">{t('Xếp theo tầng. Số bên cạnh là số dự án công khai có dùng.', 'Grouped by layer. The number is how many public projects use it.')}</p></Reveal>
      <div className="mt-8 grid gap-4 [perspective:1000px]">
        {toolbox.map((g, gi) => {
          const items = [...g.items, ...g.items, ...g.items]
          return (
            <motion.div key={g.group.vi} className="grid items-center gap-3 sm:grid-cols-[160px_minmax(0,1fr)]" initial={{ opacity: 0, rotateX: -40, y: 20 }} whileInView={{ opacity: 1, rotateX: 0, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.6, delay: gi * 0.05 }}>
              <p className="text-sm font-semibold">{pick(g.group)}</p>
              <div className="tool-belt overflow-hidden rounded-2xl border border-line bg-surface/50 py-2.5 backdrop-blur">
                <div className={cn('marquee', gi % 2 && 'rev')} style={{ ['--dur' as string]: `${26 + gi * 4}s` }}>
                  {items.map((x, i) => {
                    const n = count(x)
                    return <span key={i} className="mx-1.5 inline-flex h-9 shrink-0 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 font-mono text-xs">{x}{n > 0 && <span className="grid size-5 place-items-center rounded-full bg-primary-soft text-[10px] text-primary">{n}</span>}</span>
                  })}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ certificates: flip cards */

function Certificates() {
  const t = useT()
  return (
    <section>
      <Reveal><p className="eyebrow">{t('Ngoại ngữ & chứng chỉ', 'Languages & certificates')}</p><h2 className="pub-h2 mt-2">{t('Được công nhận', 'Recognised')}</h2><p className="mt-2 text-sm text-fg-2">{t('Rê chuột hoặc chạm để lật thẻ.', 'Hover or tap to flip a card.')}</p></Reveal>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {certifications.map((c, i) => <Flip key={c.title.vi} c={c} i={i} />)}
      </div>
    </section>
  )
}

function Flip({ c, i }: { c: (typeof certifications)[number]; i: number }) {
  const t = useT()
  const [f, setF] = useState(false)
  const when = c.when ? c.when.split('-').reverse().join('/') : ''
  return (
    <Floaty amp={6} dur={6 + i} delay={i}>
      <div className="h-[220px] [perspective:1200px]" onMouseEnter={() => setF(true)} onMouseLeave={() => setF(false)} onClick={() => setF(!f)}>
        <motion.div className="relative size-full [transform-style:preserve-3d]" animate={{ rotateY: f ? 180 : 0 }} transition={{ type: 'spring', stiffness: 90, damping: 14 }}>
          <div className="cert-face absolute inset-0 flex flex-col justify-between rounded-3xl p-6 [backface-visibility:hidden]">
            <div className="flex items-center justify-between"><BadgeCheck className="text-info" size={26} /><span className="font-mono text-xs text-fg-3">{when}</span></div>
            <div><p className="text-xl font-semibold tracking-tight">{pick(c.title)}</p><p className="mt-1 text-sm text-fg-2">{pick(c.issuer)}</p></div>
          </div>
          <div className="cert-face absolute inset-0 flex flex-col justify-between rounded-3xl p-6 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <p className="text-sm leading-relaxed text-fg-2">{c.detail ? pick(c.detail) : pick(c.issuer)}</p>
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-fg-3">{when}</span>
              {c.url && <a href={c.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 rounded-full bg-info px-3 py-1.5 text-xs font-medium text-white">{t('Xác minh', 'Verify')}<ArrowUpRight size={12} /></a>}
            </div>
          </div>
        </motion.div>
      </div>
    </Floaty>
  )
}
