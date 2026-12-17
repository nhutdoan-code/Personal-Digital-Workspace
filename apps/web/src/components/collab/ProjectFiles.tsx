import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, FileText, Trash2, Upload } from 'lucide-react'
import { EmptyState, IconButton, Progress, useConfirm } from '@/components/ui'
import { projectsApi, type FileList, type FileMeta } from '@/lib/projects'
import { fmtBytes } from '@/lib/download'
import { fmtDateTime } from '@/lib/format'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

/**
 * Project files (v0.3.0): upload (drag and drop or picker), download, delete. Collaborators may delete
 * only their own uploads; the server enforces it and logs every upload and download.
 */
export function ProjectFiles({ projectId, me }: { projectId: string; me: string }) {
  const t = useT()
  const [data, setData] = useState<FileList | null>(null)
  const [queue, setQueue] = useState<{ name: string; p: number; err?: string }[]>([])
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const { ask, node } = useConfirm()
  const load = useCallback(() => projectsApi.files(projectId).then(setData, () => setData(null)), [projectId])
  useEffect(() => { void load() }, [load])

  const errText = (code: string) => code === 'too_large' ? t('quá giới hạn dung lượng', 'over the size limit') : code === 'project_full' ? t('project đã đầy dung lượng', 'project storage is full') : code === 'forbidden' ? t('không có quyền', 'not allowed') : code

  const send = async (files: File[]) => {
    for (const f of files) {
      if (data && f.size > data.maxFile) { setQueue((q) => [...q, { name: f.name, p: 0, err: errText('too_large') }]); continue }
      setQueue((q) => [...q, { name: f.name, p: 0 }])
      try {
        await projectsApi.upload(projectId, f, (p) => setQueue((q) => q.map((x) => (x.name === f.name && !x.err ? { ...x, p } : x))))
        setQueue((q) => q.filter((x) => x.name !== f.name || x.err))
      } catch (e) {
        setQueue((q) => q.map((x) => (x.name === f.name && !x.err ? { ...x, err: errText((e as Error).message) } : x)))
      }
    }
    void load()
  }
  const remove = (f: FileMeta) => ask(t('Xoá file?', 'Delete file?'), `${f.name} — ${t('file sẽ biến mất khỏi project; nhật ký vẫn giữ dấu vết.', 'it disappears from the project; the log keeps a record.')}`, t('Xoá', 'Delete'), async () => {
    try { await projectsApi.removeFile(projectId, f.id); void load() } catch (e) { setQueue((q) => [...q, { name: f.name, p: 0, err: errText((e as Error).message) }]) }
  })

  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); void send([...e.dataTransfer.files]) }}
        className={cn('flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors', drag ? 'border-primary bg-primary-soft' : 'border-line-strong bg-surface')}>
        <Upload size={22} className="text-fg-3" />
        <p className="text-sm">{t('Kéo file vào đây hoặc', 'Drop files here or')} <button className="font-medium text-primary hover:underline" onClick={() => input.current?.click()}>{t('chọn file', 'choose files')}</button></p>
        {data && <p className="text-2xs text-fg-3">{t('Tối đa', 'Up to')} {fmtBytes(data.maxFile)} {t('mỗi file', 'per file')} · {t('đã dùng', 'used')} {fmtBytes(data.used)} / {fmtBytes(data.maxProject)}</p>}
        <input ref={input} type="file" multiple hidden onChange={(e) => { void send([...(e.target.files ?? [])]); e.target.value = '' }} />
      </div>
      {queue.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {queue.map((q, i) => (
            <li key={q.name + i} className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2 text-xs">
              <span className="min-w-0 flex-1 truncate">{q.name}</span>
              {q.err ? <span className="text-danger">{q.err}</span> : <div className="w-32"><Progress value={Math.round(q.p * 100)} /></div>}
              {q.err && <button className="text-fg-3 hover:text-fg" onClick={() => setQueue((x) => x.filter((_, j) => j !== i))}>{t('Ẩn', 'Dismiss')}</button>}
            </li>
          ))}
        </ul>
      )}
      {data && data.files.length === 0 && <div className="mt-3 rounded-lg border border-line bg-surface"><EmptyState icon={<FileText size={26} />} title={t('Chưa có file', 'No files yet')} /></div>}
      {data && data.files.length > 0 && (
        <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-surface">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-surface-2 text-left text-2xs text-fg-3"><tr><th className="px-3 py-2 font-medium">{t('Tên', 'Name')}</th><th className="px-3 py-2 font-medium">{t('Dung lượng', 'Size')}</th><th className="px-3 py-2 font-medium">{t('Người gửi', 'By')}</th><th className="px-3 py-2 font-medium">{t('Lúc', 'When')}</th><th /></tr></thead>
            <tbody className="divide-y divide-line">
              {data.files.map((f) => (
                <tr key={f.id} className="group">
                  <td className="max-w-[280px] truncate px-3 py-2" title={`SHA-256 ${f.sha256}`}>{f.name}</td>
                  <td className="px-3 py-2 font-mono text-xs text-fg-2">{fmtBytes(f.size)}</td>
                  <td className="px-3 py-2 text-xs">{f.authorName}</td>
                  <td className="px-3 py-2 font-mono text-2xs text-fg-3">{fmtDateTime(f.createdAt)}</td>
                  <td className="px-2 py-1.5 text-right whitespace-nowrap">
                    <a href={projectsApi.fileUrl(projectId, f.id)} download={f.name} className="inline-grid size-7 place-items-center rounded-md text-fg-2 hover:bg-surface-2 hover:text-fg" aria-label={t('Tải về', 'Download')} title={t('Tải về', 'Download')}><Download size={14} /></a>
                    {(me === 'owner' || f.author === me) && <IconButton label={t('Xoá file', 'Delete file')} onClick={() => remove(f)}><Trash2 size={13} /></IconButton>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {node}
    </div>
  )
}
