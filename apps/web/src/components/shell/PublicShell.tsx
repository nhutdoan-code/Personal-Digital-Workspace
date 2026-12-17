import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useOutlet } from 'react-router'
import { AnimatePresence, MotionConfig, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { LayoutDashboard, Lock, Search } from 'lucide-react'
import { useUI } from '@/store/ui'
import { usePubServer } from '@/store/ws'
import { publicNav, navLabel } from './nav'
import { CommandPalette } from './CommandPalette'
import { IconButton, Kbd } from '@/components/ui'
import { profile } from '@/data/seed'
import { cn } from '@/lib/cn'
import { useT } from '@/i18n'
import { LangToggle } from '@/components/LangToggle'
import { ContactDock } from '@/components/public/ContactDock'
import { Cosmos } from '@/components/public/stage'
import { VisitStats } from '@/components/public/VisitStats'
import avatar from '@/assets/avatar.webp'
import { jumpTo, useSmoothWheel } from '@/lib/smoothScroll'
import 'lenis/dist/lenis.css'

/** Tabs with a sliding active pill. `id` keeps desktop and mobile indicators separate. */
function Tabs({ id, className }: { id: string; className?: string }) {
  const loc = useLocation()
  const t = useT()
  const isActive = (to: string) => (to === '/' ? loc.pathname === '/' : loc.pathname.startsWith(to))
  return (
    <nav aria-label={t('Hồ sơ', 'Profile')} className={cn('flex items-center gap-0.5', className)}>
      {publicNav.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.to === '/'} className={cn('relative shrink-0 rounded-full px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors duration-150', isActive(n.to) ? 'font-medium text-fg' : 'text-fg-2 hover:text-fg')}>
          {isActive(n.to) && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-full border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/.06)]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <span className="relative">{navLabel(n)}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export function PublicShell() {
  const { setPalette, isAdmin } = useUI()
  const loc = useLocation()
  const outlet = useOutlet()
  const t = useT()
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 8))
  // v0.1.12: arriving from a wrong-password exit on /unlock, open the page out of a point of light.
  const [eject, setEject] = useState(() => sessionStorage.getItem('pdw-eject-reveal') === '1')
  useEffect(() => {
    if (!eject) return
    sessionStorage.removeItem('pdw-eject-reveal')
    const id = setTimeout(() => setEject(false), 1250)
    return () => clearTimeout(id)
  }, [eject])
  useSmoothWheel()
  // v0.3.0: public projects come from the server once the owner has moved them there
  useEffect(() => usePubServer.getState().load(), [])
  // publish the header height (one row on desktop, two on phones) for pinned stages below it
  const head = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = head.current
    if (!el) return
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--hdr', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => { jumpTo(0) }, [loc.pathname])

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh overflow-x-clip bg-bg">
        {eject && <div aria-hidden className="eject-reveal"><span className="hole" /><span className="dot" /></div>}
        <header ref={head} className={cn('sticky top-0 z-30 transition-[background,border-color] duration-200', scrolled ? 'border-b border-line bg-bg/85 backdrop-blur-md' : 'border-b border-transparent bg-bg')}>
          <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-3 px-4 sm:px-6">
            <Link to="/" className="group flex shrink-0 items-center gap-2.5">
              <img src={avatar} alt="" className="size-8 rounded-full object-cover ring-1 ring-line transition-transform group-hover:scale-105" />
              <span className="leading-tight"><span className="block text-sm font-semibold">{profile.name}</span><span className="hidden text-2xs text-fg-3 sm:block">{t('Hồ sơ lập trình viên', 'Developer profile')}</span></span>
            </Link>
            <Tabs id="desk" className="mx-auto hidden rounded-full bg-surface-2/70 p-1 lg:flex" />
            <div className="ml-auto flex items-center gap-1 lg:ml-0">
              <button onClick={() => setPalette(true)} className="hidden h-8 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm text-fg-3 hover:border-line-strong 2xl:flex"><Search size={14} /><span>{t('Tìm', 'Search')}</span><Kbd>Ctrl K</Kbd></button>
              <IconButton label={t('Tìm (Ctrl K)', 'Search (Ctrl K)')} className="2xl:hidden" onClick={() => setPalette(true)}><Search size={17} /></IconButton>
              <LangToggle />
              <Link to={isAdmin ? '/w' : '/unlock'} className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-xs font-medium text-fg-2 hover:border-line-strong hover:text-fg">
                {isAdmin ? <LayoutDashboard size={14} /> : <Lock size={13} />}<span className="hidden sm:inline">{isAdmin ? 'Workspace' : t('Đăng nhập', 'Sign in')}</span>
              </Link>
            </div>
          </div>
          {/* Tablet / mobile: scrollable tab row */}
          <div className="scroll-x mx-auto max-w-[1280px] px-3 pb-2 [scrollbar-width:none] [mask-image:linear-gradient(90deg,#000_88%,transparent)] lg:hidden"><Tabs id="mob" /></div>
        </header>

        <Cosmos />
        <main className="pub-main mx-auto max-w-[1280px] px-4 pt-4 pb-28 sm:px-6 sm:pt-6">
          <AnimatePresence mode="wait">
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="pub-main border-t border-line bg-bg/70 backdrop-blur">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-5 gap-y-2 px-4 py-6 pr-24 text-xs text-fg-3 sm:px-6 sm:pr-28">
            <span>© 2026 {profile.name}</span>
            <Link to="/projects/personal-workspace" className="hover:text-fg">{t('Cách website này được xây', 'How this site is built')}</Link>
            <VisitStats />
            <span className="ml-auto font-mono">v{__APP_VERSION__}</span>
          </div>
        </footer>
        <ContactDock />
        <CommandPalette mode="public" />
      </div>
    </MotionConfig>
  )
}
