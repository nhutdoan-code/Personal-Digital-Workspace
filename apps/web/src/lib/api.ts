/** Thin client for the platform API (`services/api`). In dev, Vite proxies `/api` to localhost:8080. */
export type ServiceState = 'UP' | 'DOWN'
export type ServiceHealth = { name: string; status: ServiceState; detail?: string }
export type Health = { status: ServiceState; version: string; time: string; services: ServiceHealth[] }

export async function getHealth(signal?: AbortSignal): Promise<Health> {
  const r = await fetch('/api/health', { signal, headers: { Accept: 'application/json' } })
  if (!r.ok && r.status !== 503) throw new Error(`HTTP ${r.status}`)
  return (await r.json()) as Health
}

export const APP_VERSION: string = __APP_VERSION__

/* ---------- News (v0.1.3): /api/news → services/api → services/intel ---------- */
export type NewsItem = { id: string; title: string; url: string; summary: string; image: string | null; published: string; source: string; source_name: string; region: 'vn' | 'world'; lang: 'vi' | 'en'; topics: string[] }
export type NewsList = { total: number; items: NewsItem[]; errors: { feed: string; error: string }[]; indexed: number }
export type NewsSource = { id: string; name: string; region: 'vn' | 'world'; lang: string; homepage: string; topics: string[] }
export type NewsArticle = { url: string; title: string; author: string; published: string; image: string; source: string; source_name: string; lang: string; paragraphs: string[]; words: number }
export type NewsSummary = { url: string; lang: string; requested_lang?: string; mode: 'ai' | 'extractive'; model?: string; reason?: string; summary: string; key_points: string[] }

async function json<T>(r: Response): Promise<T> {
  if (!r.ok) {
    let detail = `HTTP ${r.status}`
    try { const b = await r.json(); if (b?.detail) detail = String(b.detail) } catch { /* not json */ }
    throw new Error(detail)
  }
  return (await r.json()) as T
}

export const news = {
  sources: (signal?: AbortSignal) => fetch('/api/news/sources', { signal }).then((r) => json<{ topics: string[]; sources: NewsSource[] }>(r)),
  list: (p: { q?: string; topic?: string; region?: string; source?: string; limit?: number; offset?: number; refresh?: boolean }, signal?: AbortSignal) => {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '' && v !== false) qs.set(k, String(v))
    return fetch(`/api/news?${qs}`, { signal }).then((r) => json<NewsList>(r))
  },
  article: (url: string, signal?: AbortSignal) => fetch(`/api/news/article?url=${encodeURIComponent(url)}`, { signal }).then((r) => json<NewsArticle>(r)),
  summarize: (url: string, lang: 'vi' | 'en') => fetch('/api/news/summarize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, lang }) }).then((r) => json<NewsSummary>(r)),
}
