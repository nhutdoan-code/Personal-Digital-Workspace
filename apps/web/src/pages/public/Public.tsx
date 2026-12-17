import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowRight, Check, Copy, ExternalLink, Lock } from 'lucide-react'
import { usePublic, useWS } from '@/store/ws'
import { useUI } from '@/store/ui'
import { Badge, Button, ButtonLink, EmptyState, Field, Input, Meta, ProjectStatusBadge, Tag, Segmented } from '@/components/ui'
import { ArchDiagram } from '@/components/ArchDiagram'
import { Markdown, extractHeadings, plainExcerpt } from '@/lib/md'
import { fmtDate, fmtLong } from '@/lib/format'
import { profile } from '@/data/seed'
import { useLang, useT, pick } from '@/i18n'
import { localizeCv } from '@/data/localize'
import { entryTypeLabel } from '@/pages/ws/Journal'
import { Logo } from '@/components/shell/WorkspaceShell'
import type { Project } from '@/data/types'

const usePublicTitle = (t: string) => useEffect(() => { document.title = `${t} · ${profile.name}` }, [t])
const usePublicCv = () => { const cv = useWS((s) => s.cv); const lang = useLang((s) => s.lang); return localizeCv(cv, lang) }

function H1({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return <header className="mb-6"><h1 className="text-2xl leading-tight font-semibold tracking-[-0.015em]">{children}</h1>{sub && <p className="mt-1.5 max-w-[68ch] text-md text-fg-2">{sub}</p>}</header>
}
function H2({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-line pb-2"><h2 className="text-lg font-semibold">{children}</h2>{action}</div>
}

function ProjectRow({ p }: { p: Project }) {
  return (
    <li>
      <Link to={`/projects/${p.id}`} className="grid gap-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><span className="font-medium hover:text-primary">{p.name}</span><ProjectStatusBadge s={p.status} /></div>
          <p className="mt-0.5 text-sm text-fg-2">{p.summary}</p>
          {p.role && <p className="mt-1 text-xs text-fg-3">{p.role}</p>}
        </div>
        <div className="flex flex-wrap content-start gap-1 sm:max-w-[280px] sm:justify-end">{p.stack.slice(0, 5).map((s) => <Tag key={s}>{s}</Tag>)}</div>
      </Link>
    </li>
  )
}

/* ---------------- Overview ---------------- */
export function PublicOverview() {
  const t = useT()
  usePublicTitle(t('Tổng quan', 'Overview'))
  const { projects, notes, entries } = usePublic()
  const cv = usePublicCv()
  const links = useWS((s) => s.links)
  const active = projects.filter((p) => p.status === 'active')
  return (
    <div className="max-w-[920px]">
      <section className="mb-8 grid gap-5 border-b border-line pb-8 sm:grid-cols-[minmax(0,1fr)_240px]">
        <div>
          <h1 className="text-2xl leading-tight font-semibold tracking-[-0.015em]">{profile.name}</h1>
          <p className="mt-0.5 text-md text-primary">{pick(profile.headline)}</p>
          <p className="mt-3 max-w-[62ch] text-md text-fg">{pick(profile.intro)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink to="/projects" variant="primary" icon={<ArrowRight size={14} />}>{t('Xem dự án', 'View projects')}</ButtonLink>
            <ButtonLink to="/experience">{t('Kinh nghiệm & học vấn', 'Experience & education')}</ButtonLink>
            <ButtonLink to="/contact">{t('Liên hệ', 'Contact')}</ButtonLink>
          </div>
        </div>
        <dl className="grid content-start gap-3 rounded-lg border border-line bg-surface p-3 text-sm">
          {pick(profile.career) && <div><dt className="text-2xs text-fg-3">{t('Tình trạng', 'Status')}</dt><dd className="flex items-start gap-1.5"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ok" />{pick(profile.career)}</dd></div>}
          <div><dt className="text-2xs text-fg-3">{t('Đang tập trung', 'Current focus')}</dt><dd>{pick(profile.focus)}</dd></div>
          {pick(profile.location) && <div><dt className="text-2xs text-fg-3">{t('Địa điểm', 'Location')}</dt><dd>{pick(profile.location)}</dd></div>}
          <div><dt className="text-2xs text-fg-3">{t('Liên kết', 'Links')}</dt><dd className="flex flex-wrap gap-x-3">{links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="text-info hover:underline">{l.kind === 'email' ? 'Email' : l.kind === 'phone' ? t('Điện thoại', 'Phone') : l.label}</a>)}</dd></div>
        </dl>
      </section>

      <section className="mb-8">
        <H2>Tech stack</H2>
        <div className="grid gap-3 sm:grid-cols-3">
          {cv.skills.map((s) => <div key={s.group}><p className="mb-1.5 text-xs font-medium text-fg-2">{s.group}</p><div className="flex flex-wrap gap-1">{s.items.map((i) => <Tag key={i}>{i}</Tag>)}</div></div>)}
        </div>
      </section>

      {active.length > 0 && <section className="mb-8"><H2 action={<Link to="/projects" className="text-xs text-primary hover:underline">{t('Tất cả dự án', 'All projects')}</Link>}>{t('Đang làm', 'In progress')}</H2><ul className="divide-y divide-line">{active.map((p) => <ProjectRow key={p.id} p={p} />)}</ul></section>}
      {projects.some((p) => p.status === 'completed') && <section className="mb-8"><H2>{t('Đã hoàn thành', 'Completed')}</H2><ul className="divide-y divide-line">{projects.filter((p) => p.status === 'completed').map((p) => <ProjectRow key={p.id} p={p} />)}</ul></section>}

      {(entries.length > 0 || notes.length > 0) && <div className="grid gap-8 md:grid-cols-2">
        {entries.length > 0 && <section><H2 action={<Link to="/writing" className="text-xs text-primary hover:underline">{t('Tất cả', 'All')}</Link>}>{t('Bài viết gần đây', 'Recent writing')}</H2>
          <ul className="divide-y divide-line">{entries.slice(0, 4).map((e) => <li key={e.id}><Link to={`/writing/${e.id}`} className="block py-2.5"><p className="text-sm font-medium hover:text-primary">{e.title}</p><Meta>{fmtDate(e.date)} · {entryTypeLabel[e.type]}</Meta></Link></li>)}</ul></section>}
        {notes.length > 0 && <section><H2 action={<Link to="/knowledge" className="text-xs text-primary hover:underline">{t('Tất cả', 'All')}</Link>}>{t('Kiến thức kỹ thuật', 'Technical notes')}</H2>
          <ul className="divide-y divide-line">{[...notes].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 4).map((n) => <li key={n.id}><Link to={`/knowledge/${n.id}`} className="block py-2.5"><p className="text-sm font-medium hover:text-primary">{n.title}</p><Meta>{n.folder} · {fmtDate(n.updated)}</Meta></Link></li>)}</ul></section>}
      </div>}
    </div>
  )
}

/* ---------------- About ---------------- */
export function PublicAbout() {
  const t = useT()
  usePublicTitle(t('Giới thiệu', 'About'))
  const cv = usePublicCv()
  return (
    <div className="max-w-[760px]">
      <H1 sub={pick(profile.headline)}>{t('Giới thiệu', 'About')}</H1>
      <div className="md">
        <p>{pick(profile.intro)}</p>
        <h2>{t('Học vấn', 'Education')}</h2>
        <ul>{cv.education.map((e) => <li key={e.school}>{e.degree} · {e.school}{e.years && ` · ${e.years}`}{e.detail && ` · ${e.detail}`}</li>)}</ul>
        {cv.certifications.length > 0 && <><h2>{t('Chứng chỉ', 'Certificates')}</h2><ul>{cv.certifications.map((c) => <li key={c}>{c}</li>)}</ul></>}
        <h2>{t('Đang tập trung', 'Current focus')}</h2>
        <p><Link to="/projects/personal-workspace">{pick(profile.focus)}</Link></p>
      </div>
    </div>
  )
}

/* ---------------- Projects ---------------- */
export function PublicProjects() {
  const t = useT()
  usePublicTitle(t('Dự án', 'Projects'))
  const { projects } = usePublic()
  const [f, setF] = useState<'all' | 'active' | 'completed'>('all')
  const shown = projects.filter((p) => f === 'all' || p.status === f)
  return (
    <div className="max-w-[920px]">
      <H1 sub={t('Dự án đang làm và đã hoàn thành, kèm công nghệ, vai trò và tính năng chính.', 'Ongoing and completed projects, with stack, role and main features.')}>{t('Dự án', 'Projects')}</H1>
      <div className="mb-2"><Segmented label={t('Lọc', 'Filter')} value={f} onChange={setF} options={[{ key: 'all', label: `${t('Tất cả', 'All')} (${projects.length})` }, { key: 'active', label: t('Đang làm', 'In progress') }, { key: 'completed', label: t('Hoàn thành', 'Completed') }]} /></div>
      {shown.length ? <ul className="divide-y divide-line">{shown.map((p) => <ProjectRow key={p.id} p={p} />)}</ul> : <EmptyState title={t('Không có dự án', 'No projects')} />}
    </div>
  )
}

export function PublicProject() {
  const { id } = useParams()
  const { projects } = usePublic()
  const t = useT()
  const p = projects.find((x) => x.id === id)
  usePublicTitle(p?.name ?? t('Dự án', 'Project'))
  if (!p) return <PublicNotFound what={t('Dự án không tồn tại hoặc chưa được công khai.', 'This project does not exist or is not public.')} />
  const c = p.caseStudy
  const sections: [string, string, React.ReactNode][] = ([
    ['problem', t('Vấn đề', 'Problem'), c.problem && <p>{c.problem}</p>],
    ['motivation', t('Bối cảnh', 'Context'), c.motivation && <p>{c.motivation}</p>],
    ['objectives', t('Mục tiêu', 'Objectives'), c.objectives.length > 0 && <ul>{c.objectives.map((x) => <li key={x}>{x}</li>)}</ul>],
    ['architecture', t('Kiến trúc', 'Architecture'), (c.architecture || p.diagram) && <>{c.architecture && <p>{c.architecture}</p>}{p.diagram && <div className="not-md mt-3"><ArchDiagram id={p.diagram} /></div>}</>],
    ['decisions', t('Quyết định thiết kế', 'Design decisions'), c.decisions.length > 0 && <ul>{c.decisions.map((x) => <li key={x}>{x}</li>)}</ul>],
    ['challenges', t('Thách thức & giải pháp', 'Challenges & solutions'), c.challenges.length > 0 && <div className="scroll-x"><table><thead><tr><th>{t('Thách thức', 'Challenge')}</th><th>{t('Giải pháp', 'Solution')}</th></tr></thead><tbody>{c.challenges.map((x) => <tr key={x.challenge}><td>{x.challenge}</td><td>{x.solution}</td></tr>)}</tbody></table></div>],
    ['features', t('Tính năng', 'Features'), c.features.length > 0 && <ul>{c.features.map((x) => <li key={x}>{x}</li>)}</ul>],
    ['lessons', t('Bài học', 'Lessons'), c.lessons.length > 0 && <ul>{c.lessons.map((x) => <li key={x}>{x}</li>)}</ul>],
    ['future', t('Hướng phát triển', 'Next steps'), c.future.length > 0 && <ul>{c.future.map((x) => <li key={x}>{x}</li>)}</ul>],
  ] as [string, string, React.ReactNode][]).filter(([, , n]) => n)
  return (
    <div className="flex gap-10">
      <article className="min-w-0 max-w-[780px] flex-1">
        <Link to="/projects" className="text-xs text-fg-3 hover:text-fg">← {t('Dự án', 'Projects')}</Link>
        <div className="mt-2 flex flex-wrap items-center gap-2"><h1 className="text-2xl font-semibold tracking-[-0.015em]">{p.name}</h1><ProjectStatusBadge s={p.status} /></div>
        <p className="mt-1.5 text-md text-fg-2">{p.summary}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {p.repo && <ButtonLink to={p.repo} icon={<ExternalLink size={14} />}>Repository</ButtonLink>}
          {p.demo && <ButtonLink to={p.demo} icon={<ExternalLink size={14} />}>Live demo</ButtonLink>}
          {!p.repo && !p.demo && <span className="text-xs text-fg-3">{t('Chưa có repo/demo công khai', 'No public repo or demo yet')}</span>}
        </div>
        <dl className="mt-5 grid gap-3 rounded-lg border border-line bg-surface p-4 text-sm sm:grid-cols-4">
          {p.role && <div><dt className="text-2xs text-fg-3">{t('Vai trò', 'Role')}</dt><dd>{p.role}</dd></div>}
          <div><dt className="text-2xs text-fg-3">{p.start ? t('Thời gian', 'Period') : t('Cập nhật', 'Updated')}</dt><dd className="font-mono text-xs">{p.start ? `${fmtDate(p.start)} → ${p.status === 'active' ? t('nay', 'now') : fmtDate(p.updated)}` : fmtDate(p.updated)}</dd></div>
          <div className="sm:col-span-2"><dt className="mb-1 text-2xs text-fg-3">{t('Công nghệ', 'Tech stack')}</dt><dd className="flex flex-wrap gap-1">{p.stack.map((s) => <Tag key={s}>{s}</Tag>)}</dd></div>
        </dl>
        <div className="md mt-6 [&_.not-md_*]:mt-0">
          {sections.map(([k, t, n]) => <section key={k} id={k}><h2>{t}</h2>{n}</section>)}
        </div>
      </article>
      <nav aria-label={t('Mục lục', 'Contents')} className="sticky top-20 hidden h-fit w-[180px] shrink-0 xl:block">
        <p className="mb-2 text-2xs font-semibold text-fg-3">{t('Trên trang này', 'On this page')}</p>
        {sections.map(([k, t]) => <a key={k} href={`#${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(k)?.scrollIntoView({ behavior: 'smooth' }) }} className="block py-1 text-xs text-fg-2 hover:text-fg">{t}</a>)}
      </nav>
    </div>
  )
}

/* ---------------- Skills ---------------- */
export function PublicSkills() {
  const t = useT()
  usePublicTitle(t('Kỹ năng', 'Skills'))
  const cv = usePublicCv()
  const { projects } = usePublic()
  const usedIn = (skill: string) => projects.filter((p) => p.stack.some((s) => s.toLowerCase().startsWith(skill.toLowerCase().split(' ')[0])))
  return (
    <div className="max-w-[920px]">
      <H1 sub={t('Mỗi kỹ năng kèm các dự án công khai đã dùng nó, để bạn kiểm chứng.', 'Each skill lists the public projects that use it, so you can check.')}>{t('Kỹ năng', 'Skills')}</H1>
      {cv.skills.map((g) => (
        <section key={g.group} className="mb-6">
          <H2>{g.group}</H2>
          <table className="w-full text-sm"><tbody className="divide-y divide-line">
            {g.items.map((s) => { const ps = usedIn(s); return (
              <tr key={s} className="grid gap-1 py-2 sm:table-row"><td className="w-48 font-medium sm:py-2">{s}</td>
                <td className="text-fg-2 sm:py-2">{ps.length ? ps.map((p, i) => <span key={p.id}>{i > 0 && ', '}<Link to={`/projects/${p.id}`} className="text-info hover:underline">{p.name}</Link></span>) : <span className="text-fg-3">{t('Dùng ngoài các dự án công khai', 'Used outside the public projects')}</span>}</td></tr>
            ) })}
          </tbody></table>
        </section>
      ))}
      {cv.languages.length > 0 && <section><H2>{t('Ngôn ngữ', 'Languages')}</H2><ul className="text-sm">{cv.languages.map((l) => <li key={l} className="py-1">{l}</li>)}</ul></section>}
    </div>
  )
}

/* ---------------- Experience & Education ---------------- */
export function PublicExperience() {
  const t = useT()
  usePublicTitle(t('Kinh nghiệm & Học vấn', 'Experience & Education'))
  const cv = usePublicCv()
  return (
    <div className="max-w-[820px]">
      <H1>{t('Kinh nghiệm & Học vấn', 'Experience & Education')}</H1>
      {cv.experience.length > 0 && <section className="mb-8"><H2>{t('Kinh nghiệm', 'Experience')}</H2>
        <ol className="space-y-5">{cv.experience.map((e) => (
          <li key={e.role} className="grid gap-1 sm:grid-cols-[140px_1fr] sm:gap-6"><Meta>{e.years}</Meta><div><p className="font-medium">{e.role}</p><p className="text-sm text-fg-2">{e.org}</p><ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm">{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul></div></li>
        ))}</ol>
      </section>}
      <section className="mb-8"><H2>{t('Học vấn', 'Education')}</H2>
        <ol className="space-y-5">{cv.education.map((e) => (
          <li key={e.school} className="grid gap-1 sm:grid-cols-[140px_1fr] sm:gap-6"><Meta>{e.years}</Meta><div><p className="font-medium">{e.degree}</p><p className="text-sm text-fg-2">{e.school}</p>{e.detail && <p className="mt-1 text-sm text-fg-2">{e.detail}</p>}</div></li>
        ))}</ol>
      </section>
      {cv.certifications.length > 0 && <section className="mb-8"><H2>{t('Chứng chỉ', 'Certificates')}</H2>
        <ul className="list-disc space-y-1 pl-5 text-sm">{cv.certifications.map((c) => <li key={c}>{c}</li>)}</ul>
      </section>}
      <section className="mb-8"><H2>{t('Dự án', 'Projects')}</H2><p className="text-sm text-fg-2">{t('Xem chi tiết từng dự án, vai trò và công nghệ ở trang', 'See each project, role and stack on the')} <Link to="/projects" className="text-info hover:underline">{t('Dự án', 'Projects')}</Link>{t('.', ' page.')}</p></section>
    </div>
  )
}

/* ---------------- Writing ---------------- */
export function PublicWriting() {
  const t = useT()
  usePublicTitle(t('Bài viết', 'Writing'))
  const { entries } = usePublic()
  return (
    <div className="max-w-[820px]">
      <H1 sub={t('Bài viết và devlog được chọn công khai.', 'Posts and devlogs marked public.')}>{t('Bài viết', 'Writing')}</H1>
      {entries.length === 0 && <EmptyState title={t('Chưa có bài viết công khai', 'No public posts yet')} />}
      <ul className="divide-y divide-line">{[...entries].sort((a, b) => b.date.localeCompare(a.date)).map((e) => (
        <li key={e.id}><Link to={`/writing/${e.id}`} className="grid gap-1 py-3.5 sm:grid-cols-[110px_1fr] sm:gap-6"><Meta>{fmtDate(e.date)}</Meta><div><p className="font-medium hover:text-primary">{e.title}</p><p className="mt-0.5 text-sm text-fg-2">{plainExcerpt(e.body, 160)}</p><p className="mt-1 text-2xs text-fg-3">{entryTypeLabel[e.type]}</p></div></Link></li>
      ))}</ul>
    </div>
  )
}

export function PublicPost() {
  const { id } = useParams()
  const { entries, notes } = usePublic()
  const t = useT()
  const e = entries.find((x) => x.id === id)
  usePublicTitle(e?.title ?? t('Bài viết', 'Writing'))
  if (!e) return <PublicNotFound what={t('Bài viết không tồn tại hoặc chưa công khai.', 'This post does not exist or is not public.')} />
  const resolve = (slug: string) => { const n = notes.find((x) => x.id === slug); return n ? { to: `/knowledge/${n.id}`, title: n.title } : null }
  return (
    <article className="max-w-[720px]">
      <Link to="/writing" className="text-xs text-fg-3 hover:text-fg">← {t('Bài viết', 'Writing')}</Link>
      <h1 className="mt-2 text-2xl leading-tight font-semibold tracking-[-0.015em]">{e.title}</h1>
      <p className="mt-1.5 mb-6 text-xs text-fg-3">{fmtLong(e.date)} · {entryTypeLabel[e.type]}</p>
      <Markdown src={e.body} resolve={resolve} className="text-[16px]" />
    </article>
  )
}

/* ---------------- Knowledge ---------------- */
export function PublicKnowledge() {
  const t = useT()
  usePublicTitle(t('Kiến thức kỹ thuật', 'Technical notes'))
  const { notes } = usePublic()
  const [q, setQ] = useState('')
  const shown = notes.filter((n) => !q || (n.title + n.body + n.tags.join(' ')).toLowerCase().includes(q.toLowerCase()))
  const folders = [...new Set(shown.map((n) => n.folder))]
  return (
    <div className="max-w-[920px]">
      <H1 sub={t('Ghi chú kỹ thuật được chọn công khai từ knowledge base cá nhân.', 'Technical notes made public from the personal knowledge base.')}>{t('Kiến thức kỹ thuật', 'Technical notes')}</H1>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tìm trong ghi chú công khai', 'Search public notes')} className="mb-6 max-w-[360px]" aria-label={t('Tìm ghi chú', 'Search notes')} />
      {folders.length === 0 && <EmptyState title={t('Chưa có ghi chú công khai', 'No public notes yet')} />}
      {folders.map((f) => (
        <section key={f} className="mb-6"><H2>{f}</H2>
          <ul className="divide-y divide-line">{shown.filter((n) => n.folder === f).map((n) => (
            <li key={n.id}><Link to={`/knowledge/${n.id}`} className="grid gap-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6"><div><p className="text-sm font-medium hover:text-primary">{n.title}</p><p className="truncate text-xs text-fg-2">{plainExcerpt(n.body, 140)}</p></div><Meta>{fmtDate(n.updated)}</Meta></Link></li>
          ))}</ul>
        </section>
      ))}
    </div>
  )
}

export function PublicNote() {
  const { id } = useParams()
  const { notes, projects } = usePublic()
  const t = useT()
  const n = notes.find((x) => x.id === id)
  usePublicTitle(n?.title ?? t('Kiến thức', 'Notes'))
  if (!n) return <PublicNotFound what={t('Ghi chú không tồn tại hoặc chưa công khai.', 'This note does not exist or is not public.')} />
  const resolve = (slug: string) => { const x = notes.find((y) => y.id === slug); return x ? { to: `/knowledge/${x.id}`, title: x.title } : null }
  const headings = extractHeadings(n.body)
  const backlinks = notes.filter((x) => x.id !== n.id && x.body.includes(`[[${n.id}`))
  const ps = projects.filter((p) => n.projects.includes(p.id))
  return (
    <div className="flex gap-10">
      <article className="min-w-0 max-w-[760px] flex-1">
        <Link to="/knowledge" className="text-xs text-fg-3 hover:text-fg">← {t('Kiến thức', 'Notes')} / {n.folder}</Link>
        <h1 className="mt-2 text-2xl leading-tight font-semibold tracking-[-0.015em]">{n.title}</h1>
        <div className="mt-2 mb-6 flex flex-wrap items-center gap-2"><Meta>{t('cập nhật', 'updated')} {fmtDate(n.updated)}</Meta>{n.tags.map((t) => <Tag key={t}>#{t}</Tag>)}</div>
        <Markdown src={n.body} resolve={resolve} />
        {(backlinks.length > 0 || ps.length > 0) && (
          <div className="mt-8 grid gap-4 border-t border-line pt-4 text-sm sm:grid-cols-2">
            {backlinks.length > 0 && <div><p className="mb-1 text-2xs font-semibold text-fg-3">{t('Được nhắc tới trong', 'Mentioned in')}</p>{backlinks.map((b) => <Link key={b.id} to={`/knowledge/${b.id}`} className="block py-0.5 text-info hover:underline">{b.title}</Link>)}</div>}
            {ps.length > 0 && <div><p className="mb-1 text-2xs font-semibold text-fg-3">{t('Áp dụng trong dự án', 'Used in projects')}</p>{ps.map((p) => <Link key={p.id} to={`/projects/${p.id}`} className="block py-0.5 text-info hover:underline">{p.name}</Link>)}</div>}
          </div>
        )}
      </article>
      {headings.length > 1 && (
        <nav aria-label={t('Mục lục', 'Contents')} className="sticky top-20 hidden h-fit w-[180px] shrink-0 xl:block">
          <p className="mb-2 text-2xs font-semibold text-fg-3">{t('Trên trang này', 'On this page')}</p>
          {headings.map((h) => <button key={h.id} onClick={() => document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth' })} className="block py-1 text-left text-xs text-fg-2 hover:text-fg" style={{ paddingLeft: (h.level - 1) * 8 }}>{h.text}</button>)}
        </nav>
      )}
    </div>
  )
}

/* ---------------- Contact ---------------- */
export function PublicContact() {
  const t = useT()
  usePublicTitle(t('Liên hệ', 'Contact'))
  const links = useWS((s) => s.links)
  const email = links.find((l) => l.kind === 'email')
  const [copied, setCopied] = useState(false)
  return (
    <div className="max-w-[640px]">
      <H1>{t('Liên hệ', 'Contact')}</H1>
      {email && (
        <div className="mb-4 flex items-center gap-3 rounded-lg border border-line bg-surface p-4">
          <div className="flex-1"><p className="text-2xs text-fg-3">Email</p><p className="font-mono text-sm">{email.label}</p></div>
          <Button icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={async () => { try { await navigator.clipboard.writeText(email.label); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* blocked */ } }}>{copied ? t('Đã chép', 'Copied') : t('Chép', 'Copy')}</Button>
        </div>
      )}
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
        {links.filter((l) => l.kind !== 'email').map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-surface-2"><span className="w-24 text-fg-3">{l.kind === 'phone' ? t('Điện thoại', 'Phone') : l.kind === 'github' ? 'GitHub' : l.label}</span><span className="flex-1 truncate font-mono text-xs text-info">{l.url.replace(/^(tel:|mailto:)/, '')}</span><ExternalLink size={13} className="text-fg-3" /></a></li>)}
      </ul>
    </div>
  )
}

export function PublicNotFound({ what }: { what?: string }) {
  const t = useT()
  return <EmptyState title={t('Không tìm thấy', 'Not found')} body={what ?? t('Trang không tồn tại.', 'This page does not exist.')} action={<ButtonLink to="/">{t('Về tổng quan', 'Back to overview')}</ButtonLink>} />
}

/* ---------------- Login (demo) ---------------- */
export function Login() {
  const signIn = useUI((s) => s.signIn)
  const nav = useNavigate()
  const t = useT()
  useEffect(() => { document.title = `${t('Đăng nhập', 'Sign in')} · Workspace` }, [t])
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-4">
      <form onSubmit={(e) => { e.preventDefault(); signIn(); nav('/w') }} className="w-full max-w-[380px] rounded-xl border border-line bg-surface p-6" style={{ boxShadow: 'var(--shadow)' }}>
        <Logo />
        <h1 className="mt-6 text-xl font-semibold">{t('Đăng nhập workspace', 'Sign in to the workspace')}</h1>
        <p className="mt-1 text-sm text-fg-2">{t('Khu vực làm việc riêng. Xem hồ sơ công khai không cần đăng nhập.', 'Private workspace. The public profile needs no sign-in.')}</p>
        <div className="mt-5 grid gap-3">
          <Field label="Email"><Input type="email" autoComplete="username" /></Field>
          <Field label={t('Mật khẩu', 'Password')} hint={t('Bản demo: chưa có xác thực thật, bấm Đăng nhập để vào.', 'Demo: no real authentication yet, press Sign in to enter.')}><Input type="password" autoComplete="current-password" /></Field>
          <Button variant="primary" type="submit" icon={<Lock size={14} />}>{t('Đăng nhập', 'Sign in')}</Button>
        </div>
        <Badge tone="warn" className="mt-4">{t('Đăng nhập thật có ở v0.2.0', 'Real sign-in arrives in v0.2.0')}</Badge>
        <Link to="/" className="mt-4 block text-center text-xs text-fg-3 hover:text-fg">← {t('Về trang công khai', 'Back to the public profile')}</Link>
      </form>
    </div>
  )
}
