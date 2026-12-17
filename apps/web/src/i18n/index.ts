import { useCallback } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { safeStorage } from '@/lib/storage'

/** UI language. Vietnamese is the source language; English is a translation layer. */
export type Lang = 'vi' | 'en'
/** A bilingual string for static content (profile, nav labels). */
export type Loc = { vi: string; en: string }

type LangState = { lang: Lang; setLang: (l: Lang) => void; toggleLang: () => void }

export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: 'vi',
      setLang: (lang) => set({ lang }),
      toggleLang: () => set((s) => ({ lang: s.lang === 'vi' ? 'en' : 'vi' })),
    }),
    { name: 'pdw-lang', storage: safeStorage },
  ),
)

/** Current language outside React (formatters). Components re-render on change because App keys on `lang`. */
export const getLang = (): Lang => useLang.getState().lang
export const locale = () => (getLang() === 'en' ? 'en-GB' : 'vi-VN')

/** `t('Dự án', 'Projects')`: inline pairs keep each translation next to the text it translates. */
export function useT() {
  const lang = useLang((s) => s.lang)
  // stable per language, so it can sit in effect and callback dependencies
  return useCallback((vi: string, en: string) => (lang === 'en' ? en : vi), [lang])
}

/** Pick one side of a bilingual value; empty English falls back to Vietnamese. */
export const pick = (l: Loc, lang: Lang = getLang()) => (lang === 'en' && l.en ? l.en : l.vi)
