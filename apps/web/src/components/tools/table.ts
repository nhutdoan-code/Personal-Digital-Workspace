/** Table helpers for the data tool (v0.3.0): parsing, column profiles, filtering, grouping. */
export type Cell = string | number | null
export type Table = { name: string; headers: string[]; rows: Cell[][] }
export type Kind = 'number' | 'text' | 'empty'
export type Profile = { index: number; name: string; kind: Kind; filled: number; unique: number; min?: number; max?: number; mean?: number; median?: number; sum?: number; top: [string, number][] }

const numRe = /^[-+]?(\d{1,3}([ ,.]\d{3})+|\d+)([.,]\d+)?(e[-+]?\d+)?$/i

/** "1.234,5", "1,234.5", "12,5" and "1e3" become numbers; anything else stays text. */
export function toNumber(v: Cell): number | null {
  if (v === null) return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  const s = v.trim().replace(/\u00a0/g, ' ')
  if (!s || !numRe.test(s)) return null
  let x = s.replace(/ /g, '')
  const lastDot = x.lastIndexOf('.'), lastComma = x.lastIndexOf(',')
  if (lastDot >= 0 && lastComma >= 0) x = lastComma > lastDot ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, '')
  else if (lastComma >= 0) x = /^[-+]?\d{1,3}(,\d{3})+$/.test(x) ? x.replace(/,/g, '') : x.replace(',', '.')
  else if ((x.match(/\./g)?.length ?? 0) > 1) x = x.replace(/\./g, '') // 1.234.567
  const n = Number(x)
  return Number.isFinite(n) ? n : null
}

export const cellText = (v: Cell) => (v === null ? '' : String(v))

export function normalize(name: string, raw: unknown[][]): Table {
  const rows = raw.filter((r) => r.some((c) => c !== null && c !== '' && c !== undefined))
  const width = Math.max(0, ...rows.map((r) => r.length))
  const head = (rows[0] ?? []).map((h, i) => (h === null || h === undefined || h === '' ? `Cột ${i + 1}` : String(h)))
  while (head.length < width) head.push(`Cột ${head.length + 1}`)
  const seen = new Map<string, number>()
  const headers = head.map((h) => { const n = (seen.get(h) ?? 0) + 1; seen.set(h, n); return n > 1 ? `${h} (${n})` : h })
  const conv = (c: unknown): Cell => c === null || c === undefined || c === '' ? null : c instanceof Date ? c.toISOString().slice(0, 10) : typeof c === 'number' ? c : typeof c === 'boolean' ? String(c) : String(c)
  return { name, headers, rows: rows.slice(1).map((r) => Array.from({ length: width }, (_, i) => conv(r[i]))) }
}

export function fromJson(name: string, text: string): Table {
  const j = JSON.parse(text) as unknown
  const arr = Array.isArray(j) ? j : j && typeof j === 'object' ? (Object.values(j).find(Array.isArray) as unknown[] | undefined) ?? [j] : []
  if (arr.every(Array.isArray)) return normalize(name, arr as unknown[][])
  const keys: string[] = []
  for (const o of arr) if (o && typeof o === 'object') for (const k of Object.keys(o)) if (!keys.includes(k)) keys.push(k)
  const flat = (v: unknown) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v)
  return normalize(name, [keys, ...arr.map((o) => keys.map((k) => flat((o as Record<string, unknown>)?.[k])))])
}

export function profile(t: Table): Profile[] {
  return t.headers.map((name, index) => {
    const vals = t.rows.map((r) => r[index]).filter((v) => v !== null)
    const nums = vals.map(toNumber).filter((n): n is number => n !== null)
    const kind: Kind = !vals.length ? 'empty' : nums.length / vals.length >= 0.9 ? 'number' : 'text'
    const counts = new Map<string, number>()
    for (const v of vals) counts.set(cellText(v), (counts.get(cellText(v)) ?? 0) + 1)
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
    const p: Profile = { index, name, kind, filled: vals.length, unique: counts.size, top }
    if (kind === 'number' && nums.length) {
      const s = [...nums].sort((a, b) => a - b)
      p.min = s[0]; p.max = s[s.length - 1]; p.sum = s.reduce((a, b) => a + b, 0); p.mean = p.sum / s.length
      p.median = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
    }
    return p
  })
}

export type Op = 'contains' | 'eq' | 'ne' | 'gt' | 'lt' | 'empty' | 'filled'
export type Filter = { col: number; op: Op; value: string }

export function applyFilters(t: Table, q: string, filters: Filter[]): Cell[][] {
  const needle = q.trim().toLowerCase()
  return t.rows.filter((r) => {
    if (needle && !r.some((c) => cellText(c).toLowerCase().includes(needle))) return false
    return filters.every((f) => {
      const c = r[f.col]
      const s = cellText(c).toLowerCase(), v = f.value.trim().toLowerCase()
      const n = toNumber(c), m = toNumber(f.value)
      switch (f.op) {
        case 'contains': return s.includes(v)
        case 'eq': return n !== null && m !== null ? n === m : s === v
        case 'ne': return n !== null && m !== null ? n !== m : s !== v
        case 'gt': return n !== null && m !== null && n > m
        case 'lt': return n !== null && m !== null && n < m
        case 'empty': return c === null
        case 'filled': return c !== null
      }
    })
  })
}

export type Agg = 'count' | 'sum' | 'mean' | 'min' | 'max'
export function groupBy(rows: Cell[][], key: number, agg: Agg, val: number): [string, number][] {
  const m = new Map<string, number[]>()
  for (const r of rows) {
    const k = cellText(r[key]) || '(trống)'
    const n = toNumber(r[val])
    if (!m.has(k)) m.set(k, [])
    if (agg === 'count' || n !== null) m.get(k)!.push(agg === 'count' ? 1 : n!)
  }
  const out: [string, number][] = [...m.entries()].map(([k, xs]) => [k,
    agg === 'count' || agg === 'sum' ? xs.reduce((a, b) => a + b, 0)
      : !xs.length ? NaN : agg === 'mean' ? xs.reduce((a, b) => a + b, 0) / xs.length : agg === 'min' ? Math.min(...xs) : Math.max(...xs)])
  return out.filter(([, v]) => !Number.isNaN(v)).sort((a, b) => b[1] - a[1])
}

export function histogram(values: number[], bins = 12): { lo: number; hi: number; n: number }[] {
  if (!values.length) return []
  const min = Math.min(...values), max = Math.max(...values)
  if (min === max) return [{ lo: min, hi: max, n: values.length }]
  const w = (max - min) / bins
  const out = Array.from({ length: bins }, (_, i) => ({ lo: min + i * w, hi: min + (i + 1) * w, n: 0 }))
  for (const v of values) out[Math.min(bins - 1, Math.floor((v - min) / w))].n++
  return out
}

/** CSV cell: quoted when needed; formulas defused so a spreadsheet will not execute them. */
export function csvCell(v: Cell) {
  let s = cellText(v)
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && toNumber(v) === null) s = "'" + s
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
