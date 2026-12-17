import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { about, certifications, hero } from '@/data/profile'
import { docById } from '@/data/projectDocs'
import { profile } from '@/data/seed'
import { pick, useT } from '@/i18n'
import { Reveal, icons } from '@/components/public/fx'
import { Portrait } from '@/components/public/Portrait'
import { useContact } from '@/components/public/ContactDock'
import { usePubProjects, usePublicTitle } from './shared'

/**
 * v0.1.15 about page: one page you can take in at a glance, laid out like a magazine profile.
 * The left column (portrait, name, quick facts) stays in view while the right column reads on:
 * the lead, the story in two columns, principles, expertise, goals and credentials. No cards; the
 * structure comes from type, hairlines and numbering. Text is exactly data/profile.ts.
 */
export function PublicAbout() {
  const t = useT()
  usePublicTitle(t('Giới thiệu', 'About'))
  const projects = usePubProjects()
  const openContact = useContact((s) => s.setOpen)
  const nameOf = (id: string) => projects.find((p) => p.id === id)?.name ?? id

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      {/* ---------------- left: who */}
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <div className="grid gap-6 sm:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-1">
          <Portrait className="aspect-[4/5] h-auto min-h-0 w-full max-w-[380px] rounded-[22px]" />
          <div>
            <Reveal><p className="eyebrow">{t('Giới thiệu', 'About')}</p></Reveal>
            <Reveal delay={0.05}><h1 className="mt-2 text-[clamp(28px,3vw,38px)] leading-tight font-[650] tracking-[-0.03em] whitespace-nowrap">{profile.name}</h1></Reveal>
            <Reveal delay={0.1}><p className="mt-1 text-sm font-medium text-primary">{pick(hero.role)}</p><p className="font-mono text-xs text-fg-3">{pick(hero.focus)}</p></Reveal>
            <dl className="mt-6 grid gap-x-6 border-t border-line sm:grid-cols-2 lg:grid-cols-1">
              {about.facts.map((f, i) => { const I = icons[f.icon]; return (
                <Reveal key={f.label.vi} delay={0.12 + i * 0.04} className="flex gap-3 border-b border-line py-2.5">
                  <I size={15} className="mt-0.5 shrink-0 text-fg-3" />
                  <div className="min-w-0"><dt className="text-2xs text-fg-3">{pick(f.label)}</dt><dd className="text-sm">{pick(f.value)}</dd></div>
                </Reveal>
              ) })}
            </dl>
          </div>
        </div>
      </aside>

      {/* ---------------- right: the story */}
      <article className="min-w-0">
        <Reveal>
          <p className="max-w-[38ch] text-[clamp(21px,2.1vw,28px)] leading-[1.4] font-medium tracking-[-0.01em] text-fg">
            <span className="mr-1 font-serif text-[1.6em] leading-none text-primary">“</span>{pick(about.lead)}
          </p>
        </Reveal>
        <div className="mt-8 gap-10 text-[15.5px] leading-[1.75] text-fg-2 md:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
          {about.paragraphs.map((p, i) => (
            <Reveal key={i} delay={0.05 * i}><p className={i === 0 ? 'first-letter:float-left first-letter:mt-1 first-letter:mr-2 first-letter:font-serif first-letter:text-[3.4em] first-letter:leading-[0.8] first-letter:text-fg' : ''}>{pick(p)}</p></Reveal>
          ))}
        </div>

        <Part n="01" title={t('Nguyên tắc làm việc', 'Working principles')}>
          <ol className="grid gap-x-10 md:grid-cols-2">
            {about.principles.map((p, i) => {
              const doc = docById(p.proof)
              return (
                <Reveal as="li" key={p.proof} delay={(i % 2) * 0.06} className="group relative grid grid-cols-[52px_minmax(0,1fr)] gap-3 border-t border-line py-5">
                  <span className="principle-num font-mono text-3xl leading-none font-semibold" style={{ ['--acc' as string]: doc?.accent }}>{String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <p className="font-semibold">{pick(p.title)}</p>
                    <p className="mt-1 text-sm leading-relaxed text-fg-2">{pick(p.body)}</p>
                    <Link to={`/projects/${p.proof}`} className="mt-2 inline-flex items-center gap-1 text-xs font-medium hover:underline" style={{ color: doc?.accent }}>{t('Xem trong', 'See it in')} {nameOf(p.proof)}<ArrowUpRight size={12} /></Link>
                  </div>
                </Reveal>
              )
            })}
          </ol>
        </Part>

        <div className="grid gap-x-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <Part n="02" title={t('Lĩnh vực chuyên môn', 'Areas of expertise')}>
            <ul className="grid">
              {about.interests.map((x, i) => (
                <Reveal as="li" key={x.vi} delay={i * 0.03} className="group flex items-baseline gap-3 border-t border-line py-2.5 text-[15px]">
                  <span className="font-mono text-2xs text-fg-3">{String(i + 1).padStart(2, '0')}</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1">{pick(x)}</span>
                </Reveal>
              ))}
            </ul>
          </Part>
          <Part n="03" title={t('Mục tiêu nghề nghiệp', 'Career objectives')}>
            <ol className="relative grid gap-6 pl-7">
              <motion.span aria-hidden className="absolute top-2 bottom-2 left-[7px] w-px origin-top bg-gradient-to-b from-primary to-primary/10" initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 1.2 }} />
              {about.goals.map((g, i) => (
                <Reveal as="li" key={i} delay={0.15 + i * 0.12} className="relative">
                  <span className="absolute top-1 -left-7 grid size-[15px] place-items-center rounded-full border-2 border-primary bg-bg"><span className="size-1.5 rounded-full bg-primary" /></span>
                  <p className="font-mono text-2xs text-primary">{pick(g.when)}</p>
                  <p className="mt-1 text-[15px] leading-relaxed">{pick(g.what)}</p>
                </Reveal>
              ))}
            </ol>
          </Part>
        </div>

        <Part n="04" title={t('Chứng nhận', 'Credentials')}>
          <ul className="grid gap-x-10 md:grid-cols-2">
            {certifications.map((c, i) => (
              <Reveal as="li" key={c.title.vi} delay={i * 0.06} className="border-t border-line py-4">
                <p className="font-semibold">{pick(c.title)}</p>
                <p className="mt-0.5 font-mono text-2xs text-fg-3">{pick(c.issuer)}{c.when && ` · ${c.when.split('-').reverse().join('/')}`}</p>
                {c.detail && <p className="mt-2 text-sm leading-relaxed text-fg-2">{pick(c.detail)}</p>}
                {c.url && <a href={c.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-info hover:underline">{t('Xác minh chứng chỉ', 'Verify certificate')}<ArrowUpRight size={12} /></a>}
              </Reveal>
            ))}
          </ul>
        </Part>

        <Reveal className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
          <div><p className="text-xl font-semibold tracking-tight">{t('Muốn xem tôi làm việc thế nào?', 'Want to see how I work?')}</p><p className="mt-1 text-sm text-fg-2">{t('Mỗi dự án có tài liệu riêng: kiến trúc, dữ liệu, luồng nghiệp vụ, bảo mật.', 'Every project has its own docs: architecture, data, flows, security.')}</p></div>
          <div className="flex flex-wrap gap-2">
            <Link to="/projects" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-on-primary">{t('Xem dự án', 'View projects')}<ArrowRight size={15} /></Link>
            <button onClick={() => openContact(true)} className="inline-flex h-10 items-center rounded-full border border-line px-5 text-sm font-medium hover:border-line-strong">{t('Liên hệ', 'Get in touch')}</button>
          </div>
        </Reveal>
      </article>
    </div>
  )
}

function Part({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section className="mt-14">
      <Reveal className="mb-4 flex items-baseline gap-3">
        <span className="font-mono text-xs text-primary">{n}</span>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <span className="h-px flex-1 bg-line" />
      </Reveal>
      {children}
    </section>
  )
}
