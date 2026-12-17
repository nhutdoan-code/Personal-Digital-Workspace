import { useEffect, useRef, useState } from 'react'
import { create } from 'zustand'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, Mail, MessageCircle, Phone, Send, X } from 'lucide-react'
import { BrandIcon } from '@/components/BrandIcon'
import { useWS } from '@/store/ws'
import { useT } from '@/i18n'
import { profile } from '@/data/seed'
import avatar from '@/assets/avatar.webp'
import { cn } from '@/lib/cn'

export const useContact = create<{ open: boolean; setOpen: (v: boolean) => void }>((set) => ({ open: false, setOpen: (open) => set({ open }) }))

/**
 * Floating contact widget, bottom-right, public site only (like the chat bubble on shop sites).
 * No backend: "Send" opens the visitor's mail app with subject and body filled in.
 */
export function ContactDock() {
  const t = useT()
  const { open, setOpen } = useContact()
  const links = useWS((s) => s.links)
  const email = links.find((l) => l.kind === 'email')?.label ?? ''
  const phone = links.find((l) => l.kind === 'phone')?.label ?? ''
  const github = links.find((l) => l.kind === 'github')?.url ?? ''
  const [copied, setCopied] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const [hint, setHint] = useState(false)

  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const c = (e: MouseEvent) => { if (panel.current && !panel.current.contains(e.target as Node) && !(e.target as HTMLElement).closest('[data-contact-trigger]')) setOpen(false) }
    window.addEventListener('keydown', k); window.addEventListener('mousedown', c)
    setTimeout(() => panel.current?.querySelector<HTMLElement>('textarea, input')?.focus({ preventScroll: true }), 250)
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('mousedown', c) }
  }, [open, setOpen])
  // A short greeting bubble once per visit, after the visitor has had time to look around.
  useEffect(() => { const a = setTimeout(() => setHint(true), 6000); const b = setTimeout(() => setHint(false), 13000); return () => { clearTimeout(a); clearTimeout(b) } }, [])

  const copy = async (v: string) => { try { await navigator.clipboard.writeText(v); setCopied(v); setTimeout(() => setCopied(null), 1400) } catch { /* blocked */ } }
  const send = (e: React.FormEvent) => {
    e.preventDefault()
    const subject = t('Liên hệ từ hồ sơ', 'Contact from profile') + (name ? ` · ${name}` : '')
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`
  }

  const rows = [
    email && { icon: Mail, label: 'Email', value: email, href: `mailto:${email}` },
    phone && { icon: Phone, label: t('Điện thoại', 'Phone'), value: phone, href: `tel:${phone}` },
    github && { icon: ((p: { size?: number }) => <BrandIcon kind="github" size={p.size} />) as unknown as typeof Mail, label: 'GitHub', value: github.replace('https://', ''), href: github },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href: string }[]

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div ref={panel} role="dialog" aria-label={t('Liên hệ', 'Contact')}
            initial={{ opacity: 0, y: 16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            style={{ transformOrigin: 'bottom right', boxShadow: 'var(--shadow)' }}
            className="w-[min(360px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-line bg-elevated">
            <div className="relative bg-primary px-4 pt-4 pb-10 text-on-primary">
              <button onClick={() => setOpen(false)} aria-label={t('Đóng', 'Close')} className="absolute top-3 right-3 grid size-7 place-items-center rounded-full hover:bg-white/15"><X size={15} /></button>
              <p className="text-sm font-semibold">{t('Trao đổi với', 'Talk to')} {profile.name}</p>
              <p className="mt-0.5 text-xs opacity-80">{t('Thực tập, dự án, hay chỉ một câu hỏi: cứ nhắn.', 'Internships, projects or just a question: drop a line.')}</p>
            </div>
            <div className="relative -mt-7 px-3">
              <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
                {rows.map((r, i) => (
                  <motion.li key={r.label} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 * i + 0.08 }} className="flex items-center gap-3 px-3 py-2.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary"><r.icon size={15} /></span>
                    <a href={r.href} target={r.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="min-w-0 flex-1">
                      <span className="block text-2xs text-fg-3">{r.label}</span>
                      <span className="block truncate font-mono text-xs text-fg hover:text-primary">{r.value}</span>
                    </a>
                    <button onClick={() => copy(r.value)} aria-label={t('Chép', 'Copy')} className="grid size-7 place-items-center rounded-md text-fg-3 hover:bg-surface-2 hover:text-fg">
                      {copied === r.value ? <Check size={14} className="text-ok" /> : <Copy size={13} />}
                    </button>
                  </motion.li>
                ))}
              </ul>
            </div>
            <form onSubmit={send} className="grid gap-2 p-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Tên của bạn / công ty', 'Your name / company')} className="h-9 rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-primary" />
              <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} required placeholder={t('Nội dung tin nhắn…', 'Your message…')} className="resize-none rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-primary" />
              <button type="submit" className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-on-primary hover:bg-primary-hover"><Send size={14} />{t('Gửi qua email', 'Send by email')}</button>
              <p className="text-center text-2xs text-fg-3">{t('Mở ứng dụng email của bạn với nội dung đã điền sẵn.', 'Opens your mail app with the message filled in.')}</p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative flex items-center gap-2">
        <AnimatePresence>
          {hint && !open && (
            <motion.button onClick={() => { setHint(false); setOpen(true) }} initial={{ opacity: 0, x: 12, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 8 }}
              className="hidden rounded-full border border-line bg-elevated px-3 py-1.5 text-xs text-fg shadow-sm sm:block">
              {t('Cần trao đổi? Nhắn mình ở đây', 'Want to talk? Message me here')}
            </motion.button>
          )}
        </AnimatePresence>
        <motion.button data-contact-trigger onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t('Liên hệ', 'Contact')}
          whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.94 }}
          initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.8 }}
          className={cn('relative grid size-14 place-items-center rounded-full border-2 border-surface bg-primary text-on-primary', open && 'bg-fg text-bg')}
          style={{ boxShadow: 'var(--shadow)' }}>
          <AnimatePresence mode="popLayout" initial={false}>
            {open
              ? <motion.span key="x" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }}><X size={22} /></motion.span>
              : <motion.span key="a" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="relative">
                  <img src={avatar} alt="" className="size-12 rounded-full object-cover" />
                  <span className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full border-2 border-surface bg-primary"><MessageCircle size={10} /></span>
                </motion.span>}
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  )
}
