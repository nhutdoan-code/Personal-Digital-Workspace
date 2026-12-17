import { Link, useNavigate } from 'react-router'
import { ArrowRight, BookMarked, Bot, Box, Briefcase, CalendarClock, FilePlus2, FileStack, FolderGit2, FolderPlus, NotebookPen, PenTool, SquareCode } from 'lucide-react'
import { useWS } from '@/store/ws'
import { useUI } from '@/store/ui'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, Kbd, Meta, Panel, Progress, ProjectStatusBadge, Tag } from '@/components/ui'
import { fmtDate, fmtRelative } from '@/lib/format'
import { plainExcerpt } from '@/lib/md'
import { profile } from '@/data/seed'
import type { Activity } from '@/data/types'
import { locale, pick, useT } from '@/i18n'

const greeting = (t: (vi: string, en: string) => string) => { const h = new Date().getHours(); return h < 11 ? t('Chào buổi sáng', 'Good morning') : h < 18 ? t('Chào buổi chiều', 'Good afternoon') : t('Chào buổi tối', 'Good evening') }
const kindIcon: Record<Activity['kind'], typeof NotebookPen> = { project: FolderGit2, note: NotebookPen, journal: BookMarked, career: Briefcase, studio: PenTool, news: FileStack, system: Box }
const kindLabel: Record<Activity['kind'], { vi: string; en: string }> = { project: { vi: 'Xây', en: 'Build' }, note: { vi: 'Học', en: 'Learn' }, journal: { vi: 'Viết', en: 'Write' }, career: { vi: 'Career', en: 'Career' }, studio: { vi: 'Studio', en: 'Studio' }, news: { vi: 'Đọc', en: 'Read' }, system: { vi: 'Hệ thống', en: 'System' } }

export default function WsHome() {
  usePageTitle('Home')
  const { projects, notes, entries, activity, jobs, createNote, createEntry, createFile } = useWS()
  const togglePanel = useUI((s) => s.togglePanel)
  const nav = useNavigate()
  const t = useT()

  const active = projects.filter((p) => p.status === 'active').sort((a, b) => b.updated.localeCompare(a.updated))
  const primary = active[0]
  const doneCount = primary ? primary.tasks.filter((t) => t.status === 'done').length : 0
  const next = primary?.tasks.find((t) => t.status === 'doing') ?? primary?.tasks.find((t) => t.status === 'todo')
  const recentNotes = [...notes].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 5)
  const recentWriting = [...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const upcoming = [
    ...jobs.filter((j) => j.interview).map((j) => ({ date: j.interview!, label: `${t('Phỏng vấn', 'Interview')} ${j.position} — ${j.company}`, to: '/w/career?tab=jobs', tone: 'warn' as const })),
    ...jobs.filter((j) => j.deadline).map((j) => ({ date: j.deadline!, label: `${t('Hạn nộp', 'Deadline')} ${j.position} — ${j.company}`, to: '/w/career?tab=jobs', tone: 'info' as const })),
  ].sort((a, b) => a.date.localeCompare(b.date))
  const openTasks = active.flatMap((p) => p.tasks.filter((t) => t.status !== 'done').map((t) => ({ ...t, project: p }))).slice(0, 5)

  const tools = [
    { label: t('Ghi chú mới', 'New note'), icon: NotebookPen, key: 'N', run: () => nav(`/w/garden/${createNote(t('Ghi chú mới', 'New note'), 'Uncategorized')}?edit=1`) },
    { label: t('Tài liệu mới', 'New document'), icon: FilePlus2, key: 'D', run: () => nav(`/w/studio?file=${createFile('tai-lieu-moi.md', 'markdown')}`) },
    { label: 'Code snippet', icon: SquareCode, key: 'S', run: () => nav(`/w/studio?file=${createFile('snippet.ts', 'code', 'typescript')}`) },
    { label: t('Nhật ký hôm nay', "Today's journal"), icon: BookMarked, key: 'J', run: () => nav(`/w/journal/${createEntry(`${t('Nhật ký', 'Journal')} ${new Date().toLocaleDateString(locale())}`, 'daily')}?edit=1`) },
    { label: t('Dự án mới', 'New project'), icon: FolderPlus, key: 'P', run: () => nav('/w/projects?new=1') },
    { label: 'File Lab', icon: FileStack, key: 'F', run: () => nav('/w/filelab') },
    { label: 'AI chat', icon: Bot, key: 'Ctrl J', run: () => togglePanel('ai') },
  ]

  // group activity by day for the learning timeline
  const byDay = activity.slice(0, 12).reduce<Record<string, Activity[]>>((acc, a) => { (acc[a.at.slice(0, 10)] ??= []).push(a); return acc }, {})

  return (
    <div className="mx-auto max-w-[1440px] p-4 sm:p-6">
      <section className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-fg-3 first-letter:uppercase">{new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <h1 className="mt-0.5 text-2xl leading-tight font-semibold tracking-[-0.015em]">{greeting(t)}, {profile.name}.</h1>
          {pick(profile.focus) && <p className="mt-1 text-sm text-fg-2">{pick(profile.focus)}</p>}
        </div>
        <Button variant="secondary" icon={<span className="font-mono text-2xs">⌘K</span>} onClick={() => useUI.getState().setPalette(true)}>{t('Tìm hoặc chạy lệnh', 'Search or run a command')}</Button>
      </section>

      <div className="grid grid-cols-12 items-start gap-4">
        <div className="col-span-12 grid content-start gap-4 lg:col-span-8">
        {/* Focus */}
        <section className="rounded-lg border border-line bg-surface">
          <header className="flex h-10 items-center justify-between border-b border-line px-4"><h2 className="text-sm font-semibold">Focus</h2>{primary && <Meta>{t('cập nhật', 'updated')} {fmtDate(primary.updated)}</Meta>}</header>
          {primary ? (
            <div className="grid gap-4 p-4 sm:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/w/projects/${primary.id}`} className="text-lg font-semibold hover:text-primary">{primary.name}</Link>
                  <ProjectStatusBadge s={primary.status} />
                </div>
                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div><dt className="text-2xs text-fg-3">{t('Mục tiêu hiện tại', 'Current objective')}</dt><dd>{primary.objective || '—'}</dd></div>
                  <div><dt className="text-2xs text-fg-3">{t('Việc tiếp theo', 'Next task')}</dt><dd>{next ? <>{next.title} {next.status === 'doing' && <Badge tone="warn">{t('đang làm', 'in progress')}</Badge>}</> : t('Không còn task mở', 'No open tasks')}</dd></div>
                </dl>
                {primary.tasks.length > 0 && <div className="mt-3 max-w-[360px]"><p className="mb-1 text-2xs text-fg-3">Tasks: {doneCount}/{primary.tasks.length} {t('hoàn thành', 'done')}</p><Progress value={Math.round((doneCount / primary.tasks.length) * 100)} /></div>}
              </div>
              <div className="flex items-start"><Button variant="primary" icon={<ArrowRight size={15} />} onClick={() => nav(`/w/projects/${primary.id}?tab=tasks`)}>{t('Tiếp tục', 'Continue')}</Button></div>
            </div>
          ) : <p className="p-4 text-sm text-fg-2">{t('Chưa có dự án đang làm.', 'No active projects.')}</p>}
        </section>

        {/* Active projects */}
        <Panel title={`${t('Dự án đang làm', 'Active projects')} · ${active.length}`} actions={<Link to="/w/projects" className="text-xs text-primary hover:underline">{t('Tất cả', 'All')}</Link>} bodyClass="">
          <ul className="divide-y divide-line">
            {active.map((p) => {
              const d = p.tasks.filter((t) => t.status === 'done').length
              return (
                <li key={p.id}>
                  <Link to={`/w/projects/${p.id}`} className="grid gap-2 px-4 py-3 hover:bg-surface-2 sm:grid-cols-[minmax(0,1fr)_200px_110px] sm:items-center">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{p.name}</p>
                      <p className="truncate text-xs text-fg-2">{p.summary}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">{p.stack.slice(0, 4).map((s) => <Tag key={s}>{s}</Tag>)}</div>
                    </div>
                    <div>{p.tasks.length ? <Progress value={Math.round((d / p.tasks.length) * 100)} label={`${d}/${p.tasks.length} tasks`} /> : <Meta>{t('chưa có task', 'no tasks yet')}</Meta>}</div>
                    <Meta>{fmtRelative(p.updated)}</Meta>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>

        </div>
        <div className="col-span-12 grid content-start gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
        {/* Quick tools */}
        <Panel title={t('Mở nhanh', 'Quick actions')} bodyClass="p-1.5">
          <ul>
            {tools.map((tl) => (
              <li key={tl.label}>
                <button onClick={tl.run} className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm text-fg hover:bg-surface-2">
                  <tl.icon size={15} className="text-fg-3" /><span className="flex-1 text-left">{tl.label}</span>{tl.key.length > 1 && <Kbd>{tl.key}</Kbd>}
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        {/* Coming next */}
        <Panel title={t('Sắp tới', 'Coming up')} bodyClass="p-0">
          <ul className="divide-y divide-line">
            {upcoming.length === 0 && openTasks.length === 0 && <li className="px-3 py-3 text-xs text-fg-3">{t('Chưa có lịch hay task mở.', 'No dates or open tasks.')}</li>}
            {upcoming.map((u) => (
              <li key={u.label}><Link to={u.to} className="flex items-start gap-2.5 px-3 py-2.5 text-sm hover:bg-surface-2"><CalendarClock size={15} className="mt-0.5 text-fg-3" /><span className="flex-1">{u.label}</span><Badge tone={u.tone}>{fmtDate(u.date)}</Badge></Link></li>
            ))}
            {openTasks.map((ot) => (
              <li key={ot.id}><Link to={`/w/projects/${ot.project.id}?tab=tasks`} className="flex items-start gap-2.5 px-3 py-2.5 text-sm hover:bg-surface-2"><span className="mt-1.5 size-2 shrink-0 rounded-full border border-fg-3" /><span className="flex-1">{ot.title}<span className="block text-2xs text-fg-3">{ot.project.name}</span></span></Link></li>
            ))}
          </ul>
        </Panel>

        </div>
        {/* Recent knowledge */}
        <Panel title={t('Kiến thức gần đây', 'Recent knowledge')} actions={<Link to="/w/garden" className="text-xs text-primary hover:underline">Garden</Link>} className="col-span-12 lg:col-span-6" bodyClass="">
          <ul className="divide-y divide-line">
            {recentNotes.length === 0 && <li className="px-4 py-3 text-xs text-fg-3">{t('Chưa có ghi chú.', 'No notes yet.')}</li>}
            {recentNotes.map((n) => (
              <li key={n.id}>
                <Link to={`/w/garden/${n.id}`} className="block px-4 py-2.5 hover:bg-surface-2">
                  <div className="flex items-center gap-2"><span className="flex-1 truncate text-sm font-medium">{n.title}</span><Meta>{fmtDate(n.updated)}</Meta></div>
                  <p className="mt-0.5 truncate text-xs text-fg-2">{plainExcerpt(n.body, 110)}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1"><span className="text-2xs text-fg-3">{n.folder}</span>{n.tags.slice(0, 3).map((tg) => <Tag key={tg}>#{tg}</Tag>)}</div>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>

        {/* Recent writing */}
        <Panel title={t('Viết gần đây', 'Recent writing')} actions={<Link to="/w/journal" className="text-xs text-primary hover:underline">{t('Nhật ký', 'Journal')}</Link>} className="col-span-12 sm:col-span-6 lg:col-span-3" bodyClass="">
          <ul className="divide-y divide-line">
            {recentWriting.length === 0 && <li className="px-3 py-3 text-xs text-fg-3">{t('Chưa có bài viết.', 'Nothing written yet.')}</li>}
            {recentWriting.map((e) => (
              <li key={e.id}><Link to={`/w/journal/${e.id}`} className="block px-3 py-2.5 hover:bg-surface-2"><p className="truncate text-sm">{e.title}</p><Meta>{fmtDate(e.date)} · {e.type}</Meta></Link></li>
            ))}
          </ul>
        </Panel>

        {/* Learning activity timeline */}
        <Panel title={t('Hoạt động học tập', 'Learning activity')} actions={<Link to="/w/activity" className="text-xs text-primary hover:underline">{t('Tất cả', 'All')}</Link>} className="col-span-12 sm:col-span-6 lg:col-span-3" bodyClass="p-3">
          <ol className="space-y-3">
            {activity.length === 0 && <li className="text-xs text-fg-3">{t('Chưa có hoạt động. Hoạt động sẽ được ghi khi bạn tạo hoặc sửa nội dung.', 'No activity yet. Activity is recorded when you create or edit content.')}</li>}
            {Object.entries(byDay).slice(0, 4).map(([day, items]) => (
              <li key={day}>
                <p className="mb-1 font-mono text-2xs text-fg-3">{fmtDate(day)}</p>
                <ul className="space-y-1.5 border-l border-line pl-3">
                  {items.map((a) => {
                    const Icon = kindIcon[a.kind]
                    return <li key={a.id} className="flex gap-2 text-xs"><Icon size={13} className="mt-0.5 shrink-0 text-fg-3" /><span className="text-fg-2"><span className="text-fg-3">{pick(kindLabel[a.kind])} · </span>{a.to ? <Link to={a.to} className="text-fg hover:text-primary">{a.text}</Link> : a.text}</span></li>
                  })}
                </ul>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
      <p className="mt-4 text-2xs text-fg-3">{t('Dữ liệu lưu trong trình duyệt này. Mọi con số trên trang được tính từ dữ liệu thật bạn đã nhập.', 'Data is stored in this browser. Every number on this page is computed from the real data you entered.')}</p>
    </div>
  )
}
