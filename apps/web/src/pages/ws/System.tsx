import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Download, Library as LibraryIcon, Plus, RefreshCw, Trash2, Upload } from 'lucide-react'
import { BrandIcon } from '@/components/BrandIcon'
import { useWS, usePublic } from '@/store/ws'
import { useUI } from '@/store/ui'
import { ChangePassword } from '@/components/ChangePassword'
import { usePageTitle, AiPanel } from '@/components/shell/WorkspaceShell'
import { wsNav } from '@/components/shell/nav'
import { Badge, Button, ButtonLink, EmptyState, Field, IconButton, ImplBadge, Input, Kbd, Meta, PageHeader, Panel, Select, useConfirm } from '@/components/ui'
import { download } from '@/lib/download'
import { APP_VERSION, getHealth, type Health } from '@/lib/api'
import { fmtDate, fmtDateTime } from '@/lib/format'
import type { Activity, Link as SocialLink } from '@/data/types'
import { profile } from '@/data/seed'
import { cn } from '@/lib/cn'
import { pick, useLang, useT } from '@/i18n'
import { navLabel, navNote } from '@/components/shell/nav'
import { localizeCv } from '@/data/localize'

/* ---------------- AI ---------------- */
export function AiPage() {
  usePageTitle('AI Assistant')
  const perms = [
    ['Read', 'Đọc nội dung được cho phép', 'Bật'], ['Suggest', 'Đề xuất, không thay đổi file', 'Bật'], ['Edit', 'Sửa nội dung/code — luôn qua diff để duyệt', 'Tắt'],
    ['Execute', 'Chạy lệnh trong sandbox', 'Tắt'], ['Publish', 'Đưa nội dung ra trang công khai', 'Tắt · luôn hỏi lại'],
  ]
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'AI Assistant' }]} title="AI Assistant" impl="prototype" implNote="Chưa kết nối model. Giao diện, ngữ cảnh và quyền đã được thiết kế." meta={<span>Mở nhanh bằng <Kbd>Ctrl J</Kbd> ở bất kỳ trang nào</span>} />
      <div className="grid min-h-0 flex-1 gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-h-[520px] overflow-hidden rounded-lg border border-line"><AiPanel asPage /></div>
        <div className="grid content-start gap-4">
          <Panel title="Model" bodyClass="p-3 text-sm">
            <Field label="Nhà cung cấp"><Select disabled><option>Chưa cấu hình</option></Select></Field>
            <p className="mt-2 text-xs text-fg-2">Kết nối model cần backend để giữ API key an toàn (không lưu key trong trình duyệt).</p>
          </Panel>
          <Panel title="Quyền hạn" bodyClass="">
            <table className="w-full text-sm"><tbody className="divide-y divide-line">
              {perms.map(([k, d, s]) => <tr key={k}><td className="px-3 py-2 font-mono text-xs">{k}</td><td className="px-1 py-2 text-xs text-fg-2">{d}</td><td className="px-3 py-2 text-right"><Badge tone={s.startsWith('Bật') ? 'ok' : 'neutral'}>{s}</Badge></td></tr>)}
            </tbody></table>
            <p className="border-t border-line p-3 text-2xs text-fg-3">Xoá file, chạy lệnh phá huỷ, đổi cấu hình bảo mật, deploy hoặc publish luôn cần xác nhận.</p>
          </Panel>
        </div>
      </div>
    </div>
  )
}

/* ---------------- Integrations ---------------- */
export function Integrations() {
  usePageTitle('Kết nối')
  const { links, setLinks } = useWS()
  const [draft, setDraft] = useState<SocialLink>({ label: '', url: '', kind: 'website' })
  const [err, setErr] = useState('')
  const add = () => {
    if (!draft.label.trim() || !/^(https?:\/\/|mailto:|tel:)/.test(draft.url)) return setErr('Cần nhãn và URL bắt đầu bằng https://, mailto: hoặc tel:')
    setLinks([...links, draft]); setDraft({ label: '', url: '', kind: 'website' }); setErr('')
  }
  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Kết nối' }]} title="Kết nối" impl="planned" implNote="OAuth (GitHub…) cần backend. Liên kết mạng xã hội thủ công đã hoạt động." />
      <div className="mx-auto w-full max-w-[1440px] grid gap-4 p-4 sm:p-6 lg:grid-cols-2">
        <Panel title="GitHub" actions={<Badge>Chưa kết nối</Badge>} bodyClass="p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-surface-2"><BrandIcon kind="github" size={20} /></span>
            <div className="text-sm">
              <p>Kết nối để xem danh sách repo, commit, branch, PR, issue và liên kết repo với dự án.</p>
              <p className="mt-2 text-xs text-fg-2">Cần OAuth qua backend (để giữ token an toàn). Chưa có dữ liệu GitHub nào được hiển thị trong workspace; các link “Repository” ở dự án là link bạn tự nhập.</p>
              <ol className="mt-3 list-decimal space-y-1 pl-4 text-xs text-fg-2"><li>Tạo GitHub OAuth App</li><li>Backend nhận callback, lưu token đã mã hoá</li><li>Đồng bộ repo theo lịch, hiển thị trạng thái sync tại đây</li></ol>
              <Button className="mt-3" disabled icon={<BrandIcon kind="github" size={14} />}>Kết nối GitHub</Button>
            </div>
          </div>
        </Panel>
        <Panel title="Liên kết công khai" actions={<Badge tone="ok">Hoạt động</Badge>} bodyClass="">
          <ul className="divide-y divide-line">
            {links.map((l, i) => { return (
              <li key={i} className="flex items-center gap-3 px-3 py-2 text-sm"><span className="text-fg-3"><BrandIcon kind={l.kind === 'email' ? 'mail' : l.kind} size={15} /></span><span className="w-24 shrink-0 truncate">{l.label}</span><span className="flex-1 truncate font-mono text-xs text-fg-2">{l.url}</span><IconButton label="Xoá liên kết" onClick={() => setLinks(links.filter((_, j) => j !== i))}><Trash2 size={13} /></IconButton></li>
            ) })}
          </ul>
          <form className="grid gap-2 border-t border-line p-3 sm:grid-cols-[110px_1fr_1.4fr_auto]" onSubmit={(e) => { e.preventDefault(); add() }}>
            <Select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as SocialLink['kind'] })} aria-label="Loại"><option value="github">GitHub</option><option value="linkedin">LinkedIn</option><option value="email">Email</option><option value="facebook">Facebook</option><option value="website">Website</option><option value="phone">Phone</option></Select>
            <Input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="Nhãn" aria-label="Nhãn" />
            <Input value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} placeholder="https://… hoặc mailto:…" aria-label="URL" />
            <Button type="submit" icon={<Plus size={14} />}>Thêm</Button>
            {err && <p className="text-xs text-danger sm:col-span-4">{err}</p>}
          </form>
          <p className="border-t border-line px-3 py-2 text-2xs text-fg-3">Hiển thị ở trang Liên hệ và thanh bên của view công khai.</p>
        </Panel>
        {['Google Drive', 'Google Calendar', 'RSS / nguồn tin', 'Nhà cung cấp AI'].map((n) => (
          <div key={n} className="flex items-center justify-between rounded-lg border border-line bg-surface px-4 py-3 text-sm"><span>{n}</span><ImplBadge s="planned" /></div>
        ))}
      </div>
    </>
  )
}

/* ---------------- Settings ---------------- */
export function SettingsPage() {
  const t = useT()
  usePageTitle(t('Cài đặt', 'Settings'))
  const { theme, setTheme } = useUI()
  const { lang, setLang } = useLang()
  const ws = useWS()
  const pub = usePublic()
  const [msg, setMsg] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const confirm = useConfirm()
  const dump = () => JSON.stringify({ app: 'nhutdoan-pdw', version: 3, exported: new Date().toISOString(), data: { projects: ws.projects, notes: ws.notes, entries: ws.entries, cv: ws.cv, cvVersions: ws.cvVersions, jobs: ws.jobs, articles: ws.articles, files: ws.files, sandbox: ws.sandbox, activity: ws.activity, links: ws.links } }, null, 2)
  const shortcuts = [['Ctrl K', t('Command palette / tìm kiếm', 'Command palette / search')], ['Ctrl J', t('Mở/đóng AI panel', 'Toggle AI panel')], ['Ctrl B / Ctrl I', t('Đậm / nghiêng trong editor', 'Bold / italic in the editor')], ['Ctrl Enter', t('Chạy Sandbox', 'Run Sandbox')], ['Esc', t('Đóng hộp thoại, drawer, chế độ tập trung', 'Close dialog, drawer, focus mode')]]

  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: t('Cài đặt', 'Settings') }]} title={t('Cài đặt', 'Settings')} impl="done" />
      <div className="mx-auto w-full max-w-[1440px] grid gap-4 p-4 sm:p-6">
        <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid min-w-0 gap-4">
          <Panel title={t('Giao diện & ngôn ngữ', 'Appearance & language')} bodyClass="p-3">
            <div className="flex gap-2">{(['light', 'dark'] as const).map((m) => <button key={m} onClick={() => setTheme(m)} aria-pressed={theme === m} className={cn('flex h-16 flex-1 items-end rounded-md border p-2 text-xs', theme === m ? 'border-primary ring-2 ring-primary/20' : 'border-line')} style={{ background: m === 'light' ? '#f6f7f5' : '#151917', color: m === 'light' ? '#202723' : '#e8eee9' }}>{m === 'light' ? t('Sáng', 'Light') : t('Tối', 'Dark')}</button>)}</div>
            <Field className="mt-3" label={t('Ngôn ngữ giao diện', 'Interface language')}><Select value={lang} onChange={(e) => setLang(e.target.value as 'vi' | 'en')}><option value="vi">Tiếng Việt</option><option value="en">English</option></Select></Field>
            <p className="mt-1.5 text-2xs text-fg-3">{t('Trang công khai và khung workspace có bản tiếng Anh. Nội dung bạn tự viết (ghi chú, nhật ký) giữ nguyên ngôn ngữ gốc.', 'The public site and workspace shell have English versions. Content you write yourself (notes, journal) stays in its original language.')}</p>
          </Panel>
          <Panel title={t('Phím tắt', 'Shortcuts')} bodyClass="">
            <ul className="divide-y divide-line">{shortcuts.map(([k, d]) => <li key={k} className="flex items-center justify-between px-3 py-1.5 text-sm"><span className="text-fg-2">{d}</span><Kbd>{k}</Kbd></li>)}</ul>
          </Panel>
        <Panel title={t('Quyền riêng tư', 'Privacy')} bodyClass="p-3 text-sm">
          <p className="text-fg-2">{t('Trang công khai chỉ đọc các mục được đánh dấu Công khai. Tasks, tài liệu nội bộ, đơn ứng tuyển, file Studio, hội thoại AI và Sandbox không bao giờ xuất hiện ở đó.', 'The public site only reads items marked Public. Tasks, internal docs, applications, Studio files, AI conversations and Sandbox never appear there.')}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[[t('Dự án', 'Projects'), pub.projects.length, ws.projects.length], [t('Ghi chú', 'Notes'), pub.notes.length, ws.notes.length], [t('Bài viết', 'Entries'), pub.entries.length, ws.entries.length]].map(([l, a, b]) => (
              <div key={l as string} className="rounded-md border border-line p-2"><p className="font-mono text-md">{a}/{b}</p><p className="text-2xs text-fg-3">{l} {t('công khai', 'public')}</p></div>
            ))}
          </div>
        </Panel>
        </div>
        <div className="grid min-w-0 gap-4">
        <ServicesPanel />
        <Panel title={t('Mật khẩu mở khóa', 'Unlock password')} bodyClass="p-3">
          <p className="mb-3 text-sm text-fg-2">{t('Workspace chỉ có một chủ nên không có tên đăng nhập. Quên mật khẩu: gõ một mã khôi phục vào ô mật khẩu ở trang mở khóa, hoặc trên máy chủ chạy', 'The workspace has a single owner, so there is no username. Forgot the password: type a recovery code into the password field on the unlock page, or on the server run')} <code className="font-mono text-xs">docker compose exec api java -jar /app/app.jar reset-password</code>.</p>
          <div className="max-w-[420px]"><ChangePassword /></div>
        </Panel>
        <Panel title={t('Dữ liệu workspace', 'Workspace data')} bodyClass="p-3">
          <p className="text-sm text-fg-2">{t('Dữ liệu đang lưu trong trình duyệt này (localStorage), chưa đồng bộ đám mây. Lưu lần cuối', 'Data is stored in this browser (localStorage), not synced to the cloud yet. Last saved')} <span className="font-mono">{fmtDateTime(ws.lastSaved)}</span>. {t('Hãy xuất bản sao lưu định kỳ.', 'Export a backup regularly.')}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button icon={<Download size={14} />} onClick={() => setMsg(download(`nhutdoan-workspace-${new Date().toISOString().slice(0, 10)}.pws.json`, dump(), 'application/json') ? t('Đã xuất file sao lưu.', 'Backup exported.') : t('Trình duyệt chặn tải file ở đây; dùng “Chép JSON”.', 'The browser blocked the download here; use “Copy JSON”.'))}>{t('Xuất sao lưu (.pws.json)', 'Export backup (.pws.json)')}</Button>
            <Button onClick={async () => { try { await navigator.clipboard.writeText(dump()); setMsg(t('Đã chép JSON.', 'JSON copied.')) } catch { setMsg(t('Không chép được.', 'Could not copy.')) } }}>{t('Chép JSON', 'Copy JSON')}</Button>
            <Button icon={<Upload size={14} />} onClick={() => file.current?.click()}>{t('Nhập từ file', 'Import from file')}</Button>
            <input ref={file} type="file" accept=".json" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
              try { const j = JSON.parse(await f.text()); if (!['nhutdoan-pdw', 'lion-pdw'].includes(j.app) || !j.data) throw new Error(); ws.importData(j.data); setMsg(t('Đã nhập dữ liệu.', 'Data imported.')) } catch { setMsg(t('File không hợp lệ.', 'Invalid file.')) }
            }} />
            <Button variant="danger" onClick={() => confirm.ask(t('Khôi phục dữ liệu gốc?', 'Restore original data?'), t('Mọi thay đổi trong trình duyệt sẽ bị thay bằng dữ liệu gốc đi kèm bản phát hành. Không hoàn tác được.', 'All changes in this browser will be replaced by the data shipped with this release. This cannot be undone.'), t('Khôi phục', 'Restore'), () => { ws.reset(); setMsg(t('Đã khôi phục dữ liệu gốc.', 'Original data restored.')) })}>{t('Khôi phục dữ liệu gốc', 'Restore original data')}</Button>
          </div>
          {msg && <p className="mt-2 text-xs text-info">{msg}</p>}
        </Panel>
        </div>
        </div>
        <Panel title={t('Trạng thái triển khai các module', 'Module implementation status')} bodyClass="">
          <div className="scroll-x"><table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface-2 text-left text-2xs text-fg-3"><tr><th className="px-3 py-2 font-medium">Module</th><th className="px-3 py-2 font-medium">{t('Trạng thái', 'Status')}</th><th className="px-3 py-2 font-medium">{t('Ghi chú', 'Note')}</th></tr></thead>
            <tbody className="divide-y divide-line">{wsNav.flatMap((g) => g.items).map((i) => <tr key={i.key}><td className="px-3 py-2"><Link to={i.to} className="hover:text-primary">{navLabel(i)}</Link></td><td className="px-3 py-2"><ImplBadge s={i.impl} /></td><td className="px-3 py-2 text-xs text-fg-2">{navNote(i)}</td></tr>)}</tbody>
          </table></div>
        </Panel>
      </div>
      {confirm.node}
    </>
  )
}

/* ---------------- Backend services ---------------- */
const serviceLabel: Record<string, string> = { api: 'API (Spring Boot)', database: 'PostgreSQL + pgvector', redis: 'Redis', intel: 'Intel (FastAPI)' }
function ServicesPanel() {
  const [health, setHealth] = useState<Health | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const t = useT()
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setHealth(await getHealth(AbortSignal.timeout(5000))) } catch { setHealth(null); setError(t('Không gọi được /api/health. Backend chưa chạy: dùng `docker compose up` ở thư mục gốc.', 'Could not reach /api/health. The backend is not running: use `docker compose up` in the root folder.')) }
    setLoading(false)
  }, [t])
  useEffect(() => { void load() }, [load])
  return (
    <Panel title={t('Dịch vụ backend', 'Backend services')} actions={<Button size="sm" icon={<RefreshCw size={13} />} onClick={() => void load()} disabled={loading}>{t('Kiểm tra lại', 'Check again')}</Button>} bodyClass="">
      {error ? <p className="p-3 text-sm text-warn">{error}</p> : (
        <ul className="divide-y divide-line">
          {(health?.services ?? []).map((sv) => (
            <li key={sv.name} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="flex-1">{serviceLabel[sv.name] ?? sv.name}</span>
              {sv.detail && <span className="truncate font-mono text-2xs text-fg-3">{sv.detail}</span>}
              <Badge tone={sv.status === 'UP' ? 'ok' : 'danger'} dot>{sv.status === 'UP' ? t('Hoạt động', 'Up') : t('Lỗi', 'Down')}</Badge>
            </li>
          ))}
          {loading && !health && <li className="px-3 py-2 text-sm text-fg-3">{t('Đang kiểm tra…', 'Checking…')}</li>}
        </ul>
      )}
      <p className="border-t border-line px-3 py-2 text-2xs text-fg-3">Web <span className="font-mono">v{APP_VERSION}</span>{health && <> · API <span className="font-mono">v{health.version}</span></>}</p>
    </Panel>
  )
}

/* ---------------- Library ---------------- */
export function LibraryPage() {
  usePageTitle('Thư viện')
  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Thư viện' }]} title="Thư viện" impl="planned" />
      <div className="p-4 sm:p-6"><div className="rounded-lg border border-line bg-surface"><EmptyState icon={<LibraryIcon size={28} />} title="Thư viện chưa được triển khai" body="Sách, PDF, tài liệu tham khảo và danh sách đọc cần nơi lưu trữ file (backend). Trong lúc chờ: lưu bài báo ở Tin tức → Đọc sau, ghi chú tài liệu trong Garden." action={<div className="flex gap-2"><ButtonLink to="/w/news">Đọc sau</ButtonLink><ButtonLink to="/w/garden">Garden</ButtonLink></div>} /></div></div>
    </>
  )
}

/* ---------------- Activity ---------------- */
const kindLabel: Record<Activity['kind'], string> = { project: 'Dự án', note: 'Garden', journal: 'Nhật ký', career: 'Career', studio: 'Studio', news: 'Tin tức', system: 'Hệ thống' }
export function ActivityPage() {
  usePageTitle('Hoạt động')
  const activity = useWS((s) => s.activity)
  const [k, setK] = useState<'all' | Activity['kind']>('all')
  const shown = activity.filter((a) => k === 'all' || a.kind === k)
  const days = shown.reduce<Record<string, Activity[]>>((acc, a) => { (acc[a.at.slice(0, 10)] ??= []).push(a); return acc }, {})
  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Hoạt động' }]} title="Hoạt động" impl="done" meta={<span>{activity.length} sự kiện, ghi tự động khi bạn làm việc</span>}
        actions={<Select value={k} onChange={(e) => setK(e.target.value as typeof k)} className="w-auto" aria-label="Lọc"><option value="all">Tất cả</option>{(Object.keys(kindLabel) as Activity['kind'][]).map((x) => <option key={x} value={x}>{kindLabel[x]}</option>)}</Select>} />
      <div className="mx-auto w-full max-w-[1440px] space-y-5 p-4 sm:p-6">
        {Object.keys(days).length === 0 && <EmptyState title="Chưa có hoạt động" />}
        {Object.entries(days).map(([d, list]) => (
          <section key={d}>
            <h2 className="mb-1.5 font-mono text-xs text-fg-3">{fmtDate(d)}</h2>
            <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
              {list.map((a) => <li key={a.id} className="flex items-center gap-3 px-3 py-2 text-sm"><Meta>{a.at.slice(11, 16)}</Meta><Badge>{kindLabel[a.kind]}</Badge>{a.to ? <Link to={a.to} className="flex-1 hover:text-primary">{a.text}</Link> : <span className="flex-1">{a.text}</span>}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}

/* ---------------- Profile ---------------- */
export function ProfilePage() {
  const t = useT()
  usePageTitle(t('Hồ sơ', 'Profile'))
  const lang = useLang((s) => s.lang)
  const { links } = useWS()
  const cv = localizeCv(useWS((s) => s.cv), lang)
  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: t('Hồ sơ', 'Profile') }]} title={t('Hồ sơ', 'Profile')} impl="partial" implNote={t('Chỉnh qua CV Builder và trang Kết nối.', 'Edit via CV Builder and Integrations.')} actions={<><ButtonLink to="/w/career">{t('Sửa trong CV Builder', 'Edit in CV Builder')}</ButtonLink><ButtonLink to="/about" variant="primary">{t('Xem bản công khai', 'View public version')}</ButtonLink></>} />
      <div className="mx-auto w-full max-w-[1440px] grid items-start gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-4">
          <Panel title={t('Giới thiệu', 'About')} bodyClass="p-4 text-sm">
            <p className="text-md font-semibold">{cv.name}</p><p className="text-primary">{pick(profile.headline)}</p>
            <p className="mt-3 text-fg">{pick(profile.intro)}</p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <div><dt className="text-2xs text-fg-3">{t('Định hướng', 'Career direction')}</dt><dd>{pick(profile.career) || '—'}</dd></div>
              <div><dt className="text-2xs text-fg-3">{t('Đang tập trung', 'Current focus')}</dt><dd>{pick(profile.focus) || '—'}</dd></div>
              <div><dt className="text-2xs text-fg-3">{t('Học vấn', 'Education')}</dt><dd>{cv.education.map((e) => [e.school, e.degree, e.years].filter(Boolean).join(' · ')).join('; ') || '—'}</dd></div>
            </dl>
          </Panel>
          <div className={cn('grid items-start gap-4', cv.experience.length > 0 && 'xl:grid-cols-2')}>
            <Panel title={t('Kỹ năng', 'Skills')} bodyClass="p-4 text-sm">
              {cv.skills.length ? <dl className="grid gap-3 sm:grid-cols-2">{cv.skills.map((g) => <div key={g.group}><dt className="mb-1 text-2xs text-fg-3">{g.group}</dt><dd className="flex flex-wrap gap-1">{g.items.map((x) => <Badge key={x}>{x}</Badge>)}</dd></div>)}</dl> : <p className="text-fg-3">—</p>}
            </Panel>
            {cv.experience.length > 0 && <Panel title={t('Kinh nghiệm & dự án', 'Experience & projects')} bodyClass="">
              <ul className="divide-y divide-line">{cv.experience.map((x) => <li key={x.role + x.org} className="px-4 py-2.5 text-sm"><p className="font-medium">{x.role}</p><p className="text-xs text-fg-2">{[x.org, x.years].filter(Boolean).join(' · ')}</p></li>)}</ul>
            </Panel>}
          </div>
        </div>
        <div className="grid content-start gap-4">
          <Panel title={t('Liên hệ', 'Contact')} actions={<Link to="/w/integrations" className="text-xs text-primary hover:underline">{t('Sửa', 'Edit')}</Link>} bodyClass="">
            <ul className="divide-y divide-line">{links.map((l) => <li key={l.url} className="px-3 py-2 text-sm"><p className="text-xs text-fg-3">{l.kind}</p><p className="truncate">{l.label}</p></li>)}</ul>
          </Panel>
          {(cv.languages.length > 0 || cv.certifications.length > 0) && <Panel title={t('Ngôn ngữ & chứng chỉ', 'Languages & certificates')} bodyClass="p-3 text-sm">
            {cv.languages.length > 0 && <p><span className="text-2xs text-fg-3">{t('Ngôn ngữ', 'Languages')}: </span>{cv.languages.join(', ')}</p>}
            {cv.certifications.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5">{cv.certifications.map((c) => <li key={c}>{c}</li>)}</ul>}
          </Panel>}
        </div>
      </div>
    </>
  )
}
