import { useEffect, useState } from 'react'

/**
 * Renders a ```mermaid block (v0.3.1). The library loads only when a page has a diagram.
 * The SVG is shown through <img src="data:…">: an SVG image cannot run scripts or load
 * anything, so a diagram written by anyone in the project is safe to show to everyone.
 * Always drawn in the light theme on a white card, so lines stay readable in dark mode too.
 */
let n = 0
export function Mermaid({ code }: { code: string }) {
  const [svg, setSvg] = useState<string | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    let live = true
    setErr('')
    import('mermaid').then(async ({ default: mermaid }) => {
      const { svg } = await mermaid.render(`mmd-${++n}`, code)
      if (live) setSvg(svg)
    }).catch((e: unknown) => { if (live) { setSvg(null); setErr(e instanceof Error ? e.message.split('\n')[0] : String(e)) } })
    return () => { live = false }
  }, [code])
  if (err) return (
    <figure className="my-3 rounded-md border border-warn/40 bg-surface-2 p-3 text-xs">
      <figcaption className="mb-1 font-medium text-warn">Sơ đồ chưa vẽ được: {err}</figcaption>
      <pre className="m-0 overflow-x-auto whitespace-pre-wrap font-mono text-fg-2">{code}</pre>
    </figure>
  )
  if (!svg) return <div className="my-3 h-32 animate-pulse rounded-md bg-surface-2" aria-label="Đang vẽ sơ đồ" />
  return (
    <figure className="my-3 overflow-x-auto rounded-md border border-line bg-white p-3">
      <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="Sơ đồ" className="mx-auto block h-auto max-w-full" />
    </figure>
  )
}
