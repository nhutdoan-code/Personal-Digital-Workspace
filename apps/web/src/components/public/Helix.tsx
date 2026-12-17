import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, Award, BadgeCheck, Flag, FolderGit2, GraduationCap, Rows3, Ruler } from 'lucide-react'
import type { TimelineEvent } from '@/data/profile'
import type { Loc } from '@/i18n'
import { getLang, pick, useT } from '@/i18n'
import { cn } from '@/lib/cn'

/**
 * v0.1.13 journey as a DNA double helix. Time runs down the axis; the two strands turn slowly (faster
 * while scrolling). Every milestone is a base on the helix with its card floating out to one side,
 * joined by a thin line that follows the turning strand. Ranges (study, projects) are drawn as glowing
 * brackets beside the helix. "Spacing" switches between evenly spaced milestones and true-to-time.
 */

const TODAY = new Date()
const monthOf = (d: string | 'now') => {
  if (d === 'now') return TODAY.getFullYear() * 12 + TODAY.getMonth() + TODAY.getDate() / 31
  const [y, m, day] = d.split('-').map(Number)
  return y * 12 + (m - 1) + (day ? (day - 1) / 31 : 0)
}

export function fmtWhen(e: TimelineEvent) {
  const lang = getLang()
  const f = (d: string | 'now') => {
    if (d === 'now') return lang === 'en' ? 'now' : 'nay'
    const [y, m, day] = d.split('-')
    return day ? `${day}/${m}/${y}` : `${m}/${y}`
  }
  return `${e.approx ? '~' : ''}${f(e.start)}${e.end ? ` → ${f(e.end)}` : ''}`
}

const kindTone: Record<TimelineEvent['kind'], { c: string; icon: typeof Flag; label: Loc }> = {
  education: { c: '#0ea5e9', icon: GraduationCap, label: { vi: 'Học vấn', en: 'Education' } },
  project: { c: '#10b981', icon: FolderGit2, label: { vi: 'Dự án', en: 'Project' } },
  milestone: { c: '#f59e0b', icon: Award, label: { vi: 'Cột mốc', en: 'Milestone' } },
  future: { c: '#94a3b8', icon: Flag, label: { vi: 'Dự kiến', en: 'Planned' } },
}

export function Helix({ events, yearNotes }: { events: TimelineEvent[]; yearNotes: Record<number, Loc> }) {
  const t = useT()
  const reduce = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const [W, setW] = useState(1100)
  const [mode, setMode] = useState<'even' | 'time'>('even')
  const [hot, setHot] = useState<string | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const mobile = W < 760
  const cx = mobile ? 34 : W / 2
  const A = mobile ? 20 : Math.min(90, W * 0.08)
  // v0.1.14: newest at the top
  const sorted = useMemo(() => [...events].sort((a, b) => monthOf(b.start) - monthOf(a.start)), [events])

  // vertical layout
  const TOP = 90
  const ys = useMemo(() => {
    const out: number[] = []
    const gap = mobile ? 205 : 128
    sorted.forEach((e, k) => {
      if (mode === 'even' || k === 0) out.push(TOP + k * gap)
      else {
        const dm = monthOf(sorted[k - 1].start) - monthOf(e.start)
        out.push(out[k - 1] + Math.max(mobile ? 205 : 96, dm * 26))
      }
    })
    return out
  }, [sorted, mode, mobile])
  const H = (ys[ys.length - 1] ?? 0) + 160
  // date → y by interpolation between milestones
  const yAt = (d: string | 'now') => {
    const m = monthOf(d)
    const ms = sorted.map((e) => monthOf(e.start))
    if (m >= ms[0]) return Math.max(24, ys[0] - Math.min(60, (m - ms[0]) * 26))
    for (let k = 1; k < ms.length; k++) if (m >= ms[k]) return ys[k - 1] + ((ms[k - 1] - m) / Math.max(0.001, ms[k - 1] - ms[k])) * (ys[k] - ys[k - 1])
    return ys[ys.length - 1]
  }
  const TURN = mobile ? 0.9 : 0.75 // radians per milestone step
  const thetaAt = (y: number) => ((y - TOP) / (mobile ? 205 : 128)) * TURN

  // animation: refs updated each frame
  const dots = useRef<(HTMLButtonElement | null)[]>([])
  const conn = useRef<(SVGLineElement | null)[]>([])
  const segA = useRef<(SVGLineElement | null)[]>([])
  const segB = useRef<(SVGLineElement | null)[]>([])
  const rungs = useRef<(SVGLineElement | null)[]>([])
  const STEP = 14
  const nSeg = Math.ceil((H - 40) / STEP)
  const nRung = Math.ceil((H - 40) / 34)
  const side = (k: number) => (mobile ? 1 : k % 2 ? 1 : -1)
  const cardX = (k: number) => (side(k) < 0 ? cx - A - 46 : cx + A + 46)

  useEffect(() => {
    let raf = 0, phase = 0, lastY = window.scrollY, boost = 0
    const frame = () => {
      const dy = window.scrollY - lastY
      lastY = window.scrollY
      boost = boost * 0.92 + dy * 0.0016
      phase += (reduce ? 0 : 0.006) + boost
      const at = (y: number, off: number) => { const th = thetaAt(y) + phase + off; return { x: cx + Math.sin(th) * A, z: Math.cos(th) } }
      for (let i = 0; i < nSeg; i++) {
        const y1 = 40 + i * STEP, y2 = y1 + STEP
        for (const [arr, off] of [[segA.current, 0], [segB.current, Math.PI]] as const) {
          const l = arr[i]; if (!l) continue
          const p = at(y1, off), q = at(y2, off)
          l.setAttribute('x1', String(p.x)); l.setAttribute('y1', String(y1)); l.setAttribute('x2', String(q.x)); l.setAttribute('y2', String(y2))
          const z = (p.z + q.z) / 2
          l.style.opacity = String(0.25 + (z + 1) * 0.37)
          l.setAttribute('stroke-width', String(1.6 + (z + 1) * 1.6))
        }
      }
      for (let i = 0; i < nRung; i++) {
        const l = rungs.current[i]; if (!l) continue
        const y = 52 + i * 34
        const p = at(y, 0), q = at(y, Math.PI)
        l.setAttribute('x1', String(p.x)); l.setAttribute('x2', String(q.x)); l.setAttribute('y1', String(y)); l.setAttribute('y2', String(y))
        l.style.opacity = String(0.12 + Math.abs(Math.sin(thetaAt(y) + phase)) * 0.25)
      }
      sorted.forEach((_, k) => {
        const y = ys[k]
        const off = side(k) < 0 ? Math.PI : 0
        const p = at(y, off)
        const d = dots.current[k]
        if (d) { d.style.transform = `translate(-50%, -50%) translate(${p.x}px, ${y}px) scale(${0.75 + (p.z + 1) * 0.25})`; d.style.zIndex = p.z > 0 ? '4' : '1' }
        const l = conn.current[k]
        if (l) { l.setAttribute('x1', String(p.x)); l.setAttribute('y1', String(y)); l.setAttribute('x2', String(cardX(k))); l.setAttribute('y2', String(y)); l.style.opacity = String(0.35 + (p.z + 1) * 0.3) }
      })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ys, cx, A, nSeg, nRung, reduce, mobile])

  // year markers at the first milestone of each year that has a note
  const years = Object.keys(yearNotes).map(Number).filter((y) => sorted.some((e) => Number(e.start.slice(0, 4)) === y))
  const yearY = (yr: number) => ys[sorted.findIndex((e) => Number(e.start.slice(0, 4)) === yr)] - 58
  const ranges = sorted.filter((e) => e.end)
  const todayY = yAt('now')

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div role="group" aria-label={t('Khoảng cách', 'Spacing')} className="relative flex rounded-full border border-line bg-surface/80 p-1 backdrop-blur">
          {([['even', t('Theo mốc', 'By milestone'), Rows3], ['time', t('Theo thời gian', 'True to time'), Ruler]] as const).map(([k, label, I]) => (
            <button key={k} onClick={() => setMode(k)} className={cn('relative z-10 inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors', mode === k ? 'text-on-primary' : 'text-fg-2 hover:text-fg')}>
              {mode === k && <motion.span layoutId="helix-mode" className="absolute inset-0 -z-10 rounded-full bg-primary" />}<I size={13} />{label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 text-2xs text-fg-2">
          {(Object.keys(kindTone) as TimelineEvent['kind'][]).map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: kindTone[k].c }} />{pick(kindTone[k].label)}</span>)}
        </div>
        <span className="text-2xs text-fg-3 sm:ml-auto">{t('Cuộn trang để chuỗi xoắn quay nhanh hơn', 'Scroll and the helix turns faster')}</span>
      </div>

      <div ref={box} className="helix relative" style={{ height: H }}>
        {/* year bands: a line across with the year on the axis */}
        {years.map((yr) => (
          <div key={yr} className="pointer-events-none absolute inset-x-0" style={{ top: yearY(yr) }}>
            <div className="h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, var(--line-strong) 30%, var(--line-strong) 70%, transparent)' }} />
            <span className="absolute -top-3 z-[5] -translate-x-1/2 rounded-full border border-line-strong bg-bg px-2.5 py-0.5 font-mono text-xs font-semibold" style={{ left: cx }}>{yr}</span>
          </div>
        ))}

        {/* today */}
        <div className="pointer-events-none absolute inset-x-0 z-[2]" style={{ top: todayY }}>
          <div className="h-px w-full bg-danger/50" />
          <span className="absolute -top-2.5 rounded-full bg-danger px-2 py-0.5 text-[10px] font-semibold text-white" style={{ left: 0 }}>{t('hôm nay', 'today')}</span>
        </div>

        <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
          {Array.from({ length: nRung }, (_, i) => <line key={'r' + i} ref={(el) => { rungs.current[i] = el }} stroke="var(--fg-3)" strokeWidth="1.2" strokeDasharray="2 3" />)}
          {Array.from({ length: nSeg }, (_, i) => <line key={'a' + i} ref={(el) => { segA.current[i] = el }} strokeLinecap="round" style={{ stroke: `color-mix(in srgb, #0ea5e9 ${100 - (i / nSeg) * 100}%, #10b981)` }} />)}
          {Array.from({ length: nSeg }, (_, i) => <line key={'b' + i} ref={(el) => { segB.current[i] = el }} strokeLinecap="round" style={{ stroke: `color-mix(in srgb, #8b5cf6 ${100 - (i / nSeg) * 100}%, #f59e0b)` }} />)}
          {sorted.map((e, k) => <line key={'c' + e.id} ref={(el) => { conn.current[k] = el }} stroke={kindTone[e.kind].c} strokeWidth={hot === e.id ? 2 : 1} strokeDasharray={hot === e.id ? undefined : '3 3'} />)}
          {/* range brackets */}
          {ranges.map((e, r) => {
            const y1 = yAt(e.start), y2 = yAt(e.end!)
            const x = mobile ? 8 + (r % 3) * 5 : cx + (r % 2 ? 1 : -1) * (A + 18 + Math.floor(r / 2) * 7)
            return <line key={'g' + e.id} x1={x} x2={x} y1={y1} y2={Math.max(y1 + 6, y2)} stroke={kindTone[e.kind].c} strokeWidth={hot === e.id ? 4 : 2.5} strokeLinecap="round" opacity={hot === e.id ? 1 : 0.45} style={{ filter: `drop-shadow(0 0 4px ${kindTone[e.kind].c})` }} />
          })}
        </svg>

        {/* bases */}
        {sorted.map((e, k) => (
          <button key={'d' + e.id} ref={(el) => { dots.current[k] = el }} onMouseEnter={() => setHot(e.id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(e.id)}
            aria-label={pick(e.title)} className={cn('absolute top-0 left-0 rounded-full border-2 border-bg', e.key ? 'helix-key size-5' : 'size-3.5')}
            style={{ background: kindTone[e.kind].c, boxShadow: `0 0 ${hot === e.id ? 24 : 12}px ${kindTone[e.kind].c}`, color: kindTone[e.kind].c }} />
        ))}

        {/* floating cards */}
        {sorted.map((e, k) => {
          const s = side(k)
          const tone = kindTone[e.kind]
          const I = e.id === 'gux' || e.id === 'b1' ? BadgeCheck : tone.icon
          const w = mobile ? W - cx - A - 60 : Math.min(380, cx - A - 70)
          return (
            <motion.div key={'k' + e.id} className="absolute z-[3]" style={{ top: ys[k] - 46, width: w, ...(s < 0 ? { right: W - cardX(k) } : { left: cardX(k) }) }}
              initial={{ opacity: 0, x: s * 60, rotateY: s * -35 }} whileInView={{ opacity: 1, x: 0, rotateY: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
              <div className="floaty" style={{ ['--amp' as string]: '6px', ['--dur' as string]: `${5 + (k % 4)}s`, animationDelay: `${-k * 0.8}s` }}>
                <div onMouseEnter={() => setHot(e.id)} onMouseLeave={() => setHot(null)}
                  className={cn('helix-card group rounded-2xl p-3.5 sm:p-4', e.key && 'is-key', hot === e.id && 'is-hot')} style={{ ['--acc' as string]: tone.c }}>
                  <div className="flex items-center gap-2">
                    <span className="grid size-6 place-items-center rounded-lg text-white" style={{ background: tone.c }}><I size={13} /></span>
                    <span className="font-mono text-[11px] text-fg-3">{fmtWhen(e)}</span>
                    {e.key && <span className="ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold" style={{ background: `color-mix(in srgb, ${tone.c} 18%, transparent)`, color: tone.c }}>{t('mốc chính', 'key')}</span>}
                  </div>
                  <p className="mt-2 text-sm leading-snug font-semibold">{pick(e.title)}</p>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-fg-2 group-hover:line-clamp-none">{pick(e.detail)}</p>
                  {e.project && <Link to={`/projects/${e.project}`} className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium hover:underline" style={{ color: tone.c }}>{t('Tài liệu dự án', 'Project docs')}<ArrowUpRight size={11} /></Link>}
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* year summaries */}
      <div className="mt-10 grid gap-3 [perspective:1000px] sm:grid-cols-2 lg:grid-cols-4">
        {Object.keys(yearNotes).map(Number).sort((a, b) => b - a).map((yr, i) => (
          <motion.div key={yr} className="helix-card rounded-2xl p-4" style={{ ['--acc' as string]: 'var(--primary)' }}
            initial={{ opacity: 0, rotateX: -50, y: 20 }} whileInView={{ opacity: 1, rotateX: 0, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.6 }}>
            <p className="font-mono text-2xl font-semibold tracking-tight text-primary">{yr}</p>
            <p className="mt-1 text-xs leading-relaxed text-fg-2">{pick(yearNotes[yr])}</p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
