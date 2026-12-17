import { getLang } from '@/i18n'
import { forwardRef, useEffect, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { Link } from 'react-router'
import { ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { JobStatus, ProjectStatus, Visibility } from '@/data/types'

/* ---------------- Buttons ---------------- */
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'md' | 'sm'; icon?: ReactNode }
const btnBase = 'inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors duration-150 disabled:opacity-50'
const btnVariant = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'border border-line bg-surface text-fg hover:bg-surface-2 hover:border-line-strong',
  ghost: 'text-fg-2 hover:bg-surface-2 hover:text-fg',
  danger: 'border border-line bg-surface text-danger hover:bg-danger-soft hover:border-danger/40',
}
const btnSize = { md: 'h-9 px-3 text-sm', sm: 'h-7 px-2 text-xs' }

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'secondary', size = 'md', icon, className, children, ...rest }, ref) {
  return <button ref={ref} className={cn(btnBase, btnVariant[variant], btnSize[size], className)} {...rest}>{icon}{children}</button>
})

export function ButtonLink({ to, variant = 'secondary', size = 'md', icon, className, children }: { to: string; variant?: BtnProps['variant']; size?: BtnProps['size']; icon?: ReactNode; className?: string; children: ReactNode }) {
  const ext = /^(https?:|mailto:)/.test(to)
  const cls = cn(btnBase, btnVariant[variant], btnSize[size], className)
  return ext ? <a href={to} target="_blank" rel="noreferrer" className={cls}>{icon}{children}</a> : <Link to={to} className={cls}>{icon}{children}</Link>
}

export function IconButton({ label, side, active, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; side?: 'right'; active?: boolean }) {
  return (
    <button aria-label={label} data-tip={label} data-tip-side={side} className={cn(!/(^|\s)hidden(\s|$)/.test(className ?? '') && 'grid', 'size-8 shrink-0 place-items-center rounded-md text-fg-2 transition-colors duration-150 hover:bg-surface-2 hover:text-fg', active && 'bg-surface-2 text-fg', className)} {...rest}>
      {children}
    </button>
  )
}

/* ---------------- Form controls ---------------- */
const control = 'rounded-md border border-line bg-surface text-fg placeholder:text-fg-3 outline-none transition-colors duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15'
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(control, !/(^|\s)w-/.test(className ?? '') && 'w-full', !/(^|\s)h-/.test(className ?? '') && 'h-9', 'px-3 text-[16px] sm:text-sm', className)} {...rest} />
})
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(control, 'w-full px-3 py-2 text-[16px] leading-relaxed sm:text-sm', className)} {...rest} />
})
export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(control, !/(^|\s)w-/.test(className ?? '') && 'w-full', !/(^|\s)h-/.test(className ?? '') && 'h-9', !/(^|\s)px-/.test(className ?? '') && 'px-2', !/(^|\s)text-(2xs|xs)/.test(className ?? '') && 'text-[16px] sm:text-sm', className)} {...rest}>{children}</select>
}
export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('grid gap-1.5', className)}>
      <span className="text-xs font-medium text-fg-2">{label}</span>
      {children}
      {error ? <span className="text-xs text-danger">{error}</span> : hint && <span className="text-xs text-fg-3">{hint}</span>}
    </label>
  )
}

/* ---------------- Badges ---------------- */
export type Tone = 'neutral' | 'ok' | 'warn' | 'danger' | 'info' | 'primary'
const toneCls: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-fg-2 border-line',
  ok: 'bg-ok-soft text-ok border-transparent',
  warn: 'bg-warn-soft text-warn border-transparent',
  danger: 'bg-danger-soft text-danger border-transparent',
  info: 'bg-info-soft text-info border-transparent',
  primary: 'bg-primary-soft text-primary border-transparent',
}
export function Badge({ tone = 'neutral', dot, children, className }: { tone?: Tone; dot?: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={cn(!/(^|\s)hidden(\s|$)/.test(className ?? '') && 'inline-flex', 'h-5 items-center gap-1.5 rounded border px-1.5 text-2xs font-medium whitespace-nowrap', toneCls[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}{children}
    </span>
  )
}
export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-5 items-center rounded border border-line px-1.5 font-mono text-2xs text-fg-2">{children}</span>
}


/** A label map whose values follow the current UI language (read at render time). */
function bi<K extends string>(vi: Record<K, string>, en: Record<K, string>): Record<K, string> {
  const o = {} as Record<K, string>
  for (const k of Object.keys(vi) as K[]) Object.defineProperty(o, k, { enumerable: true, get: () => (getLang() === 'en' ? en[k] : vi[k]) })
  return o
}

const visLabel = bi<Visibility>({ public: 'Công khai', draft: 'Nháp', private: 'Riêng tư' }, { public: 'Public', draft: 'Draft', private: 'Private' })
const visTone: Record<Visibility, Tone> = { public: 'ok', draft: 'warn', private: 'neutral' }
export const VisibilityBadge = ({ v }: { v: Visibility }) => <Badge tone={visTone[v]} dot>{visLabel[v]}</Badge>

export const projectStatusLabel = bi<ProjectStatus>({ active: 'Đang làm', completed: 'Hoàn thành', archived: 'Lưu trữ', paused: 'Tạm dừng' }, { active: 'Active', completed: 'Completed', archived: 'Archived', paused: 'Paused' })
const projTone: Record<ProjectStatus, Tone> = { active: 'warn', completed: 'ok', archived: 'neutral', paused: 'neutral' }
export const ProjectStatusBadge = ({ s }: { s: ProjectStatus }) => <Badge tone={projTone[s]} dot>{projectStatusLabel[s]}</Badge>

export const jobStatusLabel = bi<JobStatus>({ interested: 'Quan tâm', preparing: 'Đang chuẩn bị', applied: 'Đã nộp', screening: 'Sàng lọc', interview: 'Phỏng vấn', offer: 'Offer', rejected: 'Từ chối', withdrawn: 'Rút đơn' }, { interested: 'Interested', preparing: 'Preparing', applied: 'Applied', screening: 'Screening', interview: 'Interview', offer: 'Offer', rejected: 'Rejected', withdrawn: 'Withdrawn' })
const jobTone: Record<JobStatus, Tone> = { interested: 'neutral', preparing: 'neutral', applied: 'info', screening: 'info', interview: 'warn', offer: 'ok', rejected: 'danger', withdrawn: 'neutral' }
export const JobStatusBadge = ({ s }: { s: JobStatus }) => <Badge tone={jobTone[s]} dot>{jobStatusLabel[s]}</Badge>

export type Impl = 'done' | 'partial' | 'prototype' | 'planned'
export const implLabel = bi<Impl>({ done: 'Hoạt động', partial: 'Một phần', prototype: 'Bản mẫu UI', planned: 'Chưa triển khai' }, { done: 'Working', partial: 'Partial', prototype: 'UI prototype', planned: 'Planned' })
const implTone: Record<Impl, Tone> = { done: 'ok', partial: 'info', prototype: 'warn', planned: 'neutral' }
export const ImplBadge = ({ s, title }: { s: Impl; title?: string }) => <span title={title}><Badge tone={implTone[s]}>{implLabel[s]}</Badge></span>

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="inline-flex h-5 items-center rounded border border-line bg-surface-2 px-1.5 font-mono text-2xs text-fg-2">{children}</kbd>
}

/* ---------------- Layout pieces ---------------- */
export type Crumb = { label: string; to?: string }
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-xs text-fg-3">
      {items.map((c, i) => (
        <span key={i} className="flex min-w-0 items-center gap-1">
          {i > 0 && <ChevronRight size={12} className="shrink-0" />}
          {c.to ? <Link to={c.to} className="truncate hover:text-fg">{c.label}</Link> : <span className="truncate text-fg-2">{c.label}</span>}
        </span>
      ))}
    </nav>
  )
}

export function PageHeader({ crumbs, title, meta, actions, impl, implNote, children }: { crumbs?: Crumb[]; title: ReactNode; meta?: ReactNode; actions?: ReactNode; impl?: Impl; implNote?: string; children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-surface px-4 pt-3 sm:px-6">
      {crumbs && <Breadcrumbs items={crumbs} />}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <div className="min-w-[min(100%,280px)] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl leading-tight font-semibold tracking-[-0.01em]">{title}</h1>
            {impl && <ImplBadge s={impl} title={implNote} />}
          </div>
          {meta && <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg-2">{meta}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  )
}

export function Tabs<K extends string>({ tabs, value, onChange, className }: { tabs: { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void; className?: string }) {
  return (
    <div role="tablist" className={cn('scroll-x -mb-px flex gap-1', className)}>
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className={cn('flex h-9 shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-sm transition-colors duration-150', value === t.key ? 'border-primary font-medium text-fg' : 'border-transparent text-fg-2 hover:text-fg')}>
          {t.label}{t.count !== undefined && <span className="rounded bg-surface-2 px-1 font-mono text-2xs text-fg-3">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Segmented<K extends string>({ options, value, onChange, label }: { options: { key: K; label: string; icon?: ReactNode }[]; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex h-8 shrink-0 items-center rounded-md border border-line bg-surface-2 p-0.5">
      {options.map((o) => (
        <button key={o.key} role="radio" aria-checked={value === o.key} onClick={() => onChange(o.key)} title={o.label}
          className={cn('flex h-full items-center gap-1.5 rounded-[5px] px-2 text-xs transition-colors duration-150', value === o.key ? 'bg-surface text-fg shadow-sm' : 'text-fg-2 hover:text-fg')}>
          {o.icon}{(!o.icon || options.length < 4) && <span className={cn(o.icon && 'hidden md:inline')}>{o.label}</span>}
        </button>
      ))}
    </div>
  )
}

export function Panel({ title, actions, children, className, bodyClass }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('rounded-lg border border-line bg-surface', className)}>
      {title && (
        <header className="flex h-10 items-center justify-between gap-2 border-b border-line px-3">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          {actions && <div className="flex items-center gap-1">{actions}</div>}
        </header>
      )}
      <div className={bodyClass ?? 'p-3'}>{children}</div>
    </section>
  )
}

export function Toolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex min-h-11 flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-1.5 sm:px-6', className)}>{children}</div>
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {icon && <div className="mb-3 text-fg-3">{icon}</div>}
      <p className="text-sm font-medium">{title}</p>
      {body && <p className="mt-1 max-w-[46ch] text-sm text-fg-2">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ---------------- Overlays ---------------- */
function useEscape(onClose: () => void, active = true) {
  useEffect(() => {
    if (!active) return
    const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onClose, active])
}

export function Modal({ open, onClose, title, children, footer, width = 520 }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; width?: number }) {
  useEscape(onClose, open)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open) setTimeout(() => ref.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus(), 0) }, [open])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[10vh]" onMouseDown={onClose}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className="anim-in w-full rounded-xl border border-line bg-elevated" style={{ maxWidth: width, boxShadow: 'var(--shadow)' }} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex h-12 items-center justify-between border-b border-line px-4">
          <h2 className="text-md font-semibold">{title}</h2>
          <IconButton label={getLang() === 'en' ? 'Close' : 'Đóng'} onClick={onClose}><X size={16} /></IconButton>
        </header>
        <div className="p-4">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-line px-4 py-3">{footer}</footer>}
      </div>
    </div>
  )
}

export function Drawer({ open, onClose, title, children, side = 'right', width = 360 }: { open: boolean; onClose: () => void; title: string; children: ReactNode; side?: 'right' | 'left'; width?: number }) {
  useEscape(onClose, open)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 bg-black/40" onMouseDown={onClose}>
      <aside role="dialog" aria-label={title} className={cn('anim-drawer absolute inset-y-0 flex w-[88vw] flex-col border-line bg-surface', side === 'right' ? 'right-0 border-l' : 'left-0 border-r')} style={{ maxWidth: width }} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-line px-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          <IconButton label={getLang() === 'en' ? 'Close' : 'Đóng'} onClick={onClose}><X size={16} /></IconButton>
        </header>
        <div className="scroll-y min-h-0 flex-1">{children}</div>
      </aside>
    </div>
  )
}

/** Dropdown / context menu. */
export function Menu({ trigger, items, align = 'right' }: { trigger: (open: () => void) => ReactNode; items: ({ label: string; icon?: ReactNode; onSelect: () => void; danger?: boolean; disabled?: boolean } | 'sep')[]; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEscape(() => setOpen(false), open)
  useEffect(() => {
    if (!open) return
    const f = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [open])
  return (
    <div ref={ref} className="relative">
      {trigger(() => setOpen((o) => !o))}
      {open && (
        <div role="menu" className={cn('anim-in absolute top-full z-40 mt-1 min-w-[180px] rounded-lg border border-line bg-elevated p-1', align === 'right' ? 'right-0' : 'left-0')} style={{ boxShadow: 'var(--shadow)' }}>
          {items.map((it, i) =>
            it === 'sep' ? <div key={i} className="my-1 border-t border-line" /> : (
              <button key={i} role="menuitem" disabled={it.disabled} onClick={() => { setOpen(false); it.onSelect() }}
                className={cn('flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-surface-2 disabled:opacity-50', it.danger ? 'text-danger' : 'text-fg')}>
                {it.icon}{it.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}

/** Confirm dialog replacement for window.confirm (which is blocked in sandboxed frames). */
export function useConfirm() {
  const [state, setState] = useState<null | { title: string; body: string; action: string; run: () => void }>(null)
  const ask = (title: string, body: string, action: string, run: () => void) => setState({ title, body, action, run })
  const node = (
    <Modal open={!!state} onClose={() => setState(null)} title={state?.title ?? ''} width={420}
      footer={<><Button onClick={() => setState(null)}>Huỷ</Button><Button variant="danger" onClick={() => { state?.run(); setState(null) }}>{state?.action}</Button></>}>
      <p className="text-sm text-fg-2">{state?.body}</p>
    </Modal>
  )
  return { ask, node }
}

/* ---------------- Misc ---------------- */
export function Progress({ value, label }: { value: number; label?: string }) {
  return (
    <div className="flex items-center gap-2" aria-label={label ?? `${getLang() === 'en' ? 'Progress' : 'Tiến độ'} ${value}%`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} /></div>
      <span className="w-8 text-right font-mono text-2xs text-fg-2">{value}%</span>
    </div>
  )
}

export function Meta({ children }: { children: ReactNode }) {
  return <span className="font-mono text-2xs text-fg-3">{children}</span>
}
