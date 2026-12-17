import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Eye } from 'lucide-react'
import { useT } from '@/i18n'

/**
 * v0.1.13 footer counter. Each browser tab session gets a random id (sessionStorage, nothing personal).
 * The first call of a session adds one to the total; a heartbeat every 15 s keeps the session counted as
 * "viewing now"; closing the tab says goodbye with sendBeacon. Hidden when the API is not reachable.
 */
type Stats = { total: number; online: number }

function sid() {
  let v = sessionStorage.getItem('pdw-sid')
  if (!v) { v = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/[^a-zA-Z0-9-]/g, ''); sessionStorage.setItem('pdw-sid', v) }
  return v
}

async function beat(): Promise<Stats> {
  const first = sessionStorage.getItem('pdw-sid-counted') !== '1'
  const r = await fetch('/api/public/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sid: sid(), first }) })
  if (!r.ok) throw new Error(String(r.status))
  const j = (await r.json()) as Stats
  sessionStorage.setItem('pdw-sid-counted', '1')
  return j
}

export function VisitStats() {
  const t = useT()
  const [s, setS] = useState<Stats | null>(null)
  useEffect(() => {
    let alive = true
    let timer = 0
    const tick = () => { if (document.hidden) return; beat().then((v) => alive && setS(v)).catch(() => alive && setS(null)) }
    tick()
    timer = window.setInterval(tick, 15000)
    const vis = () => { if (!document.hidden) tick() }
    const bye = () => navigator.sendBeacon?.('/api/public/leave', new Blob([JSON.stringify({ sid: sid() })], { type: 'application/json' }))
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('pagehide', bye)
    return () => { alive = false; clearInterval(timer); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', bye) }
  }, [])
  if (!s) return null
  const fmt = (n: number) => n.toLocaleString('vi-VN')
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="inline-flex items-center gap-1.5" title={t('Tổng số phiên truy cập từ trước tới nay', 'All-time visit sessions')}>
        <Eye size={13} />{t('Lượt truy cập', 'Visits')}
        <AnimatePresence mode="popLayout" initial={false}><motion.b key={s.total} className="font-mono font-semibold text-fg-2" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }}>{fmt(s.total)}</motion.b></AnimatePresence>
      </span>
      <span className="inline-flex items-center gap-1.5" title={t('Số phiên đang mở trang, cập nhật mỗi 15 giây', 'Sessions on the site now, updated every 15 seconds')}>
        <span className="dot-live size-1.5 rounded-full bg-ok" />{t('Đang xem', 'Viewing now')}
        <AnimatePresence mode="popLayout" initial={false}><motion.b key={s.online} className="font-mono font-semibold text-ok" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }}>{fmt(s.online)}</motion.b></AnimatePresence>
      </span>
    </span>
  )
}
