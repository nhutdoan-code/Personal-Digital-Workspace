import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, BarChart3, Download, FileSpreadsheet, FileStack, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react'
import { Button, EmptyState, IconButton, Input, Segmented, Select } from '@/components/ui'
import { download, fmtBytes } from '@/lib/download'
import { writeXlsx } from '@/lib/xlsx'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'
import { applyFilters, cellText, csvCell, fromJson, groupBy, histogram, normalize, profile, toNumber, type Agg, type Cell, type Filter, type Op, type Table } from './table'

/**
 * Browser tools (v0.3.0): tables (CSV / Excel / JSON: analyse, filter, group, convert), images
 * (convert, resize) and PDF (merge, split, images to PDF). Files never leave the browser; `onUse`
 * reports each use (tool and file name) so a collaborator's use shows in the owner's log.
 */
export default function Tools({ onUse }: { onUse?: (tool: string, detail: string) => void }) {
  const t = useT()
  const [tool, setTool] = useState<'table' | 'image' | 'pdf'>('table')
  const use = (k: string, d: string) => onUse?.(k, d)
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented label={t('Công cụ', 'Tool')} value={tool} onChange={setTool} options={[
          { key: 'table', label: t('Bảng dữ liệu', 'Tables'), icon: <FileSpreadsheet size={14} /> },
          { key: 'image', label: t('Ảnh', 'Images'), icon: <ImageIcon size={14} /> },
          { key: 'pdf', label: 'PDF', icon: <FileStack size={14} /> },
        ]} />
        <p className="text-xs text-fg-3">{t('Chạy ngay trong trình duyệt; file không được tải lên máy chủ.', 'Runs in your browser; files are not uploaded.')}</p>
      </div>
      {tool === 'table' && <TableTool use={use} />}
      {tool === 'image' && <ImageTool use={use} />}
      {tool === 'pdf' && <PdfTool use={use} />}
    </div>
  )
}

type Use = (tool: string, detail: string) => void

function Drop({ accept, multiple, onFiles, label }: { accept: string; multiple?: boolean; onFiles: (f: File[]) => void; label: string }) {
  const t = useT()
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  return (
    <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
      onDrop={(e) => { e.preventDefault(); setDrag(false); onFiles([...e.dataTransfer.files]) }}
      className={cn('flex flex-col items-center gap-1.5 rounded-lg border border-dashed px-4 py-5 text-center', drag ? 'border-primary bg-primary-soft' : 'border-line-strong bg-surface')}>
      <Upload size={20} className="text-fg-3" />
      <p className="text-sm">{label} · <button className="font-medium text-primary hover:underline" onClick={() => input.current?.click()}>{t('chọn file', 'choose')}</button></p>
      <p className="font-mono text-2xs text-fg-3">{accept}</p>
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = '' }} />
    </div>
  )
}

const fmtNum = (n: number | undefined) => n === undefined || Number.isNaN(n) ? '—' : Math.abs(n) >= 1e6 || (Math.abs(n) < 0.01 && n !== 0) ? n.toExponential(2) : n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const base = (n: string) => n.replace(/\.[^.]+$/, '')

/* ---------------- tables ---------------- */

function TableTool({ use }: { use: Use }) {
  const t = useT()
  const [table, setTable] = useState<Table | null>(null)
  const [sheets, setSheets] = useState<Table[]>([])
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState<Filter[]>([])
  const [sort, setSort] = useState<{ col: number; dir: 1 | -1 } | null>(null)
  const [chartCol, setChartCol] = useState(0)
  const [gKey, setGKey] = useState(0)
  const [gAgg, setGAgg] = useState<Agg>('count')
  const [gVal, setGVal] = useState(0)

  const load = async (files: File[]) => {
    const f = files[0]
    if (!f) return
    setErr('')
    try {
      const ext = f.name.toLowerCase().split('.').pop() ?? ''
      let list: Table[]
      if (ext === 'xlsx') {
        const { default: readXlsxFile } = await import('read-excel-file/browser')
        const book = await readXlsxFile(f)
        list = book.map((s) => normalize(`${base(f.name)} · ${s.sheet}`, s.data as unknown[][]))
      } else if (ext === 'json') {
        list = [fromJson(base(f.name), await f.text())]
      } else {
        const Papa = (await import('papaparse')).default
        const text = await f.text()
        const r = Papa.parse<string[]>(text.replace(/^\uFEFF/, ''), { skipEmptyLines: 'greedy', delimiter: ext === 'tsv' ? '\t' : '' })
        list = [normalize(base(f.name), r.data)]
      }
      if (!list.length || !list[0].headers.length) throw new Error(t('Không thấy dữ liệu dạng bảng.', 'No table found.'))
      setSheets(list)
      pick(list[0])
      use('data-analyze', `${f.name} · ${list[0].rows.length} ${t('dòng', 'rows')} × ${list[0].headers.length} ${t('cột', 'cols')}`)
    } catch (e) {
      setErr(`${t('Không đọc được file', 'Could not read the file')}: ${(e as Error).message}`)
    }
  }
  const pick = (tb: Table) => {
    setTable(tb); setQ(''); setFilters([]); setSort(null)
    const prof = profile(tb)
    const firstNum = prof.find((p) => p.kind === 'number')?.index ?? 0
    const firstText = prof.find((p) => p.kind === 'text')?.index ?? 0
    setChartCol(firstNum); setGKey(firstText); setGVal(firstNum); setGAgg('count')
  }

  const prof = useMemo(() => (table ? profile(table) : []), [table])
  const rows = useMemo(() => {
    if (!table) return []
    const r = applyFilters(table, q, filters)
    if (!sort) return r
    const k = sort.col
    return [...r].sort((a, b) => {
      const x = toNumber(a[k]), y = toNumber(b[k])
      const c = x !== null && y !== null ? x - y : cellText(a[k]).localeCompare(cellText(b[k]), undefined, { numeric: true })
      return c * sort.dir
    })
  }, [table, q, filters, sort])

  const exportAs = (fmt: 'csv' | 'xlsx' | 'json') => {
    if (!table) return
    const name = `${table.name}${rows.length !== table.rows.length ? '-loc' : ''}`
    if (fmt === 'csv') download(`${name}.csv`, '\uFEFF' + [table.headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n'), 'text/csv;charset=utf-8')
    else if (fmt === 'xlsx') download(`${name}.xlsx`, writeXlsx([table.headers, ...rows.map((r) => r.map((c) => (typeof c === 'number' ? c : c)))], table.name.slice(0, 31)))
    else download(`${name}.json`, JSON.stringify(rows.map((r) => Object.fromEntries(table.headers.map((h, i) => [h, r[i]]))), null, 2), 'application/json')
    use('table-convert', `${table.name} → ${fmt.toUpperCase()} · ${rows.length} ${t('dòng', 'rows')}`)
  }

  if (!table) return (
    <div>
      <Drop accept=".csv,.tsv,.txt,.xlsx,.json" onFiles={load} label={t('Kéo file bảng vào đây', 'Drop a table file here')} />
      {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
      <p className="mt-3 text-xs text-fg-3">{t('Đọc CSV/TSV, Excel (.xlsx, mọi sheet) và JSON. Xem thống kê từng cột, lọc, sắp xếp, nhóm và vẽ biểu đồ; xuất lại thành CSV, Excel hoặc JSON.', 'Reads CSV/TSV, Excel (.xlsx, every sheet) and JSON. See per-column statistics, filter, sort, group and chart; export as CSV, Excel or JSON.')}</p>
    </div>
  )

  const numCols = prof.filter((p) => p.kind === 'number')
  const opLabel: Record<Op, string> = { contains: t('chứa', 'contains'), eq: '=', ne: '≠', gt: '>', lt: '<', empty: t('trống', 'is empty'), filled: t('có giá trị', 'has a value') }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold">{table.name}</p>
        <span className="font-mono text-xs text-fg-3">{rows.length}/{table.rows.length} {t('dòng', 'rows')} · {table.headers.length} {t('cột', 'cols')}</span>
        {sheets.length > 1 && <Select value={sheets.indexOf(table)} onChange={(e) => pick(sheets[Number(e.target.value)])} className="h-8 w-auto" aria-label="Sheet">{sheets.map((s, i) => <option key={i} value={i}>{s.name}</option>)}</Select>}
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button size="sm" icon={<Download size={13} />} onClick={() => exportAs('csv')}>CSV</Button>
          <Button size="sm" icon={<Download size={13} />} onClick={() => exportAs('xlsx')}>Excel</Button>
          <Button size="sm" icon={<Download size={13} />} onClick={() => exportAs('json')}>JSON</Button>
          <Button size="sm" icon={<X size={13} />} onClick={() => { setTable(null); setSheets([]) }}>{t('Đóng', 'Close')}</Button>
        </div>
      </div>

      {/* per-column profile: also the table view behind the chart */}
      <section className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full min-w-[720px] text-xs">
          <thead className="bg-surface-2 text-left text-2xs text-fg-3"><tr>{[t('Cột', 'Column'), t('Kiểu', 'Type'), t('Có giá trị', 'Filled'), t('Khác nhau', 'Distinct'), 'Min', 'Max', t('Trung bình', 'Mean'), t('Trung vị', 'Median'), t('Tổng', 'Sum'), t('Hay gặp nhất', 'Most common')].map((h) => <th key={h} className="px-2.5 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {prof.map((p) => (
              <tr key={p.index}>
                <td className="max-w-[180px] truncate px-2.5 py-1.5 font-medium">{p.name}</td>
                <td className="px-2.5 py-1.5 text-fg-2">{p.kind === 'number' ? t('số', 'number') : p.kind === 'text' ? t('chữ', 'text') : t('trống', 'empty')}</td>
                <td className="px-2.5 py-1.5 font-mono">{p.filled}</td>
                <td className="px-2.5 py-1.5 font-mono">{p.unique}</td>
                {[p.min, p.max, p.mean, p.median, p.sum].map((v, i) => <td key={i} className="px-2.5 py-1.5 text-right font-mono">{p.kind === 'number' ? fmtNum(v) : ''}</td>)}
                <td className="max-w-[200px] truncate px-2.5 py-1.5 text-fg-2">{p.kind === 'text' ? p.top.slice(0, 3).map(([k, n]) => `${k} (${n})`).join(', ') : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-line bg-surface p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold"><BarChart3 size={14} />{t('Phân bố', 'Distribution')}</h3>
            <Select value={chartCol} onChange={(e) => setChartCol(Number(e.target.value))} className="ml-auto h-8 w-auto max-w-[220px]" aria-label={t('Cột', 'Column')}>
              {prof.map((p) => <option key={p.index} value={p.index}>{p.name}</option>)}
            </Select>
          </div>
          <Distribution rows={rows} col={chartCol} kind={prof[chartCol]?.kind ?? 'text'} />
        </section>
        <section className="rounded-lg border border-line bg-surface p-3">
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
            <h3 className="mr-auto text-sm font-semibold">{t('Nhóm theo', 'Group by')}</h3>
            <Select value={gKey} onChange={(e) => setGKey(Number(e.target.value))} className="h-8 w-auto max-w-[160px]" aria-label={t('Nhóm theo cột', 'Group by column')}>{prof.map((p) => <option key={p.index} value={p.index}>{p.name}</option>)}</Select>
            <Select value={gAgg} onChange={(e) => setGAgg(e.target.value as Agg)} className="h-8 w-auto" aria-label={t('Phép tính', 'Aggregate')}>
              <option value="count">{t('đếm', 'count')}</option>{numCols.length > 0 && <><option value="sum">{t('tổng', 'sum')}</option><option value="mean">{t('trung bình', 'mean')}</option><option value="min">min</option><option value="max">max</option></>}
            </Select>
            {gAgg !== 'count' && <Select value={gVal} onChange={(e) => setGVal(Number(e.target.value))} className="h-8 w-auto max-w-[160px]" aria-label={t('Cột số', 'Number column')}>{numCols.map((p) => <option key={p.index} value={p.index}>{p.name}</option>)}</Select>}
          </div>
          <Bars data={groupBy(rows, gKey, gAgg, gVal).slice(0, 15)} />
        </section>
      </div>

      <section className="rounded-lg border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tìm trong mọi cột…', 'Search all columns…')} className="h-8 w-full sm:w-56" aria-label={t('Tìm', 'Search')} />
          {filters.map((f, i) => (
            <span key={i} className="flex items-center gap-1 rounded-md border border-line bg-surface-2 p-0.5">
              <Select value={f.col} onChange={(e) => setFilters(filters.map((x, j) => (j === i ? { ...x, col: Number(e.target.value) } : x)))} className="h-7 w-auto max-w-[140px] text-xs" aria-label={t('Cột', 'Column')}>{table.headers.map((h, k) => <option key={k} value={k}>{h}</option>)}</Select>
              <Select value={f.op} onChange={(e) => setFilters(filters.map((x, j) => (j === i ? { ...x, op: e.target.value as Op } : x)))} className="h-7 w-auto text-xs" aria-label={t('Điều kiện', 'Condition')}>{(Object.keys(opLabel) as Op[]).map((o) => <option key={o} value={o}>{opLabel[o]}</option>)}</Select>
              {f.op !== 'empty' && f.op !== 'filled' && <Input value={f.value} onChange={(e) => setFilters(filters.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} className="h-7 w-24 text-xs" aria-label={t('Giá trị', 'Value')} />}
              <IconButton label={t('Bỏ điều kiện', 'Remove condition')} className="size-6" onClick={() => setFilters(filters.filter((_, j) => j !== i))}><X size={12} /></IconButton>
            </span>
          ))}
          <Button size="sm" icon={<Plus size={13} />} onClick={() => setFilters([...filters, { col: 0, op: 'contains', value: '' }])}>{t('Điều kiện', 'Condition')}</Button>
        </div>
        <div className="max-h-[460px] overflow-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-surface-2 text-left text-2xs text-fg-3"><tr>
              {table.headers.map((h, i) => (
                <th key={i} className="px-2.5 py-2 font-medium whitespace-nowrap">
                  <button onClick={() => setSort(sort?.col === i ? (sort.dir === 1 ? { col: i, dir: -1 } : null) : { col: i, dir: 1 })} className="flex items-center gap-1 hover:text-fg">
                    {h}{sort?.col === i && (sort.dir === 1 ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}
                  </button>
                </th>
              ))}
            </tr></thead>
            <tbody className="divide-y divide-line">
              {rows.slice(0, 300).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={cn('max-w-[260px] truncate px-2.5 py-1.5', typeof c === 'number' || (prof[j]?.kind === 'number' && toNumber(c) !== null) ? 'text-right font-mono' : '')}>{cellText(c)}</td>)}</tr>)}
            </tbody>
          </table>
          {rows.length > 300 && <p className="p-2 text-center text-2xs text-fg-3">{t(`Hiện 300 trên ${rows.length} dòng. Xuất file để có đủ.`, `Showing 300 of ${rows.length} rows. Export for all of them.`)}</p>}
          {rows.length === 0 && <EmptyState title={t('Không có dòng nào khớp', 'No matching rows')} />}
        </div>
      </section>
    </div>
  )
}

/** One series, so one hue (the brand primary) and no legend; values sit in the tooltip and the table above. */
function Bars({ data, fmt = fmtNum }: { data: [string, number][]; fmt?: (n: number) => string }) {
  const t = useT()
  const [hover, setHover] = useState<number | null>(null)
  if (!data.length) return <p className="py-8 text-center text-xs text-fg-3">{t('Không có dữ liệu.', 'No data.')}</p>
  const max = Math.max(...data.map(([, v]) => Math.abs(v)), 1)
  return (
    <ul className="space-y-[2px]" onMouseLeave={() => setHover(null)}>
      {data.map(([k, v], i) => (
        <li key={k + i} onMouseEnter={() => setHover(i)} className={cn('grid grid-cols-[minmax(0,38%)_1fr_auto] items-center gap-2 rounded px-1 py-0.5 text-xs', hover === i && 'bg-surface-2')}>
          <span className="truncate text-fg-2" title={k}>{k}</span>
          <span className="h-3.5"><span className="block h-full rounded-r-[4px] bg-primary transition-[width]" style={{ width: `${Math.max(1.5, (Math.abs(v) / max) * 100)}%`, opacity: hover === null || hover === i ? 1 : 0.55 }} /></span>
          <span className="font-mono tabular-nums text-fg">{fmt(v)}</span>
        </li>
      ))}
    </ul>
  )
}

function Distribution({ rows, col, kind }: { rows: Cell[][]; col: number; kind: string }) {
  const t = useT()
  const [hover, setHover] = useState<number | null>(null)
  if (kind !== 'number') {
    const counts = new Map<string, number>()
    for (const r of rows) { const k = cellText(r[col]) || t('(trống)', '(empty)'); counts.set(k, (counts.get(k) ?? 0) + 1) }
    return <Bars data={[...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)} fmt={(n) => String(n)} />
  }
  const bins = histogram(rows.map((r) => toNumber(r[col])).filter((n): n is number => n !== null))
  if (!bins.length) return <p className="py-8 text-center text-xs text-fg-3">{t('Không có số để vẽ.', 'No numbers to plot.')}</p>
  const W = 480, H = 180, pad = 22, max = Math.max(...bins.map((b) => b.n)), bw = (W - pad) / bins.length
  const hb = hover !== null ? bins[hover] : null
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label={t('Biểu đồ phân bố', 'Histogram')} onMouseLeave={() => setHover(null)}>
        <line x1={pad} x2={W} y1={H} y2={H} className="stroke-line-strong" strokeWidth={1} />
        <text x={pad - 4} y={10} textAnchor="end" className="fill-fg-3 font-mono text-[9px]">{max}</text>
        <text x={pad - 4} y={H} textAnchor="end" className="fill-fg-3 font-mono text-[9px]">0</text>
        {bins.map((b, i) => {
          const h = max ? (b.n / max) * (H - 12) : 0
          const x = pad + i * bw + 1, y = H - h
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={pad + i * bw} y={0} width={bw} height={H} fill="transparent" />
              {h > 0 && <path d={`M${x},${H} V${y + Math.min(4, h)} q0,-${Math.min(4, h)} ${Math.min(4, h)},-${Math.min(4, h)} H${x + bw - 2 - Math.min(4, h)} q${Math.min(4, h)},0 ${Math.min(4, h)},${Math.min(4, h)} V${H} Z`} className="fill-primary" opacity={hover === null || hover === i ? 1 : 0.55} />}
            </g>
          )
        })}
        <text x={pad} y={H + 14} className="fill-fg-3 font-mono text-[9px]">{fmtNum(bins[0].lo)}</text>
        <text x={W} y={H + 14} textAnchor="end" className="fill-fg-3 font-mono text-[9px]">{fmtNum(bins[bins.length - 1].hi)}</text>
      </svg>
      {hb && <p className="pointer-events-none absolute top-0 right-0 rounded border border-line bg-surface px-2 py-1 font-mono text-2xs shadow-sm">{fmtNum(hb.lo)} – {fmtNum(hb.hi)}: <b>{hb.n}</b></p>}
    </div>
  )
}

/* ---------------- images ---------------- */

type Out = { name: string; blob: Blob }

function ImageTool({ use }: { use: Use }) {
  const t = useT()
  const [files, setFiles] = useState<File[]>([])
  const [fmt, setFmt] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp')
  const [maxW, setMaxW] = useState(1920)
  const [quality, setQuality] = useState(0.85)
  const [outs, setOuts] = useState<Out[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const run = async () => {
    setBusy(true); setErr(''); setOuts([])
    const res: Out[] = []
    for (const f of files) {
      try {
        const bmp = await createImageBitmap(f)
        const s = Math.min(1, maxW / bmp.width)
        const c = document.createElement('canvas')
        c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
        const g = c.getContext('2d')!
        if (fmt === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height) }
        g.drawImage(bmp, 0, 0, c.width, c.height)
        const blob = await new Promise<Blob | null>((r) => c.toBlob(r, fmt, quality))
        if (blob) res.push({ name: `${base(f.name)}.${fmt.split('/')[1].replace('jpeg', 'jpg')}`, blob })
      } catch { setErr(`${t('Không đọc được ảnh', 'Could not read the image')} ${f.name}`) }
    }
    setOuts(res); setBusy(false)
    use('img-convert', `${files.length} ${t('ảnh', 'images')} → ${fmt.split('/')[1]} ≤${maxW}px`)
  }
  return (
    <div className="space-y-3">
      <Drop accept="image/*" multiple onFiles={(f) => { setFiles(f.filter((x) => x.type.startsWith('image/'))); setOuts([]) }} label={t('Kéo ảnh vào đây', 'Drop images here')} />
      {files.length > 0 && (
        <div className="flex flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-3 text-xs">
          <label className="grid gap-1">{t('Định dạng', 'Format')}<Select value={fmt} onChange={(e) => setFmt(e.target.value as typeof fmt)} className="h-8 w-auto"><option value="image/webp">WebP</option><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></Select></label>
          <label className="grid gap-1">{t('Rộng tối đa (px)', 'Max width (px)')}<Input type="number" min={16} max={8000} value={maxW} onChange={(e) => setMaxW(Math.max(16, Number(e.target.value) || 16))} className="h-8 w-28" /></label>
          {fmt !== 'image/png' && <label className="grid gap-1">{t('Chất lượng', 'Quality')} {Math.round(quality * 100)}%<input type="range" min={0.4} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} /></label>}
          <Button variant="primary" onClick={run} disabled={busy}>{busy ? t('Đang xử lý…', 'Working…') : t(`Chuyển ${files.length} ảnh`, `Convert ${files.length} images`)}</Button>
        </div>
      )}
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
      {outs.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {outs.map((o, i) => (
            <li key={i} className="flex items-center gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{o.name}</span>
              <span className="font-mono text-xs text-fg-3">{fmtBytes(files[i]?.size ?? 0)} → {fmtBytes(o.blob.size)}</span>
              <Button size="sm" icon={<Download size={13} />} onClick={() => download(o.name, o.blob)}>{t('Tải', 'Save')}</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------------- PDF ---------------- */

/** "1-3, 5, 8-" → zero-based page indexes, within 1..count. */
export function parseRanges(s: string, count: number): number[] {
  const out: number[] = []
  for (const part of s.split(/[,;\s]+/).filter(Boolean)) {
    const m = part.match(/^(\d*)-(\d*)$/)
    const [a, b] = m ? [m[1] ? Number(m[1]) : 1, m[2] ? Number(m[2]) : count] : [Number(part), Number(part)]
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue
    for (let i = Math.max(1, a); i <= Math.min(count, b); i++) out.push(i - 1)
  }
  return out
}

function PdfTool({ use }: { use: Use }) {
  const t = useT()
  const [mode, setMode] = useState<'merge' | 'split' | 'images'>('merge')
  const [files, setFiles] = useState<File[]>([])
  const [ranges, setRanges] = useState('')
  const [pages, setPages] = useState(0)
  const [eachPage, setEachPage] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const pdfBlob = (b: Uint8Array) => new Blob([b as BlobPart], { type: 'application/pdf' })

  const add = async (fs: File[]) => {
    setMsg('')
    const ok = fs.filter((f) => (mode === 'images' ? f.type === 'image/jpeg' || f.type === 'image/png' : f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')))
    const next = mode === 'split' ? ok.slice(0, 1) : [...files, ...ok]
    setFiles(next)
    if (mode === 'split' && next[0]) {
      try {
        const { PDFDocument } = await import('pdf-lib')
        setPages((await PDFDocument.load(await next[0].arrayBuffer())).getPageCount())
      } catch { setMsg(t('Không mở được PDF (có thể đã được khoá bằng mật khẩu).', 'Could not open the PDF (it may be password-protected).')); setFiles([]) }
    }
  }
  const move = (i: number, d: -1 | 1) => setFiles((f) => { const x = [...f]; const j = i + d; if (j < 0 || j >= x.length) return f; [x[i], x[j]] = [x[j], x[i]]; return x })

  const run = async () => {
    setBusy(true); setMsg('')
    try {
      const { PDFDocument } = await import('pdf-lib')
      if (mode === 'merge') {
        const out = await PDFDocument.create()
        for (const f of files) {
          const src = await PDFDocument.load(await f.arrayBuffer())
          for (const p of await out.copyPages(src, src.getPageIndices())) out.addPage(p)
        }
        download('gop.pdf', pdfBlob(await out.save()))
        use('pdf-merge', `${files.length} PDF → ${out.getPageCount()} ${t('trang', 'pages')}`)
      } else if (mode === 'split') {
        const src = await PDFDocument.load(await files[0].arrayBuffer())
        const idx = ranges.trim() ? parseRanges(ranges, src.getPageCount()) : src.getPageIndices()
        if (!idx.length) throw new Error(t('Khoảng trang không hợp lệ.', 'No valid page range.'))
        if (eachPage) {
          for (const i of idx) {
            const out = await PDFDocument.create()
            const [p] = await out.copyPages(src, [i])
            out.addPage(p)
            download(`${base(files[0].name)}-trang-${i + 1}.pdf`, pdfBlob(await out.save()))
          }
        } else {
          const out = await PDFDocument.create()
          for (const p of await out.copyPages(src, idx)) out.addPage(p)
          download(`${base(files[0].name)}-tach.pdf`, pdfBlob(await out.save()))
        }
        use('pdf-split', `${files[0].name} · ${t('trang', 'pages')} ${ranges.trim() || t('tất cả', 'all')}${eachPage ? ` (${t('mỗi trang một file', 'one file per page')})` : ''}`)
      } else {
        const out = await PDFDocument.create()
        const A4: [number, number] = [595.28, 841.89], m = 28
        for (const f of files) {
          const bytes = await f.arrayBuffer()
          const img = f.type === 'image/png' ? await out.embedPng(bytes) : await out.embedJpg(bytes)
          const land = img.width > img.height
          const [pw, ph] = land ? [A4[1], A4[0]] : A4
          const s = Math.min((pw - 2 * m) / img.width, (ph - 2 * m) / img.height, 1)
          const page = out.addPage([pw, ph])
          page.drawImage(img, { x: (pw - img.width * s) / 2, y: (ph - img.height * s) / 2, width: img.width * s, height: img.height * s })
        }
        download('anh.pdf', pdfBlob(await out.save()))
        use('img-pdf', `${files.length} ${t('ảnh', 'images')} → PDF`)
      }
      setMsg(t('Xong, file đã được tải về.', 'Done; the file was downloaded.'))
    } catch (e) {
      setMsg(`${t('Lỗi', 'Error')}: ${(e as Error).message}`)
    }
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      <Segmented label={t('Thao tác PDF', 'PDF action')} value={mode} onChange={(m) => { setMode(m); setFiles([]); setMsg(''); setPages(0) }} options={[
        { key: 'merge', label: t('Gộp PDF', 'Merge') }, { key: 'split', label: t('Tách trang', 'Split') }, { key: 'images', label: t('Ảnh → PDF', 'Images → PDF') },
      ]} />
      <Drop accept={mode === 'images' ? 'image/jpeg,image/png' : 'application/pdf,.pdf'} multiple={mode !== 'split'} onFiles={add}
        label={mode === 'merge' ? t('Kéo các file PDF cần gộp', 'Drop the PDFs to merge') : mode === 'split' ? t('Kéo một file PDF', 'Drop one PDF') : t('Kéo ảnh JPG/PNG', 'Drop JPG/PNG images')} />
      {files.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {files.map((f, i) => (
            <li key={f.name + i} className="flex items-center gap-2 px-3 py-1.5 text-sm">
              <span className="w-5 font-mono text-2xs text-fg-3">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{f.name}</span>
              <span className="font-mono text-2xs text-fg-3">{fmtBytes(f.size)}</span>
              {mode !== 'split' && <><IconButton label={t('Lên', 'Up')} className="size-6" onClick={() => move(i, -1)}><ArrowUp size={12} /></IconButton><IconButton label={t('Xuống', 'Down')} className="size-6" onClick={() => move(i, 1)}><ArrowDown size={12} /></IconButton></>}
              <IconButton label={t('Bỏ', 'Remove')} className="size-6" onClick={() => setFiles(files.filter((_, j) => j !== i))}><Trash2 size={12} /></IconButton>
            </li>
          ))}
        </ul>
      )}
      {mode === 'split' && files.length > 0 && (
        <div className="flex flex-wrap items-end gap-3 text-xs">
          <label className="grid gap-1">{t(`Trang cần lấy (tổng ${pages})`, `Pages to keep (of ${pages})`)}<Input value={ranges} onChange={(e) => setRanges(e.target.value)} placeholder="1-3, 5, 8-" className="h-8 w-48" /></label>
          <label className="flex items-center gap-1.5 pb-2"><input type="checkbox" checked={eachPage} onChange={(e) => setEachPage(e.target.checked)} />{t('Mỗi trang một file', 'One file per page')}</label>
        </div>
      )}
      {files.length > 0 && <Button variant="primary" onClick={run} disabled={busy || (mode === 'merge' && files.length < 2)}>{busy ? t('Đang xử lý…', 'Working…') : mode === 'merge' ? t(`Gộp ${files.length} file`, `Merge ${files.length} files`) : mode === 'split' ? t('Tách', 'Split') : t(`Tạo PDF từ ${files.length} ảnh`, `Make a PDF of ${files.length} images`)}</Button>}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  )
}
