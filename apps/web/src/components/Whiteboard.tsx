import { useEffect, useRef, useState } from 'react'
import { Eraser, Minus, Pen, Redo2, Square, Trash2, Undo2 } from 'lucide-react'
import { IconButton } from '@/components/ui'
import { cn } from '@/lib/cn'

type Tool = 'pen' | 'line' | 'rect' | 'eraser'
const colors = ['#202723', '#245744', '#2f62a3', '#b4372f', '#9a6a12']

/** Canvas whiteboard: pen, line, rectangle, eraser, undo/redo. Persists as a PNG data URL. */
export function Whiteboard({ value, onChange }: { value: string; onChange: (dataUrl: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState(colors[0])
  const [size, setSize] = useState(3)
  const hist = useRef<string[]>([]), future = useRef<string[]>([])
  const start = useRef<{ x: number; y: number; snap: ImageData } | null>(null)
  const W = 1600, H = 1000

  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H)
    hist.current = value ? [value] : []
    if (value) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0); img.src = value }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H } }
  const commit = () => { const url = ref.current!.toDataURL('image/png'); hist.current.push(url); future.current = []; onChange(url) }
  const restore = (url: string | undefined) => {
    const ctx = ref.current!.getContext('2d')!; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H)
    if (url) { const img = new Image(); img.onload = () => { ctx.drawImage(img, 0, 0); onChange(ref.current!.toDataURL('image/png')) }; img.src = url } else onChange(ref.current!.toDataURL('image/png'))
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-10 shrink-0 flex-wrap items-center gap-1 border-b border-line bg-surface px-2">
        {([['pen', Pen, 'Bút'], ['line', Minus, 'Đường thẳng'], ['rect', Square, 'Hình chữ nhật'], ['eraser', Eraser, 'Tẩy']] as const).map(([k, I, l]) => (
          <IconButton key={k} label={l} active={tool === k} onClick={() => setTool(k)}><I size={15} /></IconButton>
        ))}
        <span className="mx-1 h-5 w-px bg-line" />
        {colors.map((c) => <button key={c} aria-label={`Màu ${c}`} onClick={() => setColor(c)} className={cn('size-5 rounded-full border-2', color === c ? 'border-fg' : 'border-transparent')} style={{ background: c }} />)}
        <label className="ml-2 flex items-center gap-1 text-2xs text-fg-2">Nét<input type="range" min={1} max={16} value={size} onChange={(e) => setSize(+e.target.value)} className="w-20 accent-[var(--primary)]" /></label>
        <span className="mx-1 h-5 w-px bg-line" />
        <IconButton label="Hoàn tác" onClick={() => { if (hist.current.length <= 1) return; const cur = hist.current.pop(); if (cur) future.current.push(cur); restore(hist.current.at(-1)) }}><Undo2 size={15} /></IconButton>
        <IconButton label="Làm lại" onClick={() => { const n = future.current.pop(); if (n) { hist.current.push(n); restore(n) } }}><Redo2 size={15} /></IconButton>
        <IconButton label="Xoá bảng" onClick={() => { restore(undefined); hist.current.push(ref.current!.toDataURL()) }}><Trash2 size={15} /></IconButton>
      </div>
      <div className="scroll-y min-h-0 flex-1 bg-surface-2 p-3">
        <canvas ref={ref} width={W} height={H} className="mx-auto block w-full max-w-[1200px] touch-none rounded-md border border-line bg-white" style={{ cursor: 'crosshair', aspectRatio: `${W}/${H}` }} aria-label="Bảng vẽ"
          onPointerDown={(e) => {
            const ctx = ref.current!.getContext('2d')!; const p = pos(e); ref.current!.setPointerCapture(e.pointerId)
            start.current = { ...p, snap: ctx.getImageData(0, 0, W, H) }
            ctx.beginPath(); ctx.moveTo(p.x, p.y)
          }}
          onPointerMove={(e) => {
            const s = start.current; if (!s) return
            const ctx = ref.current!.getContext('2d')!; const p = pos(e)
            ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = tool === 'eraser' ? size * 4 : size; ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color
            if (tool === 'pen' || tool === 'eraser') { ctx.lineTo(p.x, p.y); ctx.stroke() }
            else { ctx.putImageData(s.snap, 0, 0); ctx.beginPath(); if (tool === 'line') { ctx.moveTo(s.x, s.y); ctx.lineTo(p.x, p.y) } else ctx.rect(s.x, s.y, p.x - s.x, p.y - s.y); ctx.stroke() }
          }}
          onPointerUp={() => { if (start.current) { start.current = null; commit() } }} />
      </div>
    </div>
  )
}
