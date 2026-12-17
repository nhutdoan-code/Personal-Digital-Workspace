import { useEffect } from 'react'
import type Lenis from 'lenis'

/**
 * v0.1.19: inertial wheel scrolling on desktop. A mouse wheel moves the page in ~100 px notches;
 * the scroll-driven 3D stories then advance in jerks and stop between notches. Lenis turns each notch
 * into one continuous glide, so the scenes play like a film. Touch, trackpads that already glide,
 * reduced motion and nested scroll areas (menus, palettes, chat) keep native scrolling.
 */
let lenis: Lenis | null = null

export function useSmoothWheel() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!window.matchMedia('(pointer: fine)').matches) return
    let alive = true
    import('lenis').then(({ default: L }) => {
      if (!alive) return
      lenis = new L({ autoRaf: true, lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, syncTouch: false, allowNestedScroll: true, anchors: true })
    })
    return () => { alive = false; lenis?.destroy(); lenis = null }
  }, [])
}

/** Jump straight to a position (route changes) without fighting a glide in progress. */
export function jumpTo(top: number) {
  if (lenis) lenis.scrollTo(top, { immediate: true, force: true })
  else window.scrollTo({ top })
}
