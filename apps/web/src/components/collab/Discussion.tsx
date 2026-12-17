import { useCallback, useEffect, useState } from 'react'
import { MessageSquare, Send, Trash2 } from 'lucide-react'
import { Button, EmptyState, IconButton, Textarea } from '@/components/ui'
import { projectsApi, type Comment } from '@/lib/projects'
import type { Task } from '@/data/types'
import { fmtDateTime } from '@/lib/format'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

/**
 * Project discussion (v0.3.0), shared by the owner's project page and the collaborator space.
 * `me` is the actor id ("owner" or "collab:<id>"); the server decides who may delete what.
 */
export function Discussion({ projectId, me, tasks }: { projectId: string; me: string; tasks: Task[] }) {
  const t = useT()
  const [items, setItems] = useState<Comment[] | null>(null)
  const [body, setBody] = useState('')
  const [taskId, setTaskId] = useState('')
  const [filter, setFilter] = useState<string>('all')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(() => projectsApi.comments(projectId).then(setItems, (e) => setErr(String(e.message))), [projectId])
  useEffect(() => { void load(); const id = setInterval(load, 30_000); return () => clearInterval(id) }, [load])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!body.trim() || busy) return
    setBusy(true)
    setErr('')
    try {
      const c = await projectsApi.comment(projectId, body.trim(), taskId || null)
      setItems((x) => [c, ...(x ?? [])])
      setBody('')
    } catch (e) { setErr(t('Không gửi được bình luận.', 'Could not post the comment.') + ` (${(e as Error).message})`) }
    setBusy(false)
  }
  const remove = async (c: Comment) => {
    try { await projectsApi.removeComment(projectId, c.id); setItems((x) => x?.filter((y) => y.id !== c.id) ?? null) }
    catch (e) { setErr(String((e as Error).message)) }
  }
  const taskTitle = (id: string | null) => (id ? tasks.find((x) => x.id === id)?.title : undefined)

  const shown = items?.filter((c) => filter === 'all' || (filter === 'general' ? !c.taskId : c.taskId === filter))
  const count = (f: string) => items?.filter((c) => (f === 'general' ? !c.taskId : c.taskId === f)).length ?? 0
  const pickFilter = (f: string) => { setFilter(f); if (f !== 'all') setTaskId(f === 'general' ? '' : f) }
  const filters: [string, string, number][] = [
    ['all', t('Tất cả', 'All'), items?.length ?? 0],
    ['general', t('Chung cho project', 'Whole project'), count('general')],
    ...tasks.map((x): [string, string, number] => [x.id, x.title, count(x.id)]),
  ]

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <nav aria-label={t('Lọc theo task', 'Filter by task')} className="min-w-0 rounded-lg border border-line bg-surface p-1.5 lg:sticky lg:top-4 lg:p-2">
        <p className="hidden px-2 py-1 text-2xs font-medium text-fg-3 lg:block">{t('Chủ đề', 'Topics')}</p>
        <ul className="scroll-x flex gap-1 lg:grid lg:gap-0.5">
          {filters.map(([k, label, n]) => (
            <li key={k} className="shrink-0 lg:shrink"><button type="button" onClick={() => pickFilter(k)} aria-pressed={filter === k}
              className={cn('flex min-h-8 w-full items-center gap-2 whitespace-nowrap rounded-md px-2 py-1 text-left text-sm lg:whitespace-normal', filter === k ? 'bg-primary-soft text-primary' : 'text-fg-2 hover:bg-surface-2')}>
              <span className="min-w-0 max-w-[220px] flex-1 truncate lg:max-w-none">{k !== 'all' && k !== 'general' ? '#' : ''}{label}</span><span className="font-mono text-2xs text-fg-3">{n}</span>
            </button></li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
      <form onSubmit={send} className="rounded-lg border border-line bg-surface p-3">
        <label htmlFor="comment-body" className="sr-only">{t('Bình luận', 'Comment')}</label>
        <Textarea id="comment-body" rows={3} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder={t('Viết cập nhật, câu hỏi hoặc góp ý…', 'Write an update, a question or feedback…')}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(e) }} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <select value={taskId} onChange={(e) => setTaskId(e.target.value)} aria-label={t('Gắn với task', 'About a task')}
            className="h-8 max-w-[320px] rounded-md border border-line bg-surface-2 px-2 text-xs text-fg-2">
            <option value="">{t('Chung cho project', 'Whole project')}</option>
            {tasks.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
          </select>
          <span className="ml-auto font-mono text-2xs text-fg-3">{body.length}/4000</span>
          <Button type="submit" variant="primary" size="sm" icon={<Send size={13} />} disabled={!body.trim() || busy}>{t('Gửi', 'Post')}</Button>
        </div>
      </form>
      {err && <p role="alert" className="mt-2 text-xs text-danger">{err}</p>}
      {shown && shown.length === 0 && <div className="mt-3 rounded-lg border border-line bg-surface"><EmptyState icon={<MessageSquare size={26} />} title={t('Chưa có bình luận', 'No comments yet')} /></div>}
      <ol className="mt-3 space-y-2">
        {shown?.map((c) => (
          <li key={c.id} className={cn('group rounded-lg border bg-surface p-3', c.author === me ? 'border-primary/30' : 'border-line')}>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-fg">{c.authorName}</span>
              {c.author === 'owner' && <span className="rounded bg-primary-soft px-1 text-2xs text-primary">{t('chủ', 'owner')}</span>}
              <span className="font-mono text-2xs text-fg-3">{fmtDateTime(c.createdAt)}</span>
              {taskTitle(c.taskId) && <span className="truncate rounded bg-surface-2 px-1.5 text-2xs text-fg-2">#{taskTitle(c.taskId)}</span>}
              {(me === 'owner' || c.author === me) && (
                <IconButton label={t('Xoá bình luận', 'Delete comment')} className="ml-auto size-6 opacity-0 group-hover:opacity-100 focus:opacity-100" onClick={() => remove(c)}><Trash2 size={12} /></IconButton>
              )}
            </div>
            <p className="mt-1.5 text-sm whitespace-pre-wrap break-words">{c.body}</p>
          </li>
        ))}
      </ol>
      </div>
    </div>
  )
}
