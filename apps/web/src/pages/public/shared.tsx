import { useEffect } from 'react'
import { usePublic } from '@/store/ws'
import { docById, type ProjectDoc } from '@/data/projectDocs'
import { profile } from '@/data/seed'
import type { Project } from '@/data/types'

export const usePublicTitle = (t: string) => useEffect(() => { document.title = `${t} · ${profile.name}` }, [t])

export type PubProject = Project & { doc?: ProjectDoc }

/** Public projects joined with their documentation, in a stable showcase order. */
const order = ['zenith-books', 'phonenest', 'commerce-platform-mobile', 'lucent', 'personal-workspace', 'quan-ly-ban-ve-tau']
export function usePubProjects(): PubProject[] {
  const { projects } = usePublic()
  return projects
    .map((p) => ({ ...p, doc: docById(p.id) }))
    .sort((a, b) => (order.indexOf(a.id) + 99) % 99 - (order.indexOf(b.id) + 99) % 99)
}
