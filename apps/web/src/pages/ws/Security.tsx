import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Check, Copy, Download, KeyRound, Plus, RefreshCw, ShieldCheck } from 'lucide-react'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, ButtonLink, EmptyState, Field, Input, Modal, PageHeader, Panel, Select, useConfirm } from '@/components/ui'
import { useWS } from '@/store/ws'
import { access, type AuditEntry, type AuditQuery, type Invite } from '@/lib/access'
import { DEMO_AUTH } from '@/lib/auth'
import { fmtDate, fmtDateTime } from '@/lib/format'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

/**
 * Access (v0.3.0). The owner invites collaborators into one project each (name, project, expiry,
 * revoke) and reviews the log of everything they did, with filters and a CSV export.
 */
export default function Security() {
  const t = useT()
  usePageTitle(t('Truy cập', 'Access'))
  const [params] = useSearchParams()
  const remote = useWS((s) => s.remote)
  const projects = useWS((s) => s.projects)
  const [invites, setInvites] = useState<Invite[] | null>(null)
  const [err, setErr] = useState('')
  const [open, setOpen] = useState(() => params.has('project'))
  const [fresh, setFresh] = useState<Invite | null>(null)
  const confirm = useConfirm()

  const load = useCallback(async () => {
    setErr('')
    try { setInvites(await access.invites()) }
    catch { setInvites([]); setErr(t('Không gọi được API. Trang này cần backend đang chạy (docker compose up).', 'Could not reach the API. This page needs the backend running (docker compose up).')) }
  }, [t])
  useEffect(() => { void load() }, [load])

  const stateBadge = (i: Invite) => i.state === 'active' ? <Badge tone="ok" dot>{t('Đang hiệu lực', 'Active')}</Badge> : i.state === 'revoked' ? <Badge tone="danger" dot>{t('Đã thu hồi', 'Revoked')}</Badge> : <Badge dot>{t('Hết hạn', 'Expired')}</Badge>

  return (
    <>
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: t('Truy cập', 'Access') }]} title={t('Truy cập & cộng tác', 'Access & collaboration')} impl="done"
        actions={<><Button icon={<RefreshCw size={14} />} onClick={load}>{t('Tải lại', 'Reload')}</Button><Button variant="primary" icon={<Plus size={14} />} onClick={() => setOpen(true)} disabled={DEMO_AUTH || !remote}>{t('Mời cộng tác', 'Invite a collaborator')}</Button></>} />
      <div className="mx-auto w-full max-w-[1440px] grid gap-4 p-4 sm:p-6">
        <Panel title={t('Cách hoạt động', 'How it works')} bodyClass="p-3 text-sm text-fg-2">
          <ul className="grid gap-1.5">
            <li>{t('Mỗi key mở đúng một project cho một người. Họ nhập key ở lối "Cộng tác viên" của trang mở khoá, lần đầu ghi tên của họ (tên gắn cố định với key), và vào không gian riêng của project đó; không thấy phần nào khác của workspace.', 'Each key opens exactly one project for one person. They enter it at the "Collaborator" entry of the unlock page with their name the first time (the name stays bound to the key), and land in that project\'s own space; nothing else of the workspace is visible.')}</li>
            <li>{t('Cộng tác viên được: xem tổng quan, tài liệu, task; bình luận; nhận task và đổi trạng thái task của mình; gửi, tải file; dùng công cụ chuyển đổi và phân tích. Không được sửa tài liệu chính, tạo hay xoá task, xoá project.', 'Collaborators may: read the overview, docs and tasks; comment; take tasks and change the status of their own; upload and download files; use the conversion and analysis tools. They may not edit the main docs, create or delete tasks, or delete the project.')}</li>
            <li>{t('Máy chủ kiểm tra từng thao tác; việc vượt quyền bị chặn và ghi vào nhật ký. Key chỉ hiện một lần, tự hết hạn, thu hồi lúc nào cũng được (phiên đang mở kết thúc ngay).', 'The server checks every action; anything beyond these rights is refused and logged. The key is shown once, expires on its own, and can be revoked any time (open sessions end at once).')}</li>
          </ul>
        </Panel>
        {!remote && !DEMO_AUTH && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary-soft px-4 py-3 text-sm">
            <span className="flex-1">{t('Mời cộng tác cần Dự án ở trên máy chủ. Chuyển dữ liệu ở trang Dự án trước.', 'Invites need the projects on the server. Move them from the Projects page first.')}</span>
            <ButtonLink to="/w/projects">{t('Tới trang Dự án', 'Go to Projects')}</ButtonLink>
          </div>
        )}
        {err && <p className="text-sm text-danger">{err}</p>}
        <Panel title={t('Cộng tác viên', 'Collaborators')} bodyClass="">
          {invites === null ? <p className="p-3 text-sm text-fg-3">…</p> : invites.length === 0 ? (
            <EmptyState icon={<KeyRound size={18} />} title={t('Chưa mời ai', 'No invites yet')} body={t('Mời bạn cùng nhóm, thầy hướng dẫn hoặc khách hàng vào một project.', 'Invite a teammate, a supervisor or a client into one project.')} />
          ) : (
            <div className="scroll-x"><table className="w-full min-w-[760px] text-sm">
              <thead className="bg-surface-2 text-left text-2xs text-fg-3"><tr>{[t('Người được mời', 'Invited'), 'Project', t('Hạn', 'Expires'), t('Lần vào', 'Entries'), t('Trạng thái', 'State'), ''].map((h, k) => <th key={k} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">{invites.map((i) => (
                <tr key={i.id}>
                  <td className="px-3 py-2 font-medium">{i.label}<span className="ml-2 font-mono text-2xs text-fg-3">#{i.id}</span>{i.person && i.person !== i.label && <span className="block text-xs font-normal text-fg-2">{t('Người dùng', 'Used by')}: {i.person}</span>}{i.email && <span className="block font-mono text-2xs font-normal text-fg-3">{i.email}</span>}</td>
                  <td className="px-3 py-2 text-xs text-fg-2">{i.projects.map((p) => p.name).join(', ')}</td>
                  <td className="px-3 py-2 font-mono text-xs">{fmtDate(i.expiresAt)}</td>
                  <td className="px-3 py-2 text-xs text-fg-2">{i.uses}{i.lastUsedAt ? ` · ${fmtDateTime(i.lastUsedAt)}` : ''}</td>
                  <td className="px-3 py-2">{stateBadge(i)}</td>
                  <td className="px-3 py-2 text-right">{i.state === 'active' && <Button size="sm" variant="danger" onClick={() => confirm.ask(t('Thu hồi lời mời?', 'Revoke this invite?'), t(`Key của "${i.label}" sẽ không dùng được nữa và phiên đang mở sẽ kết thúc ngay.`, `The key for "${i.label}" stops working and any open session ends at once.`), t('Thu hồi', 'Revoke'), async () => { await access.revoke(i.id); void load() })}>{t('Thu hồi', 'Revoke')}</Button>}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </Panel>
        <AuditLog projects={projects.map((p) => ({ id: p.id, name: p.name }))} invites={invites ?? []} />
      </div>
      <NewInvite open={open} initial={params.get('project') ?? ''} onClose={() => setOpen(false)} onCreated={(i) => { setOpen(false); setFresh(i); void load() }} />
      <Modal open={!!fresh} onClose={() => setFresh(null)} title={t('Key cho cộng tác viên', 'Collaborator key')} footer={<Button variant="primary" onClick={() => setFresh(null)}>{t('Đã lưu key', 'I saved the key')}</Button>}>
        {fresh && <KeyView invite={fresh} />}
      </Modal>
      {confirm.node}
    </>
  )
}

function AuditLog({ projects, invites }: { projects: { id: string; name: string }[]; invites: Invite[] }) {
  const t = useT()
  const [who, setWho] = useState('collab')
  const [project, setProject] = useState('')
  const [refused, setRefused] = useState(false)
  const [rows, setRows] = useState<AuditEntry[]>([])
  const [more, setMore] = useState(false)
  const q: AuditQuery = { actor: who || undefined, project: project || undefined, ok: refused ? false : undefined }
  const key = JSON.stringify(q)
  useEffect(() => {
    access.audit({ ...q, limit: 100 }).then((r) => { setRows(r); setMore(r.length === 100) }, () => setRows([]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  const loadMore = async () => {
    const r = await access.audit({ ...q, limit: 100, before: rows[rows.length - 1]?.id })
    setRows([...rows, ...r]); setMore(r.length === 100)
  }
  const label: Record<string, string> = {
    'owner.unlock': t('Chủ mở khoá', 'Owner unlocked'), 'owner.password': t('Đổi mật khẩu', 'Password changed'), lock: t('Thoát / khoá phiên', 'Left / locked'),
    'invite.create': t('Tạo lời mời', 'Invite created'), 'invite.revoke': t('Thu hồi lời mời', 'Invite revoked'), 'collab.enter': t('Vào project', 'Entered'), 'guest.enter': t('Khách vào (v0.2)', 'Guest entered (v0.2)'),
    'access.denied': t('Bị chặn (vượt quyền)', 'Refused (beyond rights)'), 'project.view': t('Mở project', 'Opened project'), 'project.create': t('Tạo project', 'Project created'), 'project.delete': t('Xoá project', 'Project deleted'), 'project.import': t('Chuyển dự án lên máy chủ', 'Projects moved to server'),
    'task.take': t('Nhận task', 'Took task'), 'task.release': t('Trả task', 'Let go of task'), 'task.status': t('Đổi trạng thái task', 'Task status'),
    'comment.add': t('Bình luận', 'Commented'), 'comment.delete': t('Xoá bình luận', 'Deleted comment'), 'file.upload': t('Gửi file', 'Uploaded'), 'file.download': t('Tải file', 'Downloaded'), 'file.delete': t('Xoá file', 'Deleted file'), 'tool.use': t('Dùng công cụ', 'Used a tool'),
  }
  const inviteName = (actor: string) => invites.find((i) => `collab:${i.id}` === actor || `guest:${i.id}` === actor)?.label
  const who2 = (e: AuditEntry) => e.actor === 'owner' ? t('Chủ', 'Owner') : e.actor === 'anonymous' ? (e.name ?? t('Không rõ', 'Unknown')) : `${e.name ?? '?'}${inviteName(e.actor) && inviteName(e.actor) !== e.name ? ` (${inviteName(e.actor)})` : ''}`
  const pname = (id: string | null) => (id ? projects.find((p) => p.id === id)?.name ?? id : '')
  return (
    <Panel title={t('Nhật ký', 'Log')} bodyClass=""
      actions={<a href={access.auditCsvUrl(q)} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line px-2 text-xs text-fg-2 hover:text-fg"><Download size={13} />CSV</a>}>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-2 text-xs">
        <Select value={who} onChange={(e) => setWho(e.target.value)} className="h-8 w-auto" aria-label={t('Ai', 'Who')}>
          <option value="collab">{t('Cộng tác viên', 'Collaborators')}</option><option value="owner">{t('Chủ', 'Owner')}</option><option value="anonymous">{t('Không rõ (key sai)', 'Unknown (wrong keys)')}</option><option value="">{t('Tất cả', 'Everyone')}</option>
          {invites.map((i) => <option key={i.id} value={`collab:${i.id}`}>#{i.id} {i.label}</option>)}
        </Select>
        <Select value={project} onChange={(e) => setProject(e.target.value)} className="h-8 w-auto max-w-[220px]" aria-label="Project">
          <option value="">{t('Mọi project', 'All projects')}</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        <label className="flex items-center gap-1.5"><input type="checkbox" checked={refused} onChange={(e) => setRefused(e.target.checked)} />{t('Chỉ việc bị chặn / lỗi', 'Refused / failed only')}</label>
        <span className="ml-auto text-2xs text-fg-3">{t('Không lưu IP hay thông tin trình duyệt', 'No IP or browser details are stored')}</span>
      </div>
      {rows.length === 0 ? <p className="p-3 text-sm text-fg-3">{t('Chưa có sự kiện.', 'No events yet.')}</p> : (
        <div className="scroll-x max-h-[520px] overflow-y-auto"><table className="w-full min-w-[820px] text-sm">
          <thead className="sticky top-0 bg-surface-2 text-left text-2xs text-fg-3"><tr>{[t('Lúc', 'When'), t('Ai', 'Who'), 'Project', t('Việc', 'What'), t('Chi tiết', 'Detail'), ''].map((h, k) => <th key={k} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">{rows.map((e) => (
            <tr key={e.id} className={cn(!e.ok && 'bg-danger-soft/40')}>
              <td className="px-3 py-1.5 font-mono text-xs whitespace-nowrap">{fmtDateTime(e.at)}</td>
              <td className="px-3 py-1.5 text-xs">{who2(e)}</td>
              <td className="px-3 py-1.5 text-xs text-fg-2">{pname(e.project)}</td>
              <td className="px-3 py-1.5 text-xs">{label[e.action] ?? e.action}</td>
              <td className="max-w-[320px] truncate px-3 py-1.5 font-mono text-2xs text-fg-2" title={e.target ?? ''}>{e.target ?? ''}</td>
              <td className="px-3 py-1.5">{e.ok ? <Check size={14} className="text-ok" /> : <Badge tone="danger">{t('chặn', 'refused')}</Badge>}</td>
            </tr>
          ))}</tbody>
        </table>
        {more && <div className="p-2 text-center"><Button size="sm" onClick={loadMore}>{t('Xem cũ hơn', 'Older')}</Button></div>}
        </div>
      )}
    </Panel>
  )
}

function KeyView({ invite }: { invite: Invite }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const link = `${location.origin}/unlock?collab`
  const p = invite.projects[0]?.name ?? ''
  const text = t(`Key cộng tác project ${p}: ${invite.key}\nMở ${link}, dán key, ghi tên của bạn và xác nhận. Hết hạn ngày ${fmtDate(invite.expiresAt)}.`, `Collaboration key for ${p}: ${invite.key}\nOpen ${link}, paste the key, type your name and confirm. Expires ${fmtDate(invite.expiresAt)}.`)
  return (
    <div className="grid gap-3 text-sm">
      <p className="text-fg-2">{t('Key này chỉ hiện một lần. Gửi cho', 'This key is shown once. Send it to')} <b>{invite.label}</b> {t('qua kênh riêng.', 'privately.')}</p>
      <code className="rounded-md border border-line bg-surface-2 px-3 py-3 text-center font-mono text-md tracking-wider select-all">{invite.key}</code>
      <p className="text-xs text-fg-3">Project: {p} · {t('hết hạn', 'expires')} {fmtDate(invite.expiresAt)} · {link}</p>
      <Button icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true) } catch { /* the key stays selectable */ } }}>{copied ? t('Đã chép lời nhắn', 'Message copied') : t('Chép lời nhắn kèm key', 'Copy message with the key')}</Button>
    </div>
  )
}

function NewInvite({ open, initial, onClose, onCreated }: { open: boolean; initial: string; onClose: () => void; onCreated: (i: Invite) => void }) {
  const t = useT()
  const projects = useWS((s) => s.projects)
  const [label, setLabel] = useState('')
  const [email, setEmail] = useState('')
  const [days, setDays] = useState(30)
  const [picked, setPicked] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  useEffect(() => { if (open) { setLabel(''); setEmail(''); setDays(30); setPicked(initial); setErr('') } }, [open, initial])
  const submit = async () => {
    const p = projects.find((x) => x.id === picked)
    if (!label.trim()) return setErr(t('Ghi tên người được mời.', 'Name the person you invite.'))
    if (!p) return setErr(t('Chọn một project.', 'Pick a project.'))
    setBusy(true); setErr('')
    try { onCreated(await access.create(label.trim(), { id: p.id, name: p.name }, days, email.trim())) }
    catch (e) { setErr((e as Error).message === 'email' ? t('Email chưa đúng định dạng.', 'That email does not look right.') : (e as Error).message === 'project' ? t('Project này chưa có trên máy chủ.', 'This project is not on the server.') : t('Không tạo được lời mời.', 'Could not create the invite.')) }
    finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title={t('Mời cộng tác viên', 'Invite a collaborator')} width={560}
      footer={<><Button onClick={onClose}>{t('Huỷ', 'Cancel')}</Button><Button variant="primary" icon={<ShieldCheck size={14} />} onClick={submit} disabled={busy}>{t('Tạo key', 'Create key')}</Button></>}>
      <div className="grid gap-3">
        <Field label={t('Tên người được mời', 'Who you invite')} hint={t('Hiện trong project và nhật ký, ví dụ "Thầy hướng dẫn" hoặc tên bạn cùng nhóm.', 'Shown in the project and the log, e.g. "Thesis supervisor" or a teammate\'s name.')}><Input value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} /></Field>
        <Field label={t('Email GitHub (không bắt buộc)', 'GitHub email (optional)')} hint={t('Dùng để GitHub ghi công người này trong commit (Co-authored-by). Chỉ bạn thấy email này.', 'Lets GitHub credit this person in commits (Co-authored-by). Only you see it.')}><Input type="email" value={email} maxLength={254} onChange={(e) => setEmail(e.target.value)} placeholder="ten@example.com" autoComplete="off" /></Field>
        <Field label={t('Hiệu lực', 'Valid for')}><Select value={days} onChange={(e) => setDays(Number(e.target.value))}>{[1, 7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} {t('ngày', d === 1 ? 'day' : 'days')}</option>)}</Select></Field>
        <div>
          <p className="mb-1.5 text-xs font-medium text-fg-2">{t('Project (một project cho mỗi key)', 'Project (one per key)')}</p>
          <div className="grid max-h-[240px] gap-1 overflow-y-auto rounded-md border border-line p-1.5" role="radiogroup">
            {projects.map((p) => (
              <label key={p.id} className={cn('flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm', picked === p.id ? 'bg-primary/10' : 'hover:bg-surface-2')}>
                <input type="radio" name="invite-project" checked={picked === p.id} onChange={() => setPicked(p.id)} />{p.name}
              </label>
            ))}
          </div>
        </div>
        {err && <p className="text-xs text-danger">{err}</p>}
      </div>
    </Modal>
  )
}
