import { motion } from 'motion/react'
import { ArrowUpRight, Award, BadgeCheck, GraduationCap } from 'lucide-react'
import { certifications, timeline, yearNotes } from '@/data/profile'
import { usePublicCv } from './common'
import { pick, useT } from '@/i18n'
import { Reveal, SectionTitle, Tile, stagger } from '@/components/public/fx'
import { Helix } from '@/components/public/Helix'
import { usePublicTitle } from './shared'

/** Experience & education as a zoomable timeline instead of year-by-year rows. */
export function PublicJourney() {
  const t = useT()
  usePublicTitle(t('Học vấn & Kinh nghiệm', 'Education & Experience'))
  const cv = usePublicCv()
  const edu = cv.education[0]
  return (
    <div className="grid gap-14">
      <header className="max-w-[72ch]">
        <Reveal><p className="eyebrow">{t('Học vấn · Dự án · Chứng chỉ', 'Education · Projects · Certificates')}</p></Reveal>
        <Reveal delay={0.05}><h1 className="pub-h1 mt-3">{t('Học vấn & Kinh nghiệm', 'Education & Experience')}</h1></Reveal>
        <Reveal delay={0.1}><p className="mt-3 text-md text-fg-2">{t('Mọi mốc học tập và dự án trên một chuỗi xoắn: thời gian chạy từ trên xuống, mỗi mốc là một nút trên chuỗi, thông tin lơ lửng hai bên. Chọn "Theo thời gian" để khoảng cách đúng với số tháng.', 'Every study and project milestone on one helix: time runs downwards, each milestone is a base on the strand, details float on both sides. Choose "True to time" for spacing in months.')}</p></Reveal>
      </header>

      <Helix events={timeline} yearNotes={yearNotes} />

      <section>
        <SectionTitle eyebrow={t('Học vấn & ghi nhận', 'Education & recognition')} title={t('Chi tiết', 'Details')} />
        <motion.div className="grid gap-3 md:grid-cols-3" variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true }}>
          {edu && (
            <Tile className="flex flex-col gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-info-soft text-info"><GraduationCap size={19} /></span>
              <p className="font-semibold">{edu.degree}</p>
              <p className="text-sm text-fg-2">{edu.school}</p>
              <p className="mt-auto font-mono text-xs text-fg-3">{edu.years}</p>
            </Tile>
          )}
          <Tile className="flex flex-col gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-warn-soft text-warn"><Award size={19} /></span>
            <p className="font-semibold">{t('Học bổng khuyến khích học tập', 'Academic merit scholarship')}</p>
            <p className="text-sm text-fg-2">{t('Học kỳ II năm học 2025 – 2026, mức 30%.', 'Semester II, 2025 – 2026 academic year, 30% level.')}</p>
            <p className="mt-auto font-mono text-xs text-fg-3">~06/2026</p>
          </Tile>
          {certifications.map((c) => (
            <Tile key={c.title.vi} className="flex flex-col gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-primary-soft text-primary"><BadgeCheck size={19} /></span>
              <p className="font-semibold">{pick(c.title)}</p>
              <p className="text-sm text-fg-2">{pick(c.issuer)}</p>
              <div className="mt-auto flex items-center justify-between">
                <span className="font-mono text-xs text-fg-3">{c.when ? c.when.split('-').reverse().join('/') : ''}</span>
                {c.url && <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-info hover:underline">{t('Xác minh', 'Verify')}<ArrowUpRight size={12} /></a>}
              </div>
            </Tile>
          ))}
        </motion.div>
      </section>
    </div>
  )
}
