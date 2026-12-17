import { useEffect, useRef, type ReactNode, type CSSProperties } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from 'motion/react'
import { cn } from '@/lib/cn'

/**
 * v0.1.13 building blocks for the public "stage": a living star field behind every page, pointer
 * parallax for 3D scenes, and a floating wrapper. Everything respects reduced motion.
 */

/** Star field / constellation drawn on a canvas behind the page. Dots drift, lines join close dots, the field leans away from the pointer. */
export function Cosmos() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    let w = 0, h = 0, raf = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const pts: { x: number; y: number; z: number; vx: number; vy: number }[] = []
    let mx = 0, my = 0, tx = 0, ty = 0
    const resize = () => {
      w = cv.clientWidth; h = cv.clientHeight
      cv.width = w * dpr; cv.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round(Math.min(80, (w * h) / 22000))
      pts.length = 0
      for (let i = 0; i < n; i++) pts.push({ x: Math.random() * w, y: Math.random() * h, z: 0.25 + Math.random() * 0.75, vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12 })
    }
    const onMove = (e: PointerEvent) => { tx = (e.clientX / window.innerWidth - 0.5); ty = (e.clientY / window.innerHeight - 0.5) }
    const draw = () => {
      const dark = document.documentElement.dataset.theme === 'dark'
      const ink = dark ? '200, 230, 215' : '30, 60, 48'
      mx += (tx - mx) * 0.04; my += (ty - my) * 0.04
      ctx.clearRect(0, 0, w, h)
      const P = pts.map((p) => {
        if (!reduce) { p.x += p.vx; p.y += p.vy; if (p.x < -20) p.x = w + 20; if (p.x > w + 20) p.x = -20; if (p.y < -20) p.y = h + 20; if (p.y > h + 20) p.y = -20 }
        return { x: p.x - mx * 40 * p.z, y: p.y - my * 40 * p.z, z: p.z }
      })
      for (let i = 0; i < P.length; i++) {
        for (let j = i + 1; j < P.length; j++) {
          const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d = dx * dx + dy * dy
          if (d < 120 * 120) {
            ctx.strokeStyle = `rgba(${ink}, ${(1 - Math.sqrt(d) / 120) * (dark ? 0.06 : 0.05) * Math.min(P[i].z, P[j].z)})`
            ctx.lineWidth = 0.6
            ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke()
          }
        }
      }
      for (const p of P) {
        ctx.fillStyle = `rgba(${ink}, ${(dark ? 0.38 : 0.26) * p.z})`
        ctx.beginPath(); ctx.arc(p.x, p.y, 0.6 + p.z * 1.3, 0, Math.PI * 2); ctx.fill()
      }
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    resize(); draw()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove)
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !reduce) raf = requestAnimationFrame(draw) }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', vis) }
  }, [reduce])
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 size-full" />
}

/** Pointer position over an element as springy motion values in [-0.5, 0.5]. */
export function usePointer(stiffness = 90, damping = 18) {
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const sx = useSpring(px, { stiffness, damping })
  const sy = useSpring(py, { stiffness, damping })
  const bind = {
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); px.set((e.clientX - r.left) / r.width - 0.5); py.set((e.clientY - r.top) / r.height - 0.5) },
    onPointerLeave: () => { px.set(0); py.set(0) },
  }
  return { x: sx, y: sy, bind }
}

/** Rotation in degrees from a pointer value. */
export const useTiltDeg = (v: MotionValue<number>, deg: number) => useTransform(v, [-0.5, 0.5], [-deg, deg])

/** Bobs its child up and down; each instance has its own rhythm. */
export function Floaty({ children, className, amp = 10, dur = 6, delay = 0, style }: { children: ReactNode; className?: string; amp?: number; dur?: number; delay?: number; style?: CSSProperties }) {
  return (
    <div className={cn('floaty', className)} style={{ ['--amp' as string]: `${amp}px`, ['--dur' as string]: `${dur}s`, animationDelay: `${-delay}s`, ...style }}>
      {children}
    </div>
  )
}

/** Big outlined index number used behind slides and sections. */
export function Ghost({ children, className }: { children: ReactNode; className?: string }) {
  return <span aria-hidden className={cn('ghost-num pointer-events-none select-none', className)}>{children}</span>
}

/** Thin animated beam (gradient line) for diagrams. */
export function Beam({ className, vertical, color = 'var(--primary)', dur = 2.4, delay = 0 }: { className?: string; vertical?: boolean; color?: string; dur?: number; delay?: number }) {
  return (
    <span aria-hidden className={cn('beam relative block overflow-hidden', vertical ? 'w-px' : 'h-px', className)} style={{ background: `color-mix(in srgb, ${color} 25%, transparent)` }}>
      <motion.span className={cn('absolute', vertical ? 'inset-x-0 h-1/3' : 'inset-y-0 w-1/3')}
        style={{ background: vertical ? `linear-gradient(to bottom, transparent, ${color}, transparent)` : `linear-gradient(to right, transparent, ${color}, transparent)` }}
        initial={vertical ? { y: '-100%' } : { x: '-100%' }} animate={vertical ? { y: '300%' } : { x: '300%' }}
        transition={{ duration: dur, delay, repeat: Infinity, ease: 'easeInOut' }} />
    </span>
  )
}
