import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, Bookmark, BookmarkCheck, ExternalLink, Languages, Loader2, NotebookPen, RefreshCw, Search, Sparkles, X } from 'lucide-react'
import { useWS } from '@/store/ws'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, EmptyState, IconButton, PageHeader, Select, Tabs, Textarea } from '@/components/ui'
import { news, type NewsArticle, type NewsItem, type NewsSource, type NewsSummary } from '@/lib/api'
import { fmtDateTime } from '@/lib/format'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'
import type { Article } from '@/data/types'

const topicLabel: Record<string, [string, string]> = {
  latest: ['Mới nhất', 'Latest'], politics: ['Thời sự', 'Politics'], world: ['Thế giới', 'World'], business: ['Kinh tế', 'Business'],
  tech: ['Công nghệ', 'Technology'], science: ['Khoa học', 'Science'], education: ['Giáo dục', 'Education'],
}

function useDebounced<T>(v: T, ms = 400) {
  const [d, setD] = useState(v)
  useEffect(() => { const h = setTimeout(() => setD(v), ms); return () => clearTimeout(h) }, [v, ms])
  return d
}

const toArticle = (x: NewsItem): Article => ({ id: x.id, source: x.source_name, region: x.region, title: x.title, published: x.published, category: x.topics[0] ?? '', summary: x.summary, url: x.url, read: true, saved: false, note: '' })

/** News from official Vietnamese and international outlets (signed-in workspace only). */
export default function News() {
  const t = useT()
  usePageTitle(t('Tin tức', 'News'))
  const { articles, upsertArticle, updateArticle, createNote, updateNote } = useWS()
  const nav = useNavigate()
  const [region, setRegion] = useState<'all' | 'vn' | 'world' | 'saved'>('all')
  const [topic, setTopic] = useState<string>('latest')
  const [source, setSource] = useState('')
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim())
  const [sources, setSources] = useState<NewsSource[]>([])
  const [items, setItems] = useState<NewsItem[]>([])
  const [meta, setMeta] = useState<{ total: number; errors: number; indexed: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [limit, setLimit] = useState(30)
  const [sel, setSel] = useState<NewsItem | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => { const c = new AbortController(); news.sources(c.signal).then((r) => setSources(r.sources)).catch(() => {}); return () => c.abort() }, [])
  useEffect(() => {
    if (region === 'saved') return
    const c = new AbortController()
    setLoading(true); setError(null)
    news.list({ q: dq, topic: dq ? undefined : topic, region: region === 'all' ? undefined : region, source: source || undefined, limit, refresh: tick > 0 }, c.signal)
      .then((r) => { setItems(r.items); setMeta({ total: r.total, errors: r.errors.length, indexed: r.indexed }) })
      .catch((e) => { if (e.name !== 'AbortError') setError(e.message) })
      .finally(() => setLoading(false))
    return () => c.abort()
  }, [dq, topic, region, source, limit, tick])

  const saved = articles.filter((a) => a.saved)
  const savedItems: NewsItem[] = useMemo(() => saved.map((a) => ({ id: a.id, title: a.title, url: a.url, summary: a.summary, image: null, published: a.published, source: a.source, source_name: a.source, region: a.region, lang: a.region === 'vn' ? 'vi' : 'en', topics: [a.category] })), [saved])
  const shown = region === 'saved' ? savedItems.filter((x) => !dq || (x.title + x.summary).toLowerCase().includes(dq.toLowerCase())) : items
  const isSaved = (id: string) => articles.some((a) => a.id === id && a.saved)
  const toggleSave = (x: NewsItem) => { const ex = articles.find((a) => a.id === x.id); if (ex) updateArticle(x.id, { saved: !ex.saved }); else upsertArticle({ ...toArticle(x), saved: true }) }
  const toGarden = (x: NewsItem, s?: NewsSummary | null) => {
    const id = createNote(x.title, 'Uncategorized')
    const note = articles.find((a) => a.id === x.id)?.note ?? ''
    updateNote(id, { tags: ['news', ...(x.topics[0] ? [x.topics[0]] : [])], body: `> [!note] ${t('Nguồn', 'Source')}\n> ${x.source_name} · ${fmtDateTime(x.published)} · [${t('bài gốc', 'original')}](${x.url})\n\n## ${t('Tóm tắt', 'Summary')}\n\n${s ? `${s.summary}\n\n${s.key_points.map((k) => `- ${k}`).join('\n')}` : x.summary}\n\n## ${t('Ghi chú của mình', 'My notes')}\n\n${note}` })
    nav(`/w/garden/${id}?edit=1`)
  }

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: t('Tin tức', 'News') }]} title={t('Tin tức', 'News')} impl="partial"
        implNote={t('RSS từ báo chính thống, đọc trong app, tóm tắt Việt/Anh. Chỉ mục lưu trong bộ nhớ dịch vụ Python (mất khi khởi động lại).', 'RSS from official outlets, in-app reading, Vietnamese/English summaries. The index lives in the Python service memory (lost on restart).')}
        meta={meta && <><span>{meta.total} {t('bài khớp bộ lọc', 'matching')}</span>{meta.indexed !== meta.total && <span>{meta.indexed} {t('bài trong chỉ mục', 'indexed')}</span>}{meta.errors > 0 && <span className="text-warn">{meta.errors} {t('nguồn lỗi', 'feeds failing')}</span>}</>}
        actions={<Button icon={<RefreshCw size={14} className={cn(loading && 'animate-spin')} />} onClick={() => setTick((x) => x + 1)} disabled={loading}>{t('Làm mới', 'Refresh')}</Button>}>
        <Tabs value={region} onChange={setRegion} tabs={[{ key: 'all', label: t('Tất cả', 'All') }, { key: 'vn', label: t('Việt Nam', 'Vietnam') }, { key: 'world', label: t('Quốc tế', 'International') }, { key: 'saved', label: t('Đọc sau', 'Saved'), count: saved.length }]} />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-6">
        <label className="relative min-w-[220px] flex-1 sm:max-w-[420px]">
          <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-fg-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tìm bài báo (không cần dấu): "chuyen doi so", "AI"…', 'Search articles: "semiconductor", "Vietnam economy"…')} aria-label={t('Tìm bài báo', 'Search articles')}
            className="h-9 w-full rounded-lg border border-line bg-surface pr-8 pl-9 text-sm outline-none focus:border-primary" />
          {q && <button onClick={() => setQ('')} aria-label={t('Xoá', 'Clear')} className="absolute top-1/2 right-2 -translate-y-1/2 text-fg-3 hover:text-fg"><X size={14} /></button>}
        </label>
        <Select value={source} onChange={(e) => setSource(e.target.value)} aria-label={t('Nguồn', 'Source')} className="w-auto">
          <option value="">{t('Mọi nguồn', 'All sources')}</option>
          {sources.filter((s) => region === 'all' || region === 'saved' || s.region === region).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
        <div className="scroll-x flex w-full gap-1 [scrollbar-width:none] lg:w-auto">
          {Object.entries(topicLabel).map(([k, [vi, en]]) => (
            <button key={k} onClick={() => { setTopic(k); setQ('') }} aria-pressed={!dq && topic === k}
              className={cn('h-8 shrink-0 rounded-full border px-3 text-xs', !dq && topic === k ? 'border-primary bg-primary text-on-primary' : 'border-line text-fg-2 hover:border-line-strong')}>{t(vi, en)}</button>
          ))}
        </div>
      </div>

      <div className="min-w-0 flex-1 p-4 sm:p-6">
        {error ? (
          <EmptyState icon={<AlertTriangle />} title={t('Chưa lấy được tin', 'Could not load news')}
            body={t(`Dịch vụ tin tức chưa chạy hoặc không ra được internet (${error}). Chạy cả stack bằng "docker compose up --build", rồi bấm Làm mới.`, `The news service is not running or has no internet access (${error}). Start the stack with "docker compose up --build", then press Refresh.`)}
            action={<Button onClick={() => setTick((x) => x + 1)} icon={<RefreshCw size={14} />}>{t('Thử lại', 'Try again')}</Button>} />
        ) : loading && items.length === 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-surface-2" />)}</div>
        ) : shown.length === 0 ? (
          <EmptyState title={region === 'saved' ? t('Chưa lưu bài nào', 'Nothing saved yet') : t('Không có bài phù hợp', 'No matching articles')} body={dq ? t('Tìm kiếm chạy trên các bài đã thu thập từ RSS. Thử từ khoá khác hoặc bấm Làm mới.', 'Search runs over articles collected from RSS. Try other words or press Refresh.') : undefined} />
        ) : (
          <>
            <motion.ul layout className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {shown.map((x, i) => (
                  <motion.li key={x.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, delay: Math.min(i, 12) * 0.02 }}
                    className={cn('group flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-line-strong', i === 0 && !dq && region !== 'saved' && cn('sm:col-span-2', x.image && 'xl:row-span-2'))}>
                    {x.image && <button onClick={() => setSel(x)} className={cn('block overflow-hidden bg-surface-2', i === 0 && !dq ? 'aspect-[16/8]' : 'aspect-[16/7]')}><img src={x.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /></button>}
                    <div className="flex flex-1 flex-col p-3.5">
                      <p className="flex items-center gap-2 text-2xs text-fg-3"><span className="font-medium text-fg-2">{x.source_name}</span><span className="font-mono">{fmtDateTime(x.published)}</span>{x.lang === 'en' && <Badge>EN</Badge>}</p>
                      <button onClick={() => setSel(x)} className={cn('mt-1.5 text-left leading-snug font-semibold hover:text-primary', i === 0 && !dq ? 'text-lg' : 'text-sm')}>{x.title}</button>
                      {x.summary && <p className={cn('mt-1.5 text-xs text-fg-2', i === 0 && !dq ? 'line-clamp-4' : 'line-clamp-2')}>{x.summary}</p>}
                      <div className="mt-auto flex items-center gap-1 pt-3">
                        <Button size="sm" onClick={() => setSel(x)}>{t('Đọc', 'Read')}</Button>
                        <IconButton label={isSaved(x.id) ? t('Bỏ lưu', 'Unsave') : t('Đọc sau', 'Save')} onClick={() => toggleSave(x)}>{isSaved(x.id) ? <BookmarkCheck size={15} className="text-primary" /> : <Bookmark size={15} />}</IconButton>
                        <a href={x.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-2xs text-fg-3 hover:text-info"><ExternalLink size={12} />{t('Bài gốc', 'Original')}</a>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
            {region !== 'saved' && meta && meta.total > items.length && <div className="mt-6 text-center"><Button onClick={() => setLimit((l) => l + 30)} disabled={loading}>{t('Xem thêm', 'Load more')} ({meta.total - items.length})</Button></div>}
          </>
        )}
      </div>

      <AnimatePresence>{sel && <Reader key={sel.id} item={sel} onClose={() => setSel(null)} saved={isSaved(sel.id)} onSave={() => toggleSave(sel)} toGarden={(s) => toGarden(sel, s)} />}</AnimatePresence>
    </div>
  )
}

function Reader({ item, onClose, saved, onSave, toGarden }: { item: NewsItem; onClose: () => void; saved: boolean; onSave: () => void; toGarden: (s: NewsSummary | null) => void }) {
  const t = useT()
  const { articles, upsertArticle, updateArticle } = useWS()
  const [art, setArt] = useState<NewsArticle | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [sum, setSum] = useState<NewsSummary | null>(null)
  const [sumLang, setSumLang] = useState<'vi' | 'en' | null>(null)
  const [sumErr, setSumErr] = useState<string | null>(null)
  const stored = articles.find((a) => a.id === item.id)

  useEffect(() => {
    const c = new AbortController()
    news.article(item.url, c.signal).then(setArt).catch((e) => { if (e.name !== 'AbortError') setErr(e.message) })
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => { c.abort(); window.removeEventListener('keydown', k) }
  }, [item.url, onClose])

  const summarize = async (lang: 'vi' | 'en') => {
    setSumLang(lang); setSum(null); setSumErr(null)
    try { setSum(await news.summarize(item.url, lang)) } catch (e) { setSumErr((e as Error).message) } finally { setSumLang(null) }
  }
  const setNote = (note: string) => { if (stored) updateArticle(item.id, { note }); else upsertArticle({ ...toArticle(item), note }) }

  return (
    <>
      <motion.div className="fixed inset-0 z-40 bg-black/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.aside role="dialog" aria-label={item.title} className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[760px] flex-col border-l border-line bg-surface"
        initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 36 }}>
        <div className="flex h-12 shrink-0 items-center gap-1 border-b border-line px-3">
          <span className="flex-1 truncate text-xs font-medium text-fg-2">{item.source_name}</span>
          <IconButton label={saved ? t('Bỏ lưu', 'Unsave') : t('Đọc sau', 'Save')} onClick={onSave}>{saved ? <BookmarkCheck size={15} className="text-primary" /> : <Bookmark size={15} />}</IconButton>
          <a href={item.url} target="_blank" rel="noreferrer" aria-label={t('Mở bài gốc', 'Open original')} className="grid size-8 place-items-center rounded-md text-fg-2 hover:bg-surface-2"><ExternalLink size={15} /></a>
          <IconButton label={t('Đóng', 'Close')} onClick={onClose}><X size={16} /></IconButton>
        </div>
        <div className="scroll-y min-h-0 flex-1">
          <div className="mx-auto max-w-[640px] px-5 py-6">
            <p className="font-mono text-2xs text-fg-3">{fmtDateTime(item.published)}{art?.author && ` · ${art.author}`}</p>
            <h2 className="mt-2 text-2xl leading-tight font-semibold tracking-tight">{art?.title || item.title}</h2>

            {/* Summary */}
            <section className="mt-5 rounded-xl border border-primary/30 bg-primary-soft/40 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold"><Sparkles size={13} className="text-primary" />{t('Tóm tắt', 'Summary')}</p>
                <div className="ml-auto flex gap-1">
                  {(['vi', 'en'] as const).map((l) => (
                    <Button key={l} size="sm" variant={sum?.requested_lang === l || (sum?.mode === 'ai' && sum.lang === l) ? 'primary' : 'secondary'} disabled={!!sumLang} onClick={() => summarize(l)}
                      icon={sumLang === l ? <Loader2 size={13} className="animate-spin" /> : <Languages size={13} />}>{l === 'vi' ? 'Tiếng Việt' : 'English'}</Button>
                  ))}
                </div>
              </div>
              <AnimatePresence mode="wait">
                {sum ? (
                  <motion.div key={sum.lang + sum.mode} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
                    <p className="text-sm leading-relaxed">{sum.summary}</p>
                    {sum.key_points.length > 0 && <ul className="mt-2 grid gap-1 text-sm text-fg-2">{sum.key_points.map((k) => <li key={k} className="flex gap-2"><span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />{k}</li>)}</ul>}
                    <p className="mt-3 text-2xs text-fg-3">
                      {sum.mode === 'ai' ? `${t('Tạo bởi', 'Generated by')} ${sum.model} · ${t('chỉ dựa trên nội dung bài', 'based only on the article')}`
                        : sum.reason === 'no_api_key' ? t('Tóm tắt rút trích (các câu tiêu biểu, giữ nguyên ngôn ngữ bài). Đặt GEMINI_API_KEY trong .env để có tóm tắt AI Việt / Anh.', 'Extractive summary (key sentences, in the article language). Set GEMINI_API_KEY in .env for AI summaries in Vietnamese / English.')
                        : t('AI tạm không dùng được, đang hiện tóm tắt rút trích.', 'AI is unavailable right now; showing an extractive summary.')}
                    </p>
                  </motion.div>
                ) : sumErr ? <p className="mt-3 text-xs text-danger">{sumErr}</p>
                  : <p className="mt-2 text-xs text-fg-2">{item.summary || t('Chọn ngôn ngữ để tóm tắt bài này.', 'Pick a language to summarise this article.')}</p>}
              </AnimatePresence>
            </section>

            {/* Body */}
            {err ? (
              <div className="mt-6 rounded-xl border border-warn/40 bg-warn-soft p-4 text-sm">{t('Không đọc được nội dung bài trong app', 'Could not read the article in-app')} ({err}). <a href={item.url} target="_blank" rel="noreferrer" className="text-info underline">{t('Mở bài gốc', 'Open the original')}</a>.</div>
            ) : !art ? (
              <div className="mt-6 grid gap-2">{Array.from({ length: 7 }, (_, i) => <div key={i} className="h-4 animate-pulse rounded bg-surface-2" style={{ width: `${70 + ((i * 37) % 30)}%` }} />)}</div>
            ) : (
              <article className="mt-6">
                {(art.image || item.image) && <img src={art.image || item.image!} alt="" referrerPolicy="no-referrer" className="mb-5 w-full rounded-xl border border-line object-cover" />}
                <div className="grid gap-4 text-[15.5px] leading-[1.75] text-fg">{art.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
                <p className="mt-6 border-t border-line pt-3 text-2xs text-fg-3">{t('Nội dung thuộc về', 'Content belongs to')} {art.source_name}. <a href={item.url} target="_blank" rel="noreferrer" className="text-info hover:underline">{t('Đọc trên trang gốc', 'Read on the original site')}</a> · {art.words} {t('từ', 'words')}</p>
              </article>
            )}

            <section className="mt-6">
              <label className="mb-1 block text-2xs font-semibold text-fg-3" htmlFor={`note-${item.id}`}>{t('Ghi chú của mình', 'My notes')}</label>
              <Textarea id={`note-${item.id}`} rows={4} value={stored?.note ?? ''} onChange={(e) => setNote(e.target.value)} placeholder={t('Nhận xét, điểm cần kiểm chứng…', 'Thoughts, things to verify…')} />
            </section>
          </div>
        </div>
        <div className="flex shrink-0 gap-2 border-t border-line p-3">
          <Button variant="primary" className="flex-1" icon={<NotebookPen size={14} />} onClick={() => toGarden(sum)}>{t('Lưu vào Garden', 'Save to Garden')}</Button>
        </div>
      </motion.aside>
    </>
  )
}
