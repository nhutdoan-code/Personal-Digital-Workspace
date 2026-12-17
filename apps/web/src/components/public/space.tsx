import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * v0.1.14 space kit: planets drawn in CSS and a tiny rAF hook.
 * Pure decoration: nothing here carries content.
 */

/** A lit sphere with a slowly turning surface band and an atmosphere glow. */
export function Planet({ color, size, ring, className, style, children, spin = 18 }: { color?: string; size: number | string; ring?: boolean; className?: string; style?: CSSProperties; children?: ReactNode; spin?: number }) {
  return (
    <span className={cn('planet', className)} style={{ ...(color ? { ['--acc' as string]: color } : {}), ['--spin' as string]: `${spin}s`, width: size, height: size, ...style }} aria-hidden>
      <span className="planet-surface" />
      {ring && <span className="planet-ring" />}
      {children}
    </span>
  )
}

/** Runs `fn(dt)` every animation frame while mounted (and the tab is visible). */
export function useFrame(fn: (dt: number, t: number) => void, active = true) {
  const f = useRef(fn)
  f.current = fn
  useEffect(() => {
    if (!active) return
    let raf = 0, last = performance.now()
    const loop = (t: number) => { const dt = Math.min(64, t - last); last = t; f.current(dt, t); raf = requestAnimationFrame(loop) }
    raf = requestAnimationFrame(loop)
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop) } }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis) }
  }, [active])
}
