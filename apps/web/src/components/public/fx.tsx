import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { animate, motion, useInView, useReducedMotion, type Variants } from 'motion/react'
import {
  Award, BadgeCheck, BookOpen, Box, Boxes, CalendarRange, Cpu, Database, FileText, GitMerge, GraduationCap, Languages,
  LayoutTemplate, Leaf, MapPin, MonitorSmartphone, PenTool, Rocket, Server, ShieldCheck, Smartphone, Sparkles, TestTubes, TrainFront, Workflow,
  Network, type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import type { ProjectDoc } from '@/data/projectDocs'

export const ease = [0.2, 0.8, 0.2, 1] as const

/** Fades and lifts its children in when scrolled into view (once). */
export function Reveal({ children, delay = 0, y = 18, className, as = 'div' }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'section' | 'li' | 'article' }) {
  const M = motion[as]
  return (
    <M className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.55, delay, ease }}>
      {children}
    </M>
  )
}

export const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } }
export const rise: Variants = { hidden: { opacity: 0, y: 16, scale: 0.985 }, show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease } } }

/** Number that counts up when visible. */
export function CountUp({ to, className, duration = 1.2 }: { to: number; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [v, setV] = useState(reduce ? to : to > 1000 ? to - 40 : 0)
  useEffect(() => {
    if (!inView || reduce) return
    const c = animate(to > 1000 ? to - 40 : 0, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) })
    return () => c.stop()
  }, [inView, to, duration, reduce])
  return <span ref={ref} className={className}>{v}</span>
}

/** Sets --mx/--my so `.tile::before` draws a soft spotlight under the pointer. */
export const spotlight = (e: PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`)
}

/** A bento tile. With `to`, the whole tile is a link that lifts on hover. */
export function Tile({ children, className, to, href, area, style, still }: { children: ReactNode; className?: string; to?: string; href?: string; area?: string; style?: CSSProperties; /** Skip the entrance variant (the parent animates it instead). */ still?: boolean }) {
  const cls = cn('tile block p-5 sm:p-6', (to || href) && 'tile-link', className)
  const inner = to ? <Link to={to} className={cls} style={style} onPointerMove={spotlight}>{children}</Link>
    : href ? <a href={href} target="_blank" rel="noreferrer" className={cls} style={style} onPointerMove={spotlight}>{children}</a>
    : <div className={cls} style={style} onPointerMove={spotlight}>{children}</div>
  if (still) return <div data-area={area} style={area ? { gridArea: area } : undefined} className="flex [&>*]:flex-1">{inner}</div>
  return <motion.div data-area={area} style={area ? { gridArea: area } : undefined} variants={rise} className="flex [&>*]:flex-1">{inner}</motion.div>
}

export function SectionTitle({ eyebrow, title, sub, action, className }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <Reveal className={cn('mb-6 flex flex-wrap items-end justify-between gap-3', className)}>
      <div className="max-w-[68ch]">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="pub-h2">{title}</h2>
        {sub && <p className="mt-2 text-md text-fg-2">{sub}</p>}
      </div>
      {action}
    </Reveal>
  )
}

export const icons: Record<string, LucideIcon> = {
  server: Server, layout: LayoutTemplate, shield: ShieldCheck, sparkles: Sparkles, rocket: Rocket, box: Boxes,
  arch: Network, db: Database, test: TestTubes, cube: Box, doc: FileText, flow: GitMerge, pen: PenTool,
  grad: GraduationCap, calendar: CalendarRange, pin: MapPin, lang: Languages, award: Award, cert: BadgeCheck,
  book: BookOpen, phone: Smartphone, mobile: MonitorSmartphone, leaf: Leaf, train: TrainFront, workspace: Workflow, cpu: Cpu,
}

/** Abstract cover for a project: accent wash, grid, and a large outlined icon that drifts on hover. */
export function ProjectArt({ doc, className, big }: { doc: ProjectDoc; className?: string; big?: boolean }) {
  const Icon = icons[doc.icon] ?? Boxes
  return (
    <div className={cn('group/art relative overflow-hidden rounded-xl border border-line', className)}
      style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${doc.accent} 22%, var(--surface)) 0%, color-mix(in srgb, ${doc.accent} 6%, var(--surface)) 70%)` }}>
      <div className="grid-bg absolute inset-0 opacity-50 [mask-image:linear-gradient(160deg,#000,transparent_75%)]" />
      <svg className="absolute -right-6 -bottom-10 h-[150%] w-auto opacity-30" viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="46" fill="none" stroke={doc.accent} strokeWidth=".6" strokeDasharray="2 3" className="origin-center transition-transform duration-[1.6s] ease-out group-hover/art:rotate-45" />
        <circle cx="50" cy="50" r="30" fill="none" stroke={doc.accent} strokeWidth=".6" />
      </svg>
      <Icon strokeWidth={1.2} className={cn('absolute transition-transform duration-500 ease-out group-hover/art:-translate-y-1 group-hover/art:rotate-[-6deg]', big ? 'right-6 bottom-5 size-24' : 'right-4 bottom-3 size-14')} style={{ color: doc.accent }} />
    </div>
  )
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex h-6 items-center rounded-full border border-line bg-surface-2/60 px-2.5 text-xs text-fg-2', className)}>{children}</span>
}
