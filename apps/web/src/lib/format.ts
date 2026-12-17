import { getLang, locale } from '@/i18n'

const d = (s: string) => new Date(s.length === 7 ? s + '-01T00:00:00' : s.length <= 10 ? s + 'T00:00:00' : s)
const en = () => getLang() === 'en'

/** Dates may be month-precision (`YYYY-MM`) when only the month is known; those render without a day. */
export const fmtDate = (s?: string) => (!s ? '—' : s.length === 7 ? `${s.slice(5)}/${s.slice(0, 4)}` : d(s).toLocaleDateString(locale(), { day: '2-digit', month: '2-digit', year: 'numeric' }))
export const fmtLong = (s: string) => d(s).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
export const fmtDateTime = (s: string) => d(s).toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function fmtRelative(s: string) {
  const diff = (Date.now() - d(s).getTime()) / 1000
  if (diff < 60) return en() ? 'just now' : 'vừa xong'
  if (diff < 3600) { const m = Math.floor(diff / 60); return en() ? `${m} min ago` : `${m} phút trước` }
  if (diff < 86400) { const h = Math.floor(diff / 3600); return en() ? `${h} h ago` : `${h} giờ trước` }
  const days = Math.floor(diff / 86400)
  if (days < 7) return en() ? `${days} day${days > 1 ? 's' : ''} ago` : `${days} ngày trước`
  return fmtDate(s)
}

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0)
