import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { motion, useScroll, useSpring } from 'motion/react'
import { ArrowLeft, ArrowUpRight, ChevronRight, ExternalLink } from 'lucide-react'
import { pick, useT } from '@/i18n'
import { ArchDiagram } from '@/components/ArchDiagram'
import { BrandIcon } from '@/components/BrandIcon'
import { ProjectStatusBadge, EmptyState, ButtonLink } from '@/components/ui'
import { Chip, Reveal, Tile, stagger } from '@/components/public/fx'
import { fmtDate } from '@/lib/format'
import { cn } from '@/lib/cn'
import { usePubProjects, usePublicTitle, type PubProject } from './shared'
import { ProjectScene } from '@/components/public/scenes'
import { ProjectStage } from '@/components/public/stages'
import { ApiExplorer, DataBubbles, FlipCards, FlowPlayer, FolderTree, LayerStack, RolePrism, StateCycle } from '@/components/public/diagrams'

const platformOf = (p: PubProject) => {
  const s = (p.doc?.platform.en ?? '').toLowerCase()
  return s.startsWith('mobile') ? 'mobile' : s.startsWith('3d') ? 'game' : s.startsWith('desktop') ? 'desktop' : 'web'
}

/* ================================================================ list */
/**
 * v0.1.15: every project is a full-screen picture (components/public/stages.tsx). Scroll down to
 * travel from one to the next; the index on the right jumps straight to one.
 */
export function PublicProjects() {
  const t = useT()
  usePublicTitle(t('Dự án', 'Projects'))
  const projects = usePubProjects()
  const [f, setF] = useState<'all' | 'web' | 'mobile' | 'game' | 'desktop'>('all')
  const shown = projects.filter((p) => (f === 'all' || platformOf(p) === f) && p.doc)
  const filters = ([['all', t('Tất cả', 'All')], ['web', 'Web'], ['mobile', 'Mobile'], ['game', t('Game 3D', '3D game')], ['desktop', 'Desktop']] as const)
    .filter(([k]) => k === 'all' || projects.some((p) => platformOf(p) === k))
  const [active, setActive] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id.slice(2))), { rootMargin: '-45% 0px -45% 0px' })
    shown.forEach((p) => { const el = document.getElementById(`p-${p.id}`); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [shown.map((p) => p.id).join()])

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6">
        <div className="max-w-[62ch]">
          <p className="eyebrow">{t('Dự án', 'Projects')} · {projects.length}</p>
          <h1 className="pub-h1 mt-2">{t('Sản phẩm tôi đã xây, kèm tài liệu bên trong', 'What I have built, with the inside documented')}</h1>
          <p className="mt-2 text-fg-2">{t('Mỗi dự án là một bộ tài liệu ngắn: kiến trúc, cấu trúc mã nguồn, mô hình dữ liệu, luồng nghiệp vụ, API và các quyết định kỹ thuật.', 'Each project is a short documentation set: architecture, code structure, data model, business flows, APIs and technical decisions.')}</p>
        </div>
        <div role="tablist" aria-label={t('Lọc theo nền tảng', 'Filter by platform')} className="flex flex-wrap gap-1">
          {filters.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)} className={cn('relative h-8 rounded-full px-3.5 text-sm font-medium transition-colors', f === k ? 'text-on-primary' : 'text-fg-2 hover:text-fg')}>
              {f === k && <motion.span layoutId="proj-filter" className="absolute inset-0 -z-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
      </header>
      {shown.length === 0 ? <EmptyState title={t('Không có dự án', 'No projects')} /> : shown.map((p, i) => <ProjectStage key={p.id} p={p} idx={i} total={shown.length} />)}
      <nav aria-label={t('Các dự án', 'Projects')} className="fixed top-1/2 right-4 z-20 hidden -translate-y-1/2 xl:block">
        <ol className="grid gap-2 text-right">
          {shown.map((p) => (
            <li key={p.id}>
              <button onClick={() => document.getElementById(`p-${p.id}`)?.scrollIntoView({ behavior: 'smooth' })} className={cn('group inline-flex items-center gap-2 text-xs transition-colors', active === p.id ? 'text-fg' : 'text-fg-3 hover:text-fg')}>
                <span className="opacity-0 transition-opacity group-hover:opacity-100">{p.name}</span>
                <span className="h-px transition-all" style={{ width: active === p.id ? 28 : 12, background: active === p.id ? p.doc?.accent : 'var(--line-strong)' }} />
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  )
}

/* ================================================================ doc page */
export function PublicProject() {
  const { id } = useParams()
  const t = useT()
  const projects = usePubProjects()
  const p = projects.find((x) => x.id === id)
  const d = p?.doc
  usePublicTitle(p?.name ?? t('Dự án', 'Project'))
  const { scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30 })

  const sections = useMemo(() => !d ? [] : ([
    ['overview', t('Tổng quan', 'Overview'), true],
    ['context', t('Bối cảnh & vai trò', 'Context & role'), true],
    ['architecture', t('Kiến trúc', 'Architecture'), d.layers.length > 0],
    ['structure', t('Cấu trúc mã nguồn', 'Code structure'), !!d.structure],
    ['modules', t('Chức năng theo vai trò', 'Features by role'), d.modules.length > 0],
    ['data', t('Mô hình dữ liệu', 'Data model'), !!d.data],
    ['flows', t('Luồng nghiệp vụ', 'Key flows'), !!d.flows?.length],
    ['states', t('Vòng đời trạng thái', 'State lifecycles'), !!d.states?.length],
    ['api', 'API', !!d.api?.length],
    ['security', t('Bảo mật', 'Security'), !!d.security?.length],
    ['quality', t('Chất lượng & vận hành', 'Quality & operations'), !!d.quality?.length],
    ['decisions', t('Quyết định kỹ thuật', 'Technical decisions'), !!d.decisions?.length || !!d.challenges?.length],
    ['next', t('Hướng phát triển', 'Next steps'), !!d.next?.length],
  ] as [string, string, boolean][]).filter((s) => s[2]), [d, t])

  const [active, setActive] = useState('overview')
  useEffect(() => {
    const els = sections.map(([k]) => document.getElementById(k)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setActive(v.target.id) }, { rootMargin: '-20% 0px -70% 0px' })
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [sections])

  if (!p || !d) return <EmptyState title={t('Không tìm thấy', 'Not found')} body={t('Dự án không tồn tại hoặc chưa công khai.', 'This project does not exist or is not public.')} action={<ButtonLink to="/projects">{t('Về danh sách dự án', 'Back to projects')}</ButtonLink>} />
  const idx = projects.findIndex((x) => x.id === p.id)
  const next = projects[(idx + 1) % projects.length]

  return (
    <div>
      <motion.div className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left" style={{ scaleX: progress, background: d.accent }} />
      <Link to="/projects" className="inline-flex items-center gap-1 text-xs text-fg-3 hover:text-fg"><ArrowLeft size={13} />{t('Tất cả dự án', 'All projects')}</Link>

      {/* Header */}
      <header className="mt-4 grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Reveal className="flex flex-wrap items-center gap-2"><ProjectStatusBadge s={p.status} /><span className="text-xs text-fg-3">{pick(d.platform)}</span></Reveal>
          <Reveal delay={0.05}><h1 className="pub-h1 mt-3">{p.name}</h1></Reveal>
          <Reveal delay={0.1}><p className="mt-3 max-w-[62ch] text-lg text-fg-2">{pick(d.tagline)}</p></Reveal>
          <Reveal delay={0.15} className="mt-5 flex flex-wrap gap-2">
            {p.demo && <a href={p.demo} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium text-white" style={{ background: d.accent }}><ExternalLink size={14} />{t('Mở bản chạy thật', 'Open live site')}</a>}
            {p.repo && <a href={p.repo} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3.5 text-sm font-medium hover:border-line-strong"><BrandIcon kind="github" size={14} />Repository</a>}
          </Reveal>
        </div>
        <Reveal delay={0.1}><ProjectScene doc={d} className="h-[260px] rounded-3xl border border-line sm:h-[300px]" /></Reveal>
      </header>

      {/* Metrics */}
      <motion.div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4" variants={stagger} initial="hidden" animate="show">
        {d.metrics.map((m) => <Tile key={m.label.vi} className="holo p-4"><p className="font-mono text-2xl font-semibold tracking-tight" style={{ color: d.accent }}>{m.value}</p><p className="mt-1 text-xs text-fg-2">{pick(m.label)}</p></Tile>)}
      </motion.div>

      <div className="mt-10 flex gap-10">
        {/* TOC */}
        <nav aria-label={t('Mục lục', 'Contents')} className="sticky top-24 hidden h-fit w-[200px] shrink-0 lg:block">
          <p className="eyebrow mb-3">{t('Trong tài liệu này', 'In this document')}</p>
          <ul className="relative grid border-l border-line">
            {sections.map(([k, label]) => (
              <li key={k} className="relative">
                {active === k && <motion.span layoutId="toc-ind" className="absolute top-0 bottom-0 -left-px w-0.5" style={{ background: d.accent }} transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <a href={`#${k}`} onClick={(e) => { e.preventDefault(); document.getElementById(k)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
                  className={cn('block py-1.5 pl-4 text-sm transition-colors', active === k ? 'font-medium text-fg' : 'text-fg-3 hover:text-fg')}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <article className="min-w-0 flex-1 [&>section]:scroll-mt-24 [&>section+section]:mt-14">
          <Section id="overview" title={t('Tổng quan', 'Overview')}>
            <ul className="grid gap-2 sm:grid-cols-2">
              {d.highlights.map((h, i) => <Reveal as="li" key={h.vi} delay={i * 0.05} className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-sm"><span className="mt-1 size-2 shrink-0 rounded-full" style={{ background: d.accent }} />{pick(h)}</Reveal>)}
            </ul>
            <div className="mt-4 flex flex-wrap gap-1.5">{p.stack.map((s) => <Chip key={s}>{s}</Chip>)}</div>
          </Section>

          <Section id="context" title={t('Bối cảnh & vai trò', 'Context & role')}>
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
              <p className="text-[15px] leading-relaxed text-fg-2">{pick(d.context)}</p>
              <dl className="grid content-start gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
                <div><dt className="text-2xs text-fg-3">{t('Thời gian', 'Period')}</dt><dd className="font-mono text-xs">{p.start ? `${fmtDate(p.start)} → ${p.status === 'active' ? t('nay', 'now') : fmtDate(p.updated)}` : fmtDate(p.updated)}</dd></div>
                {d.roleItems && <div><dt className="text-2xs text-fg-3">{t('Phần tôi đảm nhận', 'My part')}</dt><dd><ul className="mt-1 grid gap-1">{d.roleItems.map((r) => <li key={r.vi} className="flex gap-2 text-xs"><ChevronRight size={12} className="mt-0.5 shrink-0" style={{ color: d.accent }} />{pick(r)}</li>)}</ul></dd></div>}
              </dl>
            </div>
          </Section>

          <Section id="architecture" title={t('Kiến trúc', 'Architecture')} sub={t('Các tầng từ người dùng tới dữ liệu.', 'The layers from the user down to the data.')}>
            {p.diagram && <Reveal className="mb-5 overflow-hidden rounded-xl border border-line bg-surface p-3"><ArchDiagram id={p.diagram} /></Reveal>}
            <LayerStack layers={d.layers} accent={d.accent} />
          </Section>

          {d.structure && <Section id="structure" title={t('Cấu trúc mã nguồn', 'Code structure')} sub={t('Cây thư mục rút gọn; mã nguồn không công khai ở đây.', 'A trimmed folder tree; the code itself is not published here.')}><FolderTree src={d.structure} accent={d.accent} /></Section>}

          <Section id="modules" title={t('Chức năng theo vai trò', 'Features by role')} sub={d.modules.length > 1 ? t('Mỗi mặt của khối là một vai trò; chọn vai trò để xoay khối.', 'Each face of the prism is one role; pick a role to turn it.') : undefined}>
            <RolePrism modules={d.modules} accent={d.accent} />
          </Section>

          {d.data && (
            <Section id="data" title={t('Mô hình dữ liệu', 'Data model')} sub={d.data.note && pick(d.data.note)}>
              <DataBubbles groups={d.data.groups} accent={d.accent} />
            </Section>
          )}

          {d.flows && (
            <Section id="flows" title={t('Luồng nghiệp vụ', 'Key flows')}>
              <div className="grid gap-4">{d.flows.map((f) => <FlowPlayer key={f.title.vi} title={f.title} steps={f.steps} accent={d.accent} />)}</div>
            </Section>
          )}

          {d.states && (
            <Section id="states" title={t('Vòng đời trạng thái', 'State lifecycles')}>
              <div className="grid gap-4">{d.states.map((x) => <StateCycle key={x.title.vi} title={x.title} states={x.states} note={x.note} accent={d.accent} />)}</div>
            </Section>
          )}

          {d.api && (
            <Section id="api" title="API" sub={t('Các endpoint tiêu biểu, nhóm theo vai trò.', 'Representative endpoints, grouped by role.')}>
              <ApiExplorer api={d.api} accent={d.accent} />
            </Section>
          )}

          {d.security && <Section id="security" title={t('Bảo mật', 'Security')}><Bullets items={d.security} accent={d.accent} /></Section>}
          {d.quality && <Section id="quality" title={t('Chất lượng & vận hành', 'Quality & operations')}><Bullets items={d.quality} accent={d.accent} /></Section>}

          {(d.decisions || d.challenges) && (
            <Section id="decisions" title={t('Quyết định kỹ thuật', 'Technical decisions')} sub={t('Nhấn vào thẻ để lật xem lý do hoặc cách giải quyết.', 'Click a card to flip it for the reason or the solution.')}>
              <div className="grid gap-6">
                {d.decisions && <FlipCards items={d.decisions.map((x) => ({ a: x.d, b: x.why }))} accent={d.accent} front={t('Quyết định', 'Decision')} back={t('Vì sao', 'Why')} />}
                {d.challenges && <FlipCards items={d.challenges.map((x) => ({ a: x.c, b: x.s }))} accent={d.accent} front={t('Thách thức', 'Challenge')} back={t('Giải pháp', 'Solution')} />}
              </div>
            </Section>
          )}

          {d.next && <Section id="next" title={t('Hướng phát triển', 'Next steps')}><Bullets items={d.next} accent={d.accent} /></Section>}

          {next && next.id !== p.id && next.doc && (
            <Reveal className="mt-16">
              <Link to={`/projects/${next.id}`} className="tile tile-link group flex items-center gap-4 p-5">
                <div className="min-w-0 flex-1"><p className="eyebrow">{t('Dự án tiếp theo', 'Next project')}</p><p className="mt-1 text-lg font-semibold">{next.name}</p><p className="truncate text-sm text-fg-2">{pick(next.doc.tagline)}</p></div>
                <ArrowUpRight className="shrink-0 text-fg-3 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-primary" />
              </Link>
            </Reveal>
          )}
        </article>
      </div>
    </div>
  )
}

function Section({ id, title, sub, children }: { id: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={id}>
      <Reveal><h2 className="pub-h2">{title}</h2>{sub && <p className="mt-1.5 text-sm text-fg-2">{sub}</p>}</Reveal>
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Bullets({ items, accent }: { items: { vi: string; en: string }[]; accent: string }) {
  return (
    <ul className="grid gap-2 md:grid-cols-2">
      {items.map((x, i) => <Reveal as="li" key={x.vi} delay={i * 0.04} className="flex gap-3 rounded-xl border border-line bg-surface p-3.5 text-sm text-fg-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full" style={{ background: accent }} />{pick(x)}</Reveal>)}
    </ul>
  )
}
