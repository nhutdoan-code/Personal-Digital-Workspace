import { useState } from 'react'
import { AlertTriangle, CloudUpload, Server } from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { useWS } from '@/store/ws'
import { download } from '@/lib/download'
import { DEMO_AUTH } from '@/lib/auth'

/**
 * v0.3.0: tells the owner where their projects live. Before the move it offers the one-time import
 * (a backup file is downloaded first); afterwards it reports sync errors.
 */
export function ServerBanner() {
  const server = useWS((s) => s.server)
  const remote = useWS((s) => s.remote)
  const err = useWS((s) => s.syncError)
  const count = useWS((s) => s.projects.length)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  if (DEMO_AUTH) return null

  const move = async () => {
    setBusy(true)
    setMsg('')
    const ws = useWS.getState()
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    download(`pdw-du-an-truoc-khi-chuyen-${stamp}.json`, JSON.stringify({ app: 'nhutdoan-pdw', kind: 'projects-backup', exported: new Date().toISOString(), projects: ws.projects }, null, 2), 'application/json')
    try {
      const n = await ws.importProjects()
      setMsg(`Đã chuyển ${n} dự án lên máy chủ.`)
      setTimeout(() => setOpen(false), 1200)
    } catch (e) {
      setMsg(`Chưa chuyển được: ${(e as Error).message}. Dữ liệu trong trình duyệt vẫn nguyên.`)
    }
    setBusy(false)
  }

  if (remote && err) {
    return (
      <div role="alert" className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-warn/40 bg-warn-soft px-3 py-2 text-sm sm:mx-6">
        <AlertTriangle size={15} className="shrink-0 text-warn" />
        <span className="flex-1">Một thay đổi chưa lưu được lên máy chủ ({err}). Danh sách đã được tải lại từ máy chủ.</span>
        <Button size="sm" onClick={() => useWS.setState({ syncError: '' })}>Đã hiểu</Button>
      </div>
    )
  }
  if (server !== 'empty') return null
  return (
    <>
      <div className="mx-4 mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary-soft px-4 py-3 sm:mx-6">
        <Server size={18} className="shrink-0 text-primary" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium">Dự án đang nằm trong trình duyệt này</p>
          <p className="text-fg-2">Chuyển {count} dự án lên máy chủ để mở trên máy khác, đính kèm file và mời cộng tác viên.</p>
        </div>
        <Button variant="primary" icon={<CloudUpload size={14} />} onClick={() => setOpen(true)}>Chuyển lên máy chủ</Button>
      </div>
      <Modal open={open} onClose={() => !busy && setOpen(false)} title="Chuyển Dự án lên máy chủ" width={500}
        footer={<><Button onClick={() => setOpen(false)} disabled={busy}>Để sau</Button><Button variant="primary" onClick={move} disabled={busy}>{busy ? 'Đang chuyển…' : 'Tải bản sao lưu và chuyển'}</Button></>}>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-fg-2">
          <li>Trước khi chuyển, trình duyệt tải về một file sao lưu JSON chứa toàn bộ {count} dự án và task.</li>
          <li>Chỉ chuyển một lần, khi máy chủ chưa có dự án nào. Sau đó máy chủ là bản chính; mọi sửa đổi lưu thẳng lên đó.</li>
          <li>Garden, Nhật ký, Career… vẫn ở trình duyệt và sẽ chuyển ở các bản v0.3.x sau.</li>
        </ul>
        {msg && <p role="status" className="mt-3 text-sm">{msg}</p>}
      </Modal>
    </>
  )
}
