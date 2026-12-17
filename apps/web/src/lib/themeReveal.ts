import { flushSync } from 'react-dom'
import { useUI } from '@/store/ui'

/**
 * v0.1.13: switching light/dark spreads the new theme out of the button that was pressed, as a circle
 * that grows until it covers the screen. Uses the View Transitions API (the browser snapshots the old
 * page, we clip the new one to a growing circle). Browsers without it, or with reduced motion, switch at once.
 */
export function toggleThemeFrom(el?: Element | null) {
  const ui = useUI.getState()
  const next = ui.theme === 'dark' ? 'light' : 'dark'
  const apply = () => {
    document.documentElement.dataset.theme = next
    flushSync(() => ui.setTheme(next))
  }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduce) { apply(); return }

  const r = el?.getBoundingClientRect()
  const x = r ? r.left + r.width / 2 : window.innerWidth - 40
  const y = r ? r.top + r.height / 2 : 32
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  document.documentElement.classList.add('theme-reveal')
  const vt = doc.startViewTransition(apply)
  vt.ready.then(() => {
    const a = document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 950, easing: 'cubic-bezier(.65,0,.25,1)', pseudoElement: '::view-transition-new(root)' },
    )
    a.finished.finally(() => document.documentElement.classList.remove('theme-reveal'))
  }).catch(() => document.documentElement.classList.remove('theme-reveal'))
}
