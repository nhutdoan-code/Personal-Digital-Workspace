import { useEffect, useState } from 'react'
import { toggleThemeFrom } from '@/lib/themeReveal'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Bot, ChevronDown, Clock, Eye, FolderGit2, Home, LogOut, Menu as MenuIcon, Moon, NotebookPen, PanelLeftClose, PanelLeftOpen, PenTool, Pin, Search, Send, Settings, Sun, X } from 'lucide-react'
import { useUI } from '@/store/ui'
import { DEMO_AUTH, useAuth } from '@/lib/auth'
import { ChangePassword } from '@/components/ChangePassword'
import { useWS } from '@/store/ws'
import { wsNav, allNavItems, navLabel, navNote } from './nav'
import { Badge, Drawer, IconButton, Kbd, Menu, Modal } from '@/components/ui'
import { CommandPalette } from './CommandPalette'
import { fmtDateTime } from '@/lib/format'
import { cn } from '@/lib/cn'
import { profile } from '@/data/seed'
import { useT } from '@/i18n'
import { LangToggle } from '@/components/LangToggle'

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden className="shrink-0">
        <rect width="24" height="24" rx="6" fill="var(--primary)" />
        <path d="M7 6.5v11h10" stroke="var(--on-primary)" strokeWidth="2.2" fill="none" strokeLinecap="square" />
        <rect x="11" y="6.5" width="6" height="2.2" fill="var(--on-primary)" opacity=".55" />
      </svg>
      {!compact && <span className="text-sm font-semibold tracking-[-0.01em] whitespace-nowrap">{profile.handle}<span className="hidden font-normal text-fg-3 lg:inline"> / Workspace</span></span>}
    </span>
  )
}

function SaveStatus() {
  const last = useWS((s) => s.lastSaved)
  const remote = useWS((s) => s.remote)
  const syncError = useWS((s) => s.syncError)
  const t = useT()
  return (
    <span className="hidden items-center gap-1.5 text-2xs text-fg-3 xl:flex" title={remote
      ? t('Dự án lưu trên máy chủ. Garden, Nhật ký, Career… vẫn lưu trong trình duyệt này cho tới các bản v0.3.x sau.', 'Projects are stored on the server. Garden, Journal, Career… stay in this browser until later v0.3.x releases.')
      : t('Dữ liệu lưu trong trình duyệt này (localStorage). Chuyển Dự án lên máy chủ ở trang Dự án.', 'Data is stored in this browser (localStorage). Move Projects to the server from the Projects page.')}>
      <span className={cn('size-1.5 rounded-full', syncError ? 'bg-warn' : 'bg-ok')} /> {remote ? t('Dự án trên máy chủ', 'Projects on server') : t('Đã lưu cục bộ', 'Saved locally')} · <span className="font-mono">{fmtDateTime(last)}</span>
    </span>
  )
}

function Header() {
  const { theme, togglePanel, panel, setPalette, setMobileNav } = useUI()
  const nav = useNavigate()
  const t = useT()
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-3">
      <IconButton label="Menu" className="md:hidden" onClick={() => setMobileNav(true)}><MenuIcon size={18} /></IconButton>
      <Link to="/w" className="flex items-center gap-2 rounded-md px-1 py-1" aria-label="Workspace home"><Logo /></Link>
      <Badge tone="primary" className="ml-1 hidden lg:inline-flex">Admin</Badge>
      <button onClick={() => setPalette(true)} className="mx-auto hidden h-8 w-full max-w-[440px] items-center gap-2 rounded-md border border-line bg-bg px-2.5 text-sm text-fg-3 transition-colors duration-150 hover:border-line-strong sm:flex">
        <Search size={14} /><span className="flex-1 text-left">{t('Tìm kiếm hoặc chạy lệnh', 'Search or run a command')}</span><Kbd>Ctrl K</Kbd>
      </button>
      <div className="ml-auto flex items-center gap-1 sm:ml-0">
        <SaveStatus />
        <IconButton label={t('Tìm kiếm', 'Search')} className="sm:hidden" onClick={() => setPalette(true)}><Search size={17} /></IconButton>
        <button onClick={() => togglePanel('ai')} data-tip="AI Assistant (Ctrl J)" className={cn('flex h-8 items-center gap-1.5 rounded-md px-2 text-sm transition-colors duration-150', panel === 'ai' ? 'bg-primary-soft text-primary' : 'text-fg-2 hover:bg-surface-2 hover:text-fg')}>
          <Bot size={16} /><span className="hidden lg:inline">AI</span>
        </button>
        <LangToggle />
        <IconButton label={theme === 'dark' ? t('Giao diện sáng', 'Light theme') : t('Giao diện tối', 'Dark theme')} onClick={(e) => toggleThemeFrom(e.currentTarget)}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</IconButton>
        <IconButton label={t('Xem trang công khai', 'View public site')} className="hidden sm:grid" onClick={() => nav('/')}><Eye size={16} /></IconButton>
        <Menu trigger={(toggle) => (
          <button onClick={toggle} aria-label={t('Tài khoản', 'Account')} className="ml-1 grid size-8 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-fg-2 hover:ring-2 hover:ring-line">{profile.name[0]}</button>
        )} items={[
          { label: t('Hồ sơ', 'Profile'), onSelect: () => nav('/w/profile') },
          { label: t('Cài đặt', 'Settings'), icon: <Settings size={14} />, onSelect: () => nav('/w/settings') },
          'sep',
          { label: t('Khóa workspace', 'Lock workspace'), icon: <LogOut size={14} />, onSelect: async () => { await useAuth.getState().lock(); nav('/') } },
        ]} />
      </div>
    </header>
  )
}

function SidebarBody({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const { closedGroups, toggleGroup, pinned, recent } = useUI()
  const loc = useLocation()
  const t = useT()
  const isActive = (to: string) => (to === '/w' ? loc.pathname === '/w' : to === '/w/garden' ? loc.pathname.startsWith('/w/garden') && !loc.pathname.startsWith('/w/garden/graph') : loc.pathname.startsWith(to))
  const linkCls = (active: boolean) => cn('relative flex h-8 items-center gap-2.5 rounded-md text-sm transition-colors duration-150', collapsed ? 'justify-center' : 'px-2', active ? 'bg-primary-soft font-medium text-primary' : 'text-fg-2 hover:bg-surface-2 hover:text-fg')

  return (
    <div className="flex flex-col gap-0.5 p-2">
      {wsNav.map((g, gi) => {
        const closed = !collapsed && closedGroups.includes(g.key)
        return (
          <div key={g.key} className={cn(gi > 0 && 'mt-2 border-t border-line pt-2')}>
            {!collapsed && (
              <button onClick={() => toggleGroup(g.key)} aria-expanded={!closed} className="flex h-6 w-full items-center gap-1 px-2 text-2xs font-medium text-fg-3 hover:text-fg-2">
                {navLabel(g)}<ChevronDown size={12} className={cn('ml-auto transition-transform duration-150', closed && '-rotate-90')} />
              </button>
            )}
            {!closed && g.items.map((it) => (
              <NavLink key={it.key} to={it.to} end={it.to === '/w'} onClick={onNavigate} className={() => linkCls(isActive(it.to))} data-tip={collapsed ? navLabel(it) : undefined} data-tip-side="right" aria-label={navLabel(it)}>
                <it.icon size={16} className="shrink-0" />
                {!collapsed && <span className="flex-1 truncate">{navLabel(it)}</span>}
                {!collapsed && it.impl !== 'done' && <span className={cn('size-1.5 rounded-full', it.impl === 'planned' ? 'bg-fg-3' : it.impl === 'prototype' ? 'bg-warn' : 'bg-info')} title={navNote(it)} />}
              </NavLink>
            ))}
          </div>
        )
      })}
      {!collapsed && pinned.length > 0 && (
        <div className="mt-2 border-t border-line pt-2">
          <p className="flex h-6 items-center gap-1.5 px-2 text-2xs font-medium text-fg-3"><Pin size={11} />{t('Đã ghim', 'Pinned')}</p>
          {pinned.map((p) => <NavLink key={p.path} to={p.path} onClick={onNavigate} className={({ isActive }) => cn(linkCls(isActive), 'h-7 text-xs')}><span className="truncate pl-1">{p.label}</span></NavLink>)}
        </div>
      )}
      {!collapsed && recent.length > 0 && (
        <div className="mt-2 border-t border-line pt-2">
          <p className="flex h-6 items-center gap-1.5 px-2 text-2xs font-medium text-fg-3"><Clock size={11} />{t('Gần đây', 'Recent')}</p>
          {recent.slice(0, 4).map((p) => <NavLink key={p.path} to={p.path} onClick={onNavigate} className={({ isActive }) => cn(linkCls(isActive), 'h-7 text-xs')}><span className="truncate pl-1">{p.label}</span></NavLink>)}
        </div>
      )}
    </div>
  )
}

function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUI()
  const t = useT()
  return (
    <>
      {/* Tablet: always compact. Desktop: user preference. */}
      <nav aria-label="Workspace" className={cn('scroll-y hidden shrink-0 flex-col border-r border-line bg-surface md:flex lg:hidden w-[64px]')}>
        <SidebarBody collapsed />
      </nav>
      <nav aria-label="Workspace" className={cn('hidden shrink-0 flex-col border-r border-line bg-surface lg:flex', sidebarCollapsed ? 'w-[64px]' : 'w-[240px]')}>
        <div className="scroll-y min-h-0 flex-1"><SidebarBody collapsed={sidebarCollapsed} /></div>
        <div className={cn('flex border-t border-line p-2', sidebarCollapsed && 'justify-center')}>
          <IconButton label={sidebarCollapsed ? t('Mở rộng thanh bên', 'Expand sidebar') : t('Thu gọn thanh bên', 'Collapse sidebar')} side="right" onClick={toggleSidebar}>
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </IconButton>
        </div>
      </nav>
    </>
  )
}

function MobileBottomNav() {
  const setMobileNav = useUI((s) => s.setMobileNav)
  const t = useT()
  const items = [{ to: '/w', label: 'Home', en: 'Home', icon: Home }, { to: '/w/projects', label: 'Dự án', en: 'Projects', icon: FolderGit2 }, { to: '/w/garden', label: 'Garden', en: 'Garden', icon: NotebookPen }, { to: '/w/studio', label: 'Studio', en: 'Studio', icon: PenTool }]
  return (
    <nav aria-label={t('Điều hướng nhanh', 'Quick navigation')} className="grid h-14 shrink-0 grid-cols-5 border-t border-line bg-surface md:hidden">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} end={i.to === '/w'} className={({ isActive }) => cn('flex flex-col items-center justify-center gap-0.5 text-2xs', isActive ? 'text-primary' : 'text-fg-2')}>
          <i.icon size={18} />{navLabel(i)}
        </NavLink>
      ))}
      <button onClick={() => setMobileNav(true)} className="flex flex-col items-center justify-center gap-0.5 text-2xs text-fg-2"><MenuIcon size={18} />{t('Thêm', 'More')}</button>
    </nav>
  )
}

/* ---------------- AI panel (UI prototype — no model connected) ---------------- */
type Msg = { role: 'user' | 'system'; text: string }
const CTX_OPTIONS = [
  { key: 'page', vi: 'Trang hiện tại', en: 'Current page' },
  { key: 'project', vi: 'Dự án đang mở', en: 'Open project' },
  { key: 'garden', vi: 'Garden', en: 'Garden' },
  { key: 'cv', vi: 'CV', en: 'CV' },
  { key: 'news', vi: 'Tin đã lưu', en: 'Saved news' },
]
export function AiPanel({ asPage = false }: { asPage?: boolean }) {
  const setPanel = useUI((s) => s.setPanel)
  const loc = useLocation()
  const t = useT()
  const found = allNavItems.find((n) => (n.to === '/w' ? loc.pathname === '/w' : loc.pathname.startsWith(n.to)))
  const label = found ? navLabel(found) : 'Workspace'
  const [ctx, setCtx] = useState<string[]>(['page'])
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [q, setQ] = useState('')
  const send = () => {
    if (!q.trim()) return
    setMsgs((m) => [...m, { role: 'user', text: q }, { role: 'system', text: t('Chưa kết nối model AI nên không có câu trả lời. Khi kết nối (Cài đặt → AI), yêu cầu này sẽ chạy với ngữ cảnh đã chọn và mọi thay đổi sẽ hiện dưới dạng diff để bạn duyệt.', 'No AI model is connected, so there is no answer. Once connected (Settings → AI), this request will run with the selected context and every change will be shown as a diff for you to review.') }])
    setQ('')
  }
  return (
    <div className="flex h-full flex-col bg-surface">
      {!asPage && (
        <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3">
          <Bot size={16} className="text-primary" /><h2 className="flex-1 text-sm font-semibold">AI Assistant</h2>
          <Badge tone="warn">{t('Chưa kết nối', 'Not connected')}</Badge>
          <IconButton label={t('Đóng', 'Close')} onClick={() => setPanel(null)}><X size={15} /></IconButton>
        </header>
      )}
      <div className="border-b border-line p-3">
        <p className="mb-2 text-2xs font-medium text-fg-3">{t('Ngữ cảnh được phép đọc', 'Context the assistant may read')}</p>
        <div className="flex flex-wrap gap-1.5">
          {CTX_OPTIONS.map((o) => (
            <button key={o.key} onClick={() => setCtx((c) => (c.includes(o.key) ? c.filter((x) => x !== o.key) : [...c, o.key]))} aria-pressed={ctx.includes(o.key)}
              className={cn('h-6 rounded border px-2 text-2xs transition-colors duration-150', ctx.includes(o.key) ? 'border-primary/40 bg-primary-soft text-primary' : 'border-line text-fg-2 hover:border-line-strong')}>
              {o.key === 'page' ? `${t(o.vi, o.en)}: ${label}` : t(o.vi, o.en)}
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-2xs">
          <span className="text-fg-3">Model<br /><span className="font-mono text-fg-2">{t('chưa cấu hình', 'not configured')}</span></span>
          <span className="text-fg-3">{t('Quyền', 'Permissions')}<br /><span className="font-mono text-fg-2">read · suggest</span></span>
        </div>
      </div>
      <div className="scroll-y min-h-0 flex-1 space-y-3 p-3">
        {msgs.length === 0 && (
          <div className="text-sm text-fg-2">
            <p>{t('Trợ lý sẽ làm việc trên ngữ cảnh bạn cấp phép: giải thích, tóm tắt, viết tiếp tài liệu, review code, tạo task.', 'The assistant works only on the context you allow: explain, summarise, continue a document, review code, create tasks.')}</p>
            <p className="mt-2 text-xs text-fg-3">{t('Hiện chưa có model nào được kết nối, nên panel này chỉ là giao diện. Thay đổi do AI đề xuất sẽ luôn hiện ở dạng diff/preview trước khi áp dụng.', 'No model is connected yet, so this panel is interface only. Changes proposed by AI will always be shown as a diff/preview before they are applied.')}</p>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={cn('rounded-md px-3 py-2 text-sm', m.role === 'user' ? 'ml-8 bg-surface-2' : 'border border-warn/30 bg-warn-soft text-fg')}>
            {m.role === 'system' && <p className="mb-0.5 text-2xs font-medium text-warn">{t('Hệ thống', 'System')}</p>}{m.text}
          </div>
        ))}
      </div>
      <form className="flex gap-2 border-t border-line p-2.5" onSubmit={(e) => { e.preventDefault(); send() }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Hỏi hoặc giao việc…', 'Ask or assign a task…')} aria-label={t('Tin nhắn cho AI', 'Message to AI')} className="h-9 flex-1 rounded-md border border-line bg-bg px-3 text-[16px] outline-none focus:border-primary sm:text-sm" />
        <button className="grid size-9 place-items-center rounded-md bg-primary text-on-primary" aria-label={t('Gửi', 'Send')}><Send size={15} /></button>
      </form>
    </div>
  )
}

export function WorkspaceShell() {
  const { panel, togglePanel, mobileNav, setMobileNav, visit } = useUI()
  const loc = useLocation()
  const t = useT()

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') { e.preventDefault(); togglePanel('ai') }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [togglePanel])

  useEffect(() => {
    setMobileNav(false)
    const t = setTimeout(() => { const title = document.title.split(' · ')[0]; if (title) visit(loc.pathname, title) }, 50)
    return () => clearTimeout(t)
  }, [loc.pathname, setMobileNav, visit])

  const status = useAuth((s) => s.status)
  const mustChange = useAuth((s) => s.mustChangePassword)
  const [arrived, setArrived] = useState(() => {
    const v = sessionStorage.getItem('pdw-just-unlocked')
    sessionStorage.removeItem('pdw-just-unlocked')
    return !!v && !matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  useEffect(() => { if (!arrived) return; const id = setTimeout(() => setArrived(false), 1100); return () => clearTimeout(id) }, [arrived])

  // Real gate (v0.1.5): ask the API on entry and every minute (a passive check), and send an activity
  // ping at most every 4 minutes while the owner is using the page (keeps the 30-minute idle window open).
  useEffect(() => {
    const auth = useAuth.getState()
    // v0.3.0: projects come from the server once unlocked (or stay in the browser until moved)
    auth.check().then((s) => { if (s === 'unlocked' && !DEMO_AUTH) void useWS.getState().syncProjects() })
    let last = Date.now()
    const id = setInterval(() => auth.check(), 60_000)
    const active = () => { if (Date.now() - last > 240_000) { last = Date.now(); auth.ping() } }
    window.addEventListener('pointerdown', active)
    window.addEventListener('keydown', active)
    return () => { clearInterval(id); window.removeEventListener('pointerdown', active); window.removeEventListener('keydown', active) }
  }, [])

  if (status === 'unknown') return <div className="h-dvh bg-bg" />
  if (status === 'collab') return <Navigate to="/c" replace />
  if (status !== 'unlocked') return <Navigate to="/unlock" replace />

  return (
    <div className="flex h-dvh flex-col bg-bg">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="scroll-y relative min-w-0 flex-1" id="main">
          <Outlet />
        </main>
        {panel === 'ai' && (
          <>
            <aside className="hidden w-[360px] shrink-0 border-l border-line xl:block" aria-label="AI Assistant"><AiPanel /></aside>
            <div className="xl:hidden"><Drawer open onClose={() => togglePanel('ai')} title="AI Assistant"><div className="h-[calc(100dvh-48px)]"><AiPanel asPage /></div></Drawer></div>
          </>
        )}
      </div>
      <MobileBottomNav />
      <Drawer open={mobileNav} onClose={() => setMobileNav(false)} title="Workspace" side="left" width={300}>
        <SidebarBody collapsed={false} onNavigate={() => setMobileNav(false)} />
      </Drawer>
      <CommandPalette mode="ws" />
      <Modal open={mustChange} onClose={() => {}} title={t('Đặt mật khẩu mới', 'Set a new password')} width={480}>
        <ChangePassword forced onFinished={() => useAuth.getState().check()} />
      </Modal>
      {arrived && <div aria-hidden className="ws-arrive pointer-events-none fixed inset-0 z-[60]" style={{ background: 'radial-gradient(circle at 50% 50%, #e9fff1 0%, #9fe7bd 22%, #151917 70%)' }} />}
    </div>
  )
}

/** Sets the document title and records the page in "Recent". */
export function usePageTitle(title: string) {
  useEffect(() => { document.title = `${title} · NHUTDOAN Workspace` }, [title])
}
