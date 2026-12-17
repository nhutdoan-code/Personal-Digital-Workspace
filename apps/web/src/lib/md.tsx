import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Mermaid } from '@/components/Mermaid'

/**
 * Small, dependency-free Markdown renderer producing React nodes (no innerHTML, so content is never markup).
 * Supports: headings, paragraphs, lists, fenced code with highlighting, quotes, callouts (> [!note]),
 * tables, hr, inline code, bold, italic, links, [[wikilinks]] between notes, and ```mermaid diagrams.
 */

export type Heading = { level: number; text: string; id: string }

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export function extractHeadings(src: string): Heading[] {
  const out: Heading[] = []
  let inCode = false
  for (const line of src.split('\n')) {
    if (line.startsWith('```')) inCode = !inCode
    const m = !inCode && /^(#{1,3})\s+(.+)$/.exec(line)
    if (m) out.push({ level: m[1].length, text: m[2].trim(), id: slugify(m[2]) })
  }
  return out
}

export function extractWikilinks(src: string): string[] {
  return [...new Set([...src.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1].trim()))]
}

export function plainExcerpt(src: string, n = 160) {
  const t = src.replace(/```[\s\S]*?```/g, ' ').replace(/^#+\s.*$/gm, ' ').replace(/[*_`>#\[\]|-]/g, ' ').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n).trimEnd() + '…' : t
}

/* ---------- code highlighting ---------- */
const KW = 'public|private|protected|class|interface|return|new|const|let|var|function|import|export|from|if|else|for|while|try|catch|throw|async|await|extends|implements|static|void|final|type|default|SELECT|FROM|WHERE|JOIN|INSERT|UPDATE|git|npm'
const TOKEN = new RegExp(`(\\/\\/[^\\n]*|^\\s*#[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)|("[^"\\n]*"|'[^'\\n]*'|\`[^\`]*\`)|\\b(${KW})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Z][A-Za-z0-9]+)\\b`, 'gm')

export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0, i = 0
  for (const m of code.matchAll(TOKEN)) {
    if (m.index! > last) out.push(code.slice(last, m.index))
    const cls = m[1] ? 'tok-c' : m[2] ? 'tok-s' : m[3] ? 'tok-k' : m[4] ? 'tok-n' : 'tok-t'
    out.push(<span key={i++} className={cls}>{m[0]}</span>)
    last = m.index! + m[0].length
  }
  out.push(code.slice(last))
  return out
}

/* ---------- inline ---------- */
type Ctx = { resolve?: (slug: string) => { to: string; title: string } | null }

function inline(text: string, ctx: Ctx, key = 0): ReactNode[] {
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(\[\[[^\]]+\]\])|(\[[^\]]+\]\([^)\s]+\))/g
  const out: ReactNode[] = []
  let last = 0, k = key
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index))
    const s = m[0]
    if (m[1]) out.push(<code key={k++}>{s.slice(1, -1)}</code>)
    else if (m[2]) out.push(<strong key={k++}>{inline(s.slice(2, -2), ctx, k * 10)}</strong>)
    else if (m[3]) out.push(<em key={k++}>{s.slice(1, -1)}</em>)
    else if (m[4]) {
      const [slug, label] = s.slice(2, -2).split('|').map((x) => x.trim())
      const r = ctx.resolve?.(slug)
      out.push(r ? <Link key={k++} className="wikilink" to={r.to}>{label ?? r.title}</Link> : <a key={k++} className="wikilink missing" title="Ghi chú chưa tồn tại">{label ?? slug}</a>)
    } else {
      const mm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(s)!
      const href = mm[2]
      const safe = /^(https?:|mailto:|\/|#)/.test(href) ? href : '#'
      out.push(safe.startsWith('/') ? <Link key={k++} to={safe}>{mm[1]}</Link> : <a key={k++} href={safe} target="_blank" rel="noreferrer">{mm[1]}</a>)
    }
    last = m.index! + s.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/* ---------- blocks ---------- */
export function Markdown({ src, resolve, className }: { src: string; resolve?: Ctx['resolve']; className?: string }) {
  const ctx: Ctx = { resolve }
  const lines = src.replace(/\r/g, '').split('\n')
  const blocks: ReactNode[] = []
  let i = 0, k = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim()
      const buf: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++])
      i++
      if (lang === 'mermaid') blocks.push(<Mermaid key={k++} code={buf.join('\n')} />)
      else blocks.push(<pre key={k++}>{lang && <span className="lang">{lang}</span>}<code>{highlight(buf.join('\n'))}</code></pre>)
      continue
    }
    const h = /^(#{1,3})\s+(.+)$/.exec(line)
    if (h) {
      const Tag = (`h${h[1].length}`) as 'h1' | 'h2' | 'h3'
      blocks.push(<Tag key={k++} id={slugify(h[2])}>{inline(h[2], ctx)}</Tag>)
      i++; continue
    }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { blocks.push(<hr key={k++} />); i++; continue }
    if (line.startsWith('>')) {
      const buf: string[] = []
      while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].replace(/^>\s?/, ''))
      const c = /^\[!(note|tip|warn|warning|info)\]\s*(.*)$/i.exec(buf[0])
      if (c) {
        const kind = c[1].toLowerCase().startsWith('warn') ? 'warn' : c[1].toLowerCase() === 'tip' ? 'tip' : ''
        blocks.push(<div key={k++} className={`callout ${kind}`}>{c[2] && <p className="callout-title">{c[2]}</p>}{buf.slice(1).map((b, j) => <p key={j}>{inline(b, ctx)}</p>)}</div>)
      } else blocks.push(<blockquote key={k++}>{buf.map((b, j) => <p key={j}>{inline(b, ctx)}</p>)}</blockquote>)
      continue
    }
    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line)
      const items: string[] = []
      while (i < lines.length && (ordered ? /^\s*\d+\.\s+/ : /^\s*[-*]\s+/).test(lines[i])) items.push(lines[i++].replace(/^\s*(?:[-*]|\d+\.)\s+/, ''))
      const L = ordered ? 'ol' : 'ul'
      blocks.push(<L key={k++}>{items.map((t, j) => <li key={j}>{inline(t, ctx)}</li>)}</L>)
      continue
    }
    if (line.trim().startsWith('|')) {
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const r = lines[i++].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
        if (!r.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(r)
      }
      const [head, ...body] = rows
      blocks.push(
        <div key={k++} className="scroll-x"><table><thead><tr>{head.map((c, j) => <th key={j}>{inline(c, ctx)}</th>)}</tr></thead>
          <tbody>{body.map((r, j) => <tr key={j}>{r.map((c, x) => <td key={x}>{inline(c, ctx)}</td>)}</tr>)}</tbody></table></div>,
      )
      continue
    }
    const buf: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|```|>|\s*[-*]\s|\s*\d+\.\s|\|)/.test(lines[i])) buf.push(lines[i++])
    blocks.push(<p key={k++}>{buf.map((b, j) => <Fragment key={j}>{j > 0 && ' '}{inline(b, ctx, j * 100)}</Fragment>)}</p>)
  }
  return <div className={`md ${className ?? ''}`}>{blocks}</div>
}
