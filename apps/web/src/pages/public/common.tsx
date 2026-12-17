import { useEffect } from 'react'
import { Navigate } from 'react-router'
import { useWS } from '@/store/ws'
import { useLang, useT } from '@/i18n'
import { localizeCv } from '@/data/localize'
import { ButtonLink, EmptyState } from '@/components/ui'
import { useContact } from '@/components/public/ContactDock'

export const usePublicCv = () => { const cv = useWS((s) => s.cv); const lang = useLang((s) => s.lang); return localizeCv(cv, lang) }

/** Old /contact links: go to the overview and open the floating contact widget. */
export function ContactRedirect() {
  const setOpen = useContact((s) => s.setOpen)
  useEffect(() => { setOpen(true) }, [setOpen])
  return <Navigate to="/" replace />
}

export function PublicNotFound({ what }: { what?: string }) {
  const t = useT()
  return <EmptyState title={t('Không tìm thấy', 'Not found')} body={what ?? t('Trang không tồn tại.', 'This page does not exist.')} action={<ButtonLink to="/">{t('Về tổng quan', 'Back to overview')}</ButtonLink>} />
}

