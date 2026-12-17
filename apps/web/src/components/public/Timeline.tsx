import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Locate, ZoomIn, ZoomOut } from 'lucide-react'
import type { TimelineEvent } from '@/data/profile'
import type { Loc } from '@/i18n'
import { pick, useT, getLang } from '@/i18n'
import { cn } from '@/lib/cn'

const Y0 = 2023
const Y1 = 2028
const MONTHS = (Y1 - Y0 + 1) * 12
const TODAY = new Date()
const MAX = 170
const AXIS = 46
const MROW = 26
const LANE = 38

/** Month position (fractional) from YYYY-MM or YYYY-MM-DD. */
function pos(d: string | 'now'): number {
  if (d === 'now') return (TODAY.getFullYear() - Y0) * 12 + TODAY.getMonth() + TODAY.getDate() / 31
  const [y, m, day] = d.split('-').map(Number)
  return (y - Y0) * 12 + (m - 1) + (day ? (day - 1) / 31 : 0)
}
const yearOf = (d: string) => Number(d.slice(0, 4))

export function fmtWhen(e: TimelineEvent) {
  const lang = getLang()
  const f = (d: string | 'now') => {
    if (d === 'now') return lang === 'en' ? 'now' : 'nay'
    const [y, m, day] = d.split('-')
    return day ? `${day}/${m}/${y}` : `${m}/${y}`
  }
  return `${e.approx ? '~' : ''}${f(e.start)}${e.end ? ` → ${f(e.end)}` : ''}`
}

const kindStyle: Record<TimelineEvent['kind'], { bar: string; dot: string }> = {
  education: { bar: 'bg-info-soft text-info border-info/40', dot: 'bg-info' },
  project: { bar: 'bg-primary-soft text-primary border-primary/40', dot: 'bg-primary' },
  milestone: { bar: 'bg-warn-soft text-warn border-warn/40', dot: 'bg-warn' },
  future: { bar: 'bg-surface-2 text-fg-2 border-dashed border-line-strong', dot: 'bg-fg-3' },
}

/**
 * Zoomable journey timeline. Zoom with the buttons, the Year / Quarter / Month presets, Ctrl + wheel or a
 * trackpad pinch; drag to pan. Ranges sit in lanes, milestones on top; important milestones are larger.
 */
export function Timeline({ events, yearNotes }: { events: TimelineEvent[]; yearNotes: Record<number, Loc> }) {
  const t = useT()
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(900)
  const fit = Math.max(8, (width - 24) / MONTHS)
  const [ppm, setPpm] = useState<number | null>(null)
  const scale = ppm ?? fit
  const [sel, setSel] = useState<string | null>('pdw')
  const [year, setYear] = useState<number | null>(null)
  const anchor = useRef<number | null>(null)
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [scrollX, setScrollX] = useState(0)

  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width)); ro.observe(el)
    return () => ro.disconnect()
  }, [])

  /** Change zoom keeping the month under `centerPx` (viewport x) fixed. */
  const zoomTo = useCallback((next: number, centerPx?: number) => {
    const el = box.current; if (!el) return
    const c = centerPx ?? el.clientWidth / 2
    anchor.current = (el.scrollLeft + c - 12) / scale
    const v = Math.min(MAX, Math.max(fit, next))
    setPpm(v <= fit + 0.01 ? null : v)
    requestAnimationFrame(() => { if (anchor.current != null) { el.scrollLeft = anchor.current * v + 12 - c; anchor.current = null } })
  }, [scale, fit])

  const focusYear = (y: number) => {
    setYear(y)
    const v = Math.max(fit, Math.min(MAX, (width - 24) / 13))
    setPpm(v)
    requestAnimationFrame(() => box.current?.scrollTo({ left: (y - Y0) * 12 * v - 8, behavior: 'smooth' }))
  }
  const toToday = () => {
    const v = Math.max(scale, 60); setPpm(v)
    requestAnimationFrame(() => box.current?.scrollTo({ left: pos('now') * v - width / 2, behavior: 'smooth' }))
  }

  // Ctrl/Cmd + wheel (and trackpad pinch, which arrives as ctrl+wheel) zooms; must be non-passive.
  useEffect(() => {
    const el = box.current; if (!el) return
    const h = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomTo(scale * Math.exp(-e.deltaY * 0.004), e.clientX - r.left)
    }
    el.addEventListener('wheel', h, { passive: false })
    return () => el.removeEventListener('wheel', h)
  }, [zoomTo, scale])

  const level = scale >= 60 ? 'month' : scale >= 26 ? 'quarter' : 'year'

  // Layout: ranges into lanes, milestone labels into rows without overlap.
  const layout = useMemo(() => {
    const ranges = events.filter((e) => e.end).sort((a, b) => pos(a.start) - pos(b.start))
    const laneEnd: number[] = []
    const lanes = new Map<string, number>()
    for (const r of ranges) {
      const s = pos(r.start) * scale, e = pos(r.end!) * scale
      const lw = pick(r.title).length * 6.4 + 22
      let l = laneEnd.findIndex((x) => x + 8 <= s)
      if (l < 0) { l = laneEnd.length; laneEnd.push(0) }
      laneEnd[l] = Math.max(e, s + lw) // a narrow bar puts its label outside, so reserve the label width
      lanes.set(r.id, l)
    }
    // Zoomed out, only important milestones are drawn (the others are listed in the year cards).
    const points = events.filter((e) => !e.end && (e.key || scale >= 26)).sort((a, b) => pos(a.start) - pos(b.start))
    const rowEnd: number[] = []
    const rows = new Map<string, { row: number; label: boolean; flip: boolean }>()
    for (const p of points) {
      const x = pos(p.start) * scale
      const w = pick(p.title).length * 6.6 + 26
      // Near the right end of the track the label goes to the left of its dot so it is never cut off.
      const flip = x + w > MONTHS * scale
      const from = flip ? x - w : x
      let r = rowEnd.findIndex((e) => e + 6 <= from)
      if (r < 0) { r = rowEnd.length; rowEnd.push(-1e9) }
      rowEnd[r] = flip ? x + 14 : x + w
      rows.set(p.id, { row: r, label: true, flip })
    }
    const mRows = Math.max(1, ...[...rows.values()].map((v) => v.row + 1))
    return { lanes, laneCount: laneEnd.length, rows, mRows }
  }, [events, scale])

  const trackW = MONTHS * scale + 24
  const laneTop = AXIS + layout.mRows * MROW + 10
  const height = laneTop + layout.laneCount * LANE + 14
  const selected = events.find((e) => e.id === sel)
  const monthNames = getLang() === 'en' ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] : Array.from({ length: 12 }, (_, i) => `T${i + 1}`)
  const years = Array.from({ length: Y1 - Y0 + 1 }, (_, i) => Y0 + i)

  const onDown = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest('button')) return; drag.current = { x: e.clientX, left: box.current!.scrollLeft, moved: false } }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 3 && !d.moved) { d.moved = true; setDragging(true); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }
    if (d.moved) box.current!.scrollLeft = d.left - dx
  }
  const onUp = () => { drag.current = null; setDragging(false) }

  return (
    <div>
      {/* Controls */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t('Mức thu phóng', 'Zoom level')} className="relative flex rounded-lg border border-line bg-surface p-0.5">
          {([['year', t('Năm', 'Year'), fit], ['quarter', t('Quý', 'Quarter'), 34], ['month', t('Tháng', 'Month'), 96]] as const).map(([k, label, v]) => (
            <button key={k} onClick={() => { setYear(null); if (k === 'year') { zoomTo(v); return } const target = selected ? pos(selected.start) : pos('now'); setPpm(v); requestAnimationFrame(() => box.current?.scrollTo({ left: target * v - width / 2, behavior: 'smooth' })) }} className={cn('relative z-10 h-7 rounded-md px-3 text-xs font-medium transition-colors', level === k ? 'text-on-primary' : 'text-fg-2 hover:text-fg')}>
              {level === k && <motion.span layoutId="tl-zoom" className="absolute inset-0 -z-10 rounded-md bg-primary" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center rounded-lg border border-line bg-surface">
          <button onClick={() => zoomTo(scale / 1.5)} aria-label={t('Thu nhỏ', 'Zoom out')} className="grid size-8 place-items-center text-fg-2 hover:text-fg disabled:opacity-40" disabled={scale <= fit + 0.01}><ZoomOut size={15} /></button>
          <input type="range" min={0} max={100} value={Math.round((Math.log(scale / fit) / Math.log(MAX / fit)) * 100) || 0}
            onChange={(e) => zoomTo(fit * Math.pow(MAX / fit, Number(e.target.value) / 100))} aria-label={t('Thu phóng', 'Zoom')} className="w-24 accent-[var(--primary)] sm:w-32" />
          <button onClick={() => zoomTo(scale * 1.5)} aria-label={t('Phóng to', 'Zoom in')} className="grid size-8 place-items-center text-fg-2 hover:text-fg disabled:opacity-40" disabled={scale >= MAX}><ZoomIn size={15} /></button>
        </div>
        <button onClick={toToday} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs text-fg-2 hover:text-fg"><Locate size={13} />{t('Hôm nay', 'Today')}</button>
        <p className="ml-auto hidden text-2xs text-fg-3 md:block">{t('Ctrl + cuộn hoặc chụm 2 ngón để thu phóng · kéo để di chuyển', 'Ctrl + scroll or pinch to zoom · drag to pan')}</p>
      </div>

      {/* Track */}
      <div className="tile p-0">
        <div ref={box} onScroll={(e) => setScrollX(e.currentTarget.scrollLeft)} className={cn('tl-scroller', dragging && 'dragging')} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <motion.div className="relative" animate={{ width: trackW }} initial={false} transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }} style={{ height }}>
            {/* year bands + labels */}
            {years.map((y, i) => (
              <div key={y} className={cn('absolute top-0 bottom-0 border-l border-line', i % 2 ? 'bg-surface-2/40' : '', year === y && 'bg-primary-soft/40')} style={{ left: 12 + i * 12 * scale, width: 12 * scale }}>
                <button onClick={() => focusYear(y)} className="sticky left-0 ml-2 mt-2 font-mono text-xs font-semibold text-fg hover:text-primary">{y}</button>
              </div>
            ))}
            {/* quarter / month ticks */}
            {level !== 'year' && Array.from({ length: MONTHS }, (_, m) => m).filter((m) => m % 12 !== 0 && (level === 'month' || m % 3 === 0)).map((m) => (
              <div key={m} className="absolute top-7 bottom-0 border-l border-dashed border-line/70" style={{ left: 12 + m * scale }}>
                <span className="absolute top-0 left-1 font-mono text-[10px] text-fg-3">{level === 'month' ? monthNames[m % 12] : `Q${(m % 12) / 3 + 1}`}</span>
              </div>
            ))}
            {/* today */}
            <div className="absolute top-6 bottom-0 z-[1] w-px bg-danger/70" style={{ left: 12 + pos('now') * scale }}>
              <span className="absolute -top-0.5 left-1 rounded bg-danger px-1 font-mono text-[10px] text-white">{t('nay', 'now')}</span>
            </div>

            {/* milestones */}
            {events.filter((e) => !e.end && layout.rows.has(e.id)).map((e, i) => {
              const r = layout.rows.get(e.id)!
              const x = 12 + pos(e.start) * scale
              const st = kindStyle[e.kind]
              return (
                <motion.button key={e.id} onClick={() => setSel(e.id)} title={pick(e.title)}
                  initial={{ opacity: 0, y: -8 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.04 * i }}
                  className={cn('group absolute z-[2] flex items-center gap-1.5 whitespace-nowrap rounded-full text-left text-xs', r.flip ? 'flex-row-reverse pl-2' : 'pr-2', sel === e.id && 'text-primary')}
                  style={r.flip ? { right: trackW - x - (e.key ? 7 : 5), top: AXIS + r.row * MROW } : { left: x - (e.key ? 7 : 5), top: AXIS + r.row * MROW }}>
                  <span className={cn('relative shrink-0 rounded-full ring-2 ring-surface transition-transform group-hover:scale-125', st.dot, e.key ? 'size-3.5' : 'size-2.5', e.key && 'dot-live', sel === e.id && 'scale-125')} style={{ color: 'currentColor' }} />
                  {r.label && <span className={cn('rounded px-1 py-0.5', e.key ? 'font-semibold text-fg' : 'text-fg-2', 'bg-surface/80 group-hover:text-primary')}>{pick(e.title)}</span>}
                </motion.button>
              )
            })}
            {/* ranges */}
            {events.filter((e) => e.end).map((e, i) => {
              const l = layout.lanes.get(e.id)!
              const x = 12 + pos(e.start) * scale
              const w = Math.max(10, (pos(e.end!) - pos(e.start)) * scale)
              const st = kindStyle[e.kind]
              const narrow = w < pick(e.title).length * 6.4 + 16
              return (
                <motion.button key={e.id} onClick={() => setSel(e.id)} title={pick(e.title)}
                  initial={{ opacity: 0, scaleX: 0 }} whileInView={{ opacity: 1, scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.1 + 0.06 * i, ease: [0.2, 0.8, 0.2, 1] }}
                  className={cn('absolute z-[2] flex h-[30px] origin-left items-center rounded-lg border text-left text-xs font-medium transition-shadow', narrow ? 'px-0' : 'overflow-hidden px-2', st.bar, e.key && 'font-semibold', sel === e.id && 'ring-2 ring-primary ring-offset-1 ring-offset-surface', e.end === 'now' && !narrow && '[mask-image:linear-gradient(90deg,#000_80%,transparent)]')}
                  style={{ left: x, width: w, top: laneTop + l * LANE }}>
                  <span className={narrow ? 'absolute left-full ml-1.5 whitespace-nowrap text-fg-2' : 'truncate'} style={narrow ? undefined : { transform: `translateX(${Math.max(0, Math.min(scrollX - x + 8, w - pick(e.title).length * 6.4 - 24))}px)` }}>{pick(e.title)}</span>
                </motion.button>
              )
            })}
          </motion.div>
        </div>
      </div>

      {/* Selected event */}
      <AnimatePresence mode="wait">
        {selected && (
          <motion.div key={selected.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}
            className="mt-3 flex flex-wrap items-start gap-4 rounded-xl border border-line bg-surface p-4">
            <span className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', kindStyle[selected.kind].dot)} />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-2xs text-fg-3">{fmtWhen(selected)}</p>
              <p className="mt-0.5 font-semibold">{pick(selected.title)}</p>
              <p className="mt-1 max-w-[70ch] text-sm text-fg-2">{pick(selected.detail)}</p>
            </div>
            {selected.project && <Link to={`/projects/${selected.project}`} className="inline-flex h-8 items-center gap-1.5 self-center rounded-lg border border-line px-3 text-xs font-medium hover:border-primary hover:text-primary">{t('Xem tài liệu dự án', 'Read project docs')}<ArrowRight size={13} /></Link>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Year summaries: readable without interacting with the chart */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {years.filter((y) => yearNotes[y] || events.some((e) => yearOf(e.start) === y)).map((y, i) => {
          const evs = events.filter((e) => yearOf(e.start) === y)
          return (
            <motion.button key={y} onClick={() => focusYear(y)} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: 0.05 * i, duration: 0.45 }}
              className={cn('tile tile-link flex flex-col justify-start p-4 text-left', year === y && 'border-primary')}>
              <div className="flex w-full items-baseline justify-between"><span className="font-mono text-2xl font-semibold tracking-tight">{y}</span><span className="text-2xs text-fg-3">{evs.length} {t('mốc', 'events')}</span></div>
              {yearNotes[y] && <p className="mt-1.5 text-sm text-fg-2">{pick(yearNotes[y])}</p>}
              <ul className="mt-3 grid gap-1.5">
                {evs.map((e) => <li key={e.id} className="flex items-start gap-2 text-xs"><span className={cn('mt-1 size-1.5 shrink-0 rounded-full', kindStyle[e.kind].dot)} /><span className={cn(e.key ? 'font-medium text-fg' : 'text-fg-2')}>{pick(e.title)}</span></li>)}
              </ul>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
