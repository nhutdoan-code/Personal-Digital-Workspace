import type { CaseStudy, Cv, Project } from './types'
import type { Lang } from '@/i18n'

/** Project as shown in the given language: English overlay on top of the Vietnamese source. */
export function localizeProject(p: Project, lang: Lang): Project {
  if (lang !== 'en' || !p.en) return p
  const { caseStudy, ...text } = p.en
  const cs: CaseStudy = { ...p.caseStudy }
  for (const [k, v] of Object.entries(caseStudy ?? {})) if (v !== undefined && !(Array.isArray(v) && v.length === 0) && v !== '') (cs as Record<string, unknown>)[k] = v
  const out: Project = { ...p, caseStudy: cs }
  for (const [k, v] of Object.entries(text)) if (v) (out as Record<string, unknown>)[k] = v
  return out
}

export function localizeCv(cv: Cv, lang: Lang): Cv {
  if (lang !== 'en' || !cv.en) return cv
  const out: Cv = { ...cv }
  for (const [k, v] of Object.entries(cv.en)) if (v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)) (out as Record<string, unknown>)[k] = v
  return out
}
