/** Hand-drawn system diagrams for projects that document their architecture. Labels sit inside boxes; arrows carry protocol labels. */
import { pick, type Loc } from '@/i18n'

type Box = { id: string; x: number; y: number; w: number; label: string; sub: string | Loc; tone?: 'primary' | 'info' | 'neutral' }
type Edge = { from: string; to: string; label: string }
type Spec = { title: Loc; boxes: Box[]; edges: Edge[]; h: number }

/* Only components that appear in each project's own source/docs (see docs/DATA-SOURCES.md). */
const specs: Record<string, Spec> = {
  zenith: {
    // ZENITH/DEPLOY.md: internet → caddy → zenith:3001 (Node: API + UI) → postgres; backup daily
    title: { vi: 'Kiến trúc triển khai Zenith Books (theo DEPLOY.md)', en: 'Zenith Books deployment architecture (per DEPLOY.md)' }, h: 210,
    boxes: [
      { id: 'caddy', x: 10, y: 20, w: 150, label: 'Caddy', sub: { vi: 'HTTPS tự động', en: 'automatic HTTPS' }, tone: 'info' },
      { id: 'app', x: 250, y: 20, w: 170, label: 'zenith (Node.js)', sub: 'API + React SPA', tone: 'primary' },
      { id: 'db', x: 500, y: 20, w: 150, label: 'PostgreSQL', sub: '127.0.0.1:5433' },
      { id: 'backup', x: 500, y: 140, w: 150, label: 'backup', sub: { vi: 'pg_dump hằng ngày', en: 'daily pg_dump' } },
      { id: 'tts', x: 250, y: 140, w: 170, label: 'Azure TTS', sub: { vi: 'giọng đọc AI', en: 'AI narration' } },
    ],
    edges: [
      { from: 'caddy', to: 'app', label: ':3001' },
      { from: 'app', to: 'db', label: 'pg' },
      { from: 'backup', to: 'db', label: 'dump' },
      { from: 'app', to: 'tts', label: 'HTTPS' },
    ],
  },
  commerce: {
    // commerce-platform-docs + backend README: Expo app → Spring Boot modular monolith → PostgreSQL (pgvector) + Redis
    title: { vi: 'Kiến trúc Commerce Platform (phần mobile do NHUTDOAN phụ trách)', en: 'Commerce Platform architecture (mobile part owned by NHUTDOAN)' }, h: 210,
    boxes: [
      { id: 'app', x: 10, y: 20, w: 160, label: 'Mobile app', sub: 'Expo · React Native', tone: 'primary' },
      { id: 'api', x: 255, y: 20, w: 170, label: 'Spring Boot API', sub: { vi: 'modular monolith', en: 'modular monolith' }, tone: 'info' },
      { id: 'db', x: 500, y: 20, w: 150, label: 'PostgreSQL 16', sub: 'pgvector' },
      { id: 'redis', x: 500, y: 140, w: 150, label: 'Redis', sub: { vi: 'cache (tuỳ chọn)', en: 'cache (optional)' } },
      { id: 'pay', x: 255, y: 140, w: 170, label: 'VNPAY', sub: 'sandbox' },
    ],
    edges: [
      { from: 'app', to: 'api', label: 'REST · WS' },
      { from: 'api', to: 'db', label: 'JDBC' },
      { from: 'api', to: 'redis', label: 'cache' },
      { from: 'api', to: 'pay', label: 'redirect' },
    ],
  },
  phonenest: {
    // N10_WWW_Project README: React + Vite → Spring Boot (JWT) → MariaDB (VECTOR); Spring AI → Gemini / Ollama; VNPay
    title: { vi: 'Kiến trúc PhoneNest (theo README)', en: 'PhoneNest architecture (per README)' }, h: 210,
    boxes: [
      { id: 'web', x: 10, y: 20, w: 160, label: 'React SPA', sub: 'React 19 · Vite', tone: 'info' },
      { id: 'api', x: 255, y: 20, w: 170, label: 'Spring Boot API', sub: 'Security · JWT', tone: 'primary' },
      { id: 'db', x: 500, y: 20, w: 150, label: 'MariaDB', sub: { vi: 'dữ liệu + VECTOR', en: 'data + VECTOR' } },
      { id: 'ai', x: 500, y: 140, w: 150, label: 'Spring AI', sub: 'Gemini · Ollama' },
      { id: 'pay', x: 255, y: 140, w: 170, label: 'VNPay', sub: 'sandbox · IPN' },
    ],
    edges: [
      { from: 'web', to: 'api', label: '/api' },
      { from: 'api', to: 'db', label: 'JPA' },
      { from: 'api', to: 'ai', label: 'chat · embed' },
      { from: 'api', to: 'pay', label: 'IPN' },
    ],
  },
  pdw: {
    // This repository, v0.1.x: docker-compose.yml
    title: { vi: 'Kiến trúc hiện tại (v0.1.x)', en: 'Current architecture (v0.1.x)' }, h: 210,
    boxes: [
      { id: 'web', x: 10, y: 20, w: 160, label: 'Web (React)', sub: 'nginx · localStorage', tone: 'primary' },
      { id: 'api', x: 255, y: 20, w: 170, label: 'API', sub: 'Spring Boot · Java 21', tone: 'info' },
      { id: 'db', x: 500, y: 20, w: 150, label: 'PostgreSQL 16', sub: 'pgvector · Flyway' },
      { id: 'redis', x: 500, y: 140, w: 150, label: 'Redis', sub: { vi: 'mới dùng cho health', en: 'health check only' } },
      { id: 'intel', x: 255, y: 140, w: 170, label: 'Intel', sub: 'FastAPI · Python' },
    ],
    edges: [
      { from: 'web', to: 'api', label: '/api' },
      { from: 'api', to: 'db', label: 'JDBC' },
      { from: 'api', to: 'redis', label: 'ping' },
      { from: 'api', to: 'intel', label: 'HTTP' },
    ],
  },
}

const BH = 52
export function ArchDiagram({ id }: { id: string }) {
  const s = specs[id]
  if (!s) return null
  const box = (bid: string) => s.boxes.find((b) => b.id === bid)!
  const anchor = (a: Box, b: Box) => {
    const ac = { x: a.x + a.w / 2, y: a.y + BH / 2 }, bc = { x: b.x + b.w / 2, y: b.y + BH / 2 }
    const dx = bc.x - ac.x, dy = bc.y - ac.y
    if (Math.abs(dx) > Math.abs(dy) * 1.5) return [{ x: dx > 0 ? a.x + a.w : a.x, y: ac.y }, { x: dx > 0 ? b.x : b.x + b.w, y: bc.y }]
    return [{ x: ac.x, y: dy > 0 ? a.y + BH : a.y }, { x: bc.x, y: dy > 0 ? b.y : b.y + BH }]
  }
  const fill = { primary: 'var(--primary-soft)', info: 'var(--info-soft)', neutral: 'var(--surface-2)' }
  const stroke = { primary: 'var(--primary)', info: 'var(--info)', neutral: 'var(--line-strong)' }
  return (
    <figure className="rounded-lg border border-line bg-surface">
      <figcaption className="flex h-9 items-center border-b border-line px-3 text-xs font-medium text-fg-2">{pick(s.title)}</figcaption>
      <div className="scroll-x p-3">
        <svg viewBox={`0 0 660 ${s.h}`} className="h-auto w-full max-w-[760px] min-w-[560px]" role="img" aria-label={pick(s.title)}>
          <defs><marker id={`arr-${id}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="var(--fg-3)" /></marker></defs>
          {s.edges.map((e) => {
            const [p, q] = anchor(box(e.from), box(e.to))
            const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2
            return (
              <g key={e.from + e.to}>
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="var(--fg-3)" strokeWidth="1.2" markerEnd={`url(#arr-${id})`} />
                <rect x={mx - e.label.length * 3.4 - 6} y={my - 9} width={e.label.length * 6.8 + 12} height="18" rx="4" fill="var(--surface)" />
                <text x={mx} y={my + 4} textAnchor="middle" fontSize="11" fontFamily="var(--font-mono)" fill="var(--fg-2)">{e.label}</text>
              </g>
            )
          })}
          {s.boxes.map((b) => (
            <g key={b.id}>
              <rect x={b.x} y={b.y} width={b.w} height={BH} rx="6" fill={fill[b.tone ?? 'neutral']} stroke={stroke[b.tone ?? 'neutral']} strokeWidth="1" />
              <text x={b.x + 12} y={b.y + 22} fontSize="13" fontWeight="600" fill="var(--fg)" fontFamily="var(--font-sans)">{b.label}</text>
              <text x={b.x + 12} y={b.y + 39} fontSize="11" fill="var(--fg-2)" fontFamily="var(--font-mono)">{typeof b.sub === 'string' ? b.sub : pick(b.sub)}</text>
            </g>
          ))}
        </svg>
      </div>
    </figure>
  )
}
