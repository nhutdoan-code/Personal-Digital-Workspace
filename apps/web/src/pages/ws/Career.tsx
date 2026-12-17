import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ArrowDown, ArrowUp, Columns3, Copy, Eye, EyeOff, List, Plus, Printer, Trash2 } from 'lucide-react'
import { useWS } from '@/store/ws'
import { usePageTitle } from '@/components/shell/WorkspaceShell'
import { Badge, Button, Drawer, EmptyState, Field, IconButton, Input, JobStatusBadge, Meta, PageHeader, Segmented, Select, Tabs, Textarea, Toolbar, jobStatusLabel, useConfirm } from '@/components/ui'
import type { Cv, CvSectionKey, CvVersion, Job, JobStatus, Project } from '@/data/types'
import { fmtDate } from '@/lib/format'
import { uid } from '@/lib/storage'
import { cn } from '@/lib/cn'

const sectionLabel: Record<CvSectionKey, string> = { summary: 'Tóm tắt', education: 'Học vấn', experience: 'Kinh nghiệm', projects: 'Dự án', skills: 'Kỹ năng', languages: 'Ngôn ngữ', certifications: 'Chứng chỉ', activities: 'Hoạt động' }

export default function Career() {
  usePageTitle('Career & CV')
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as 'cv' | 'jobs') ?? 'cv'
  const jobs = useWS((s) => s.jobs)
  return (
    <div className="flex min-h-full flex-col">
      <PageHeader crumbs={[{ label: 'Workspace', to: '/w' }, { label: 'Career & CV' }]} title="Career & CV" impl="partial" implNote="Xuất PDF qua hộp thoại in của trình duyệt; DOCX và AI đối chiếu JD chưa có."
        meta={<span>{jobs.filter((j) => !['rejected', 'withdrawn'].includes(j.status)).length} đơn đang theo dõi</span>}>
        <Tabs value={tab} onChange={(t) => setParams(t === 'cv' ? {} : { tab: t }, { replace: true })} tabs={[{ key: 'cv', label: 'CV Builder' }, { key: 'jobs', label: 'Ứng tuyển', count: jobs.length }]} />
      </PageHeader>
      {tab === 'cv' ? <CvBuilder /> : <JobTracker />}
    </div>
  )
}

/* ---------------- CV Builder ---------------- */
function CvBuilder() {
  const { cv, cvVersions, projects, updateCv, updateVersion, duplicateVersion } = useWS()
  const [vid, setVid] = useState(cvVersions[0]?.id)
  const [sec, setSec] = useState<CvSectionKey | 'info'>('info')
  const [msg, setMsg] = useState('')
  const v = cvVersions.find((x) => x.id === vid) ?? cvVersions[0]
  const move = (k: CvSectionKey, d: -1 | 1) => {
    const o = [...v.order]; const i = o.indexOf(k); const j = i + d; if (j < 0 || j >= o.length) return
    ;[o[i], o[j]] = [o[j], o[i]]; updateVersion(v.id, { order: o })
  }
  const toggleHidden = (k: CvSectionKey) => updateVersion(v.id, { hidden: v.hidden.includes(k) ? v.hidden.filter((x) => x !== k) : [...v.hidden, k] })
  const print = () => { try { window.print(); setMsg('Đã mở hộp thoại in. Chọn “Lưu dưới dạng PDF”.') } catch { setMsg('Trình duyệt chặn in trong khung này. Hãy mở bản deploy để xuất PDF.') } }
  const copyText = async () => { try { await navigator.clipboard.writeText(cvToText(cv, v, projects)); setMsg('Đã chép CV dạng văn bản.') } catch { setMsg('Không chép được vào clipboard.') } }

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(380px,460px)_minmax(0,1fr)]">
      <div className="border-b border-line bg-surface lg:border-r lg:border-b-0">
        <div className="flex flex-wrap items-end gap-2 border-b border-line p-3">
          <Field label="Phiên bản CV" className="min-w-0 flex-1"><Select value={v.id} onChange={(e) => setVid(e.target.value)}>{cvVersions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
          <Button icon={<Copy size={14} />} onClick={() => setVid(duplicateVersion(v.id))}>Nhân bản</Button>
        </div>
        <div className="grid gap-px p-2">
          <button onClick={() => setSec('info')} className={cn('flex h-8 items-center rounded-md px-2 text-left text-sm', sec === 'info' ? 'bg-primary-soft font-medium text-primary' : 'hover:bg-surface-2')}>Thông tin cá nhân & phiên bản</button>
          <p className="mt-2 px-2 pb-1 text-2xs font-medium text-fg-3">Các mục (thứ tự trên CV)</p>
          {v.order.map((k, i) => (
            <div key={k} className={cn('group flex h-8 items-center gap-1 rounded-md pr-1', sec === k ? 'bg-primary-soft' : 'hover:bg-surface-2')}>
              <button onClick={() => setSec(k)} className={cn('flex-1 px-2 text-left text-sm', sec === k && 'font-medium text-primary', v.hidden.includes(k) && 'text-fg-3 line-through')}>{sectionLabel[k]}</button>
              <IconButton label="Lên" className="size-6" disabled={i === 0} onClick={() => move(k, -1)}><ArrowUp size={13} /></IconButton>
              <IconButton label="Xuống" className="size-6" disabled={i === v.order.length - 1} onClick={() => move(k, 1)}><ArrowDown size={13} /></IconButton>
              <IconButton label={v.hidden.includes(k) ? 'Hiện mục' : 'Ẩn mục'} className="size-6" onClick={() => toggleHidden(k)}>{v.hidden.includes(k) ? <EyeOff size={13} /> : <Eye size={13} />}</IconButton>
            </div>
          ))}
        </div>
        <div className="border-t border-line p-3"><SectionEditor sec={sec} cv={cv} v={v} projects={projects} updateCv={updateCv} updateVersion={updateVersion} /></div>
      </div>
      <div className="min-w-0 bg-bg">
        <Toolbar className="bg-bg">
          <span className="text-xs text-fg-2">Xem trước trực tiếp · A4</span>
          {msg && <Badge tone="info">{msg}</Badge>}
          <div className="ml-auto flex gap-2">
            <Button icon={<Copy size={14} />} onClick={copyText}>Chép văn bản</Button>
            <Button variant="primary" icon={<Printer size={14} />} onClick={print}>Xuất PDF</Button>
            <Button disabled title="Chưa triển khai">DOCX</Button>
          </div>
        </Toolbar>
        <FitWidth><CvPreview cv={cv} v={v} projects={projects} /></FitWidth>
      </div>
    </div>
  )
}

/** Scales the fixed-width A4 preview down to fit the available column. */
function FitWidth({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(1)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(() => setK(Math.min(1, (el.clientWidth - 32) / 794)))
    ro.observe(el); return () => ro.disconnect()
  }, [])
  return <div ref={ref} className="p-4 sm:p-6"><div style={{ zoom: k }}>{children}</div></div>
}

function ListEditor({ items, onChange, label }: { items: string[]; onChange: (x: string[]) => void; label: string }) {
  return <Field label={label} hint="Mỗi dòng một mục"><Textarea rows={5} defaultValue={items.join('\n')} onBlur={(e) => onChange(e.target.value.split('\n').map((x) => x.trim()).filter(Boolean))} /></Field>
}

function SectionEditor({ sec, cv, v, projects, updateCv, updateVersion }: { sec: CvSectionKey | 'info'; cv: Cv; v: CvVersion; projects: Project[]; updateCv: (p: Partial<Cv>) => void; updateVersion: (id: string, p: Partial<CvVersion>) => void }) {
  if (sec === 'info') return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Tên phiên bản"><Input value={v.name} onChange={(e) => updateVersion(v.id, { name: e.target.value })} /></Field>
      <Field label="Vị trí mục tiêu"><Input value={v.target} onChange={(e) => updateVersion(v.id, { target: e.target.value })} /></Field>
      <Field label="Họ tên"><Input value={cv.name} onChange={(e) => updateCv({ name: e.target.value })} /></Field>
      <Field label="Chức danh"><Input value={cv.title} onChange={(e) => updateCv({ title: e.target.value })} /></Field>
      <Field label="Email"><Input type="email" value={cv.email} onChange={(e) => updateCv({ email: e.target.value })} /></Field>
      <Field label="Điện thoại"><Input value={cv.phone} onChange={(e) => updateCv({ phone: e.target.value })} /></Field>
      <Field label="Địa điểm" className="sm:col-span-2"><Input value={cv.location} onChange={(e) => updateCv({ location: e.target.value })} /></Field>
      <ListEditor label="Liên kết (Nhãn | URL)" items={cv.links.map((l) => `${l.label} | ${l.url}`)} onChange={(x) => updateCv({ links: x.map((s) => { const [label, url] = s.split('|').map((y) => y.trim()); return { label, url: url ?? '' } }) })} />
    </div>
  )
  if (sec === 'summary') return <Field label={`Tóm tắt cho “${v.name}”`} hint="Mỗi phiên bản có tóm tắt riêng."><Textarea rows={6} value={v.summary} onChange={(e) => updateVersion(v.id, { summary: e.target.value })} /></Field>
  if (sec === 'projects') return (
    <fieldset><legend className="mb-2 text-xs font-medium text-fg-2">Dự án đưa vào phiên bản này</legend>
      {projects.map((p) => (
        <label key={p.id} className="flex items-center gap-2 py-1 text-sm">
          <input type="checkbox" className="accent-[var(--primary)]" checked={v.projectIds.includes(p.id)} onChange={() => updateVersion(v.id, { projectIds: v.projectIds.includes(p.id) ? v.projectIds.filter((x) => x !== p.id) : [...v.projectIds, p.id] })} />
          {p.name}<span className="text-2xs text-fg-3">{p.stack.slice(0, 3).join(', ')}</span>
        </label>
      ))}
      <p className="mt-2 text-2xs text-fg-3">Nội dung dự án lấy từ module Dự án (mô tả, vai trò, stack).</p>
    </fieldset>
  )
  if (sec === 'skills') return <ListEditor label="Kỹ năng (Nhóm: mục, mục)" items={cv.skills.map((s) => `${s.group}: ${s.items.join(', ')}`)} onChange={(x) => updateCv({ skills: x.map((s) => { const [g, rest = ''] = s.split(':'); return { group: g.trim(), items: rest.split(',').map((y) => y.trim()).filter(Boolean) } }) })} />
  if (sec === 'education') return <ListEditor label="Học vấn (Trường | Bằng | Năm | Chi tiết)" items={cv.education.map((e) => [e.school, e.degree, e.years, e.detail].join(' | '))} onChange={(x) => updateCv({ education: x.map((s) => { const [school, degree = '', years = '', detail = ''] = s.split('|').map((y) => y.trim()); return { school, degree, years, detail } }) })} />
  if (sec === 'experience') return <ListEditor label="Kinh nghiệm (Vai trò | Nơi | Năm | ý 1; ý 2)" items={cv.experience.map((e) => [e.role, e.org, e.years, e.bullets.join('; ')].join(' | '))} onChange={(x) => updateCv({ experience: x.map((s) => { const [role, org = '', years = '', b = ''] = s.split('|').map((y) => y.trim()); return { role, org, years, bullets: b.split(';').map((y) => y.trim()).filter(Boolean) } }) })} />
  return <ListEditor label={sectionLabel[sec]} items={cv[sec]} onChange={(x) => updateCv({ [sec]: x } as Partial<Cv>)} />
}

function CvPreview({ cv, v, projects }: { cv: Cv; v: CvVersion; projects: Project[] }) {
  const H = ({ children }: { children: React.ReactNode }) => <h3 className="mt-5 mb-2 border-b border-[#d5dbd5] pb-1 text-[11px] font-semibold tracking-[0.04em] text-[#245744] uppercase">{children}</h3>
  const chosen = v.projectIds.map((id) => projects.find((p) => p.id === id)).filter(Boolean) as Project[]
  const body: Record<CvSectionKey, React.ReactNode> = {
    summary: v.summary && <p>{v.summary}</p>,
    education: cv.education.map((e) => <div key={e.school} className="mb-2"><div className="flex justify-between gap-4"><b>{e.degree}</b><span className="text-[#6f7972]">{e.years}</span></div><div>{e.school}</div>{e.detail && <div className="text-[#6f7972]">{e.detail}</div>}</div>),
    experience: cv.experience.map((e) => <div key={e.role} className="mb-2"><div className="flex justify-between gap-4"><b>{e.role} · {e.org}</b><span className="text-[#6f7972]">{e.years}</span></div><ul className="list-disc pl-4">{e.bullets.map((b) => <li key={b}>{b}</li>)}</ul></div>),
    projects: chosen.map((p) => <div key={p.id} className="mb-2"><div className="flex justify-between gap-4"><b>{p.name}</b><span className="text-[#6f7972]">{p.start.slice(0, 4)}</span></div><div>{p.summary}</div><div className="text-[#6f7972]">{p.role} · {p.stack.join(', ')}</div></div>),
    skills: cv.skills.map((s) => <div key={s.group}><b>{s.group}:</b> {s.items.join(', ')}</div>),
    languages: cv.languages.map((l) => <div key={l}>{l}</div>),
    certifications: cv.certifications.length ? cv.certifications.map((l) => <div key={l}>{l}</div>) : null,
    activities: cv.activities.length ? cv.activities.map((l) => <div key={l}>{l}</div>) : null,
  }
  return (
    <div id="cv-print" className="mx-auto w-[794px] max-w-none bg-white px-12 py-10 text-[12.5px] leading-[1.5] text-[#202723]" style={{ minHeight: 1123, boxShadow: 'var(--shadow)' }}>
      <h2 className="text-[24px] font-semibold tracking-[-0.01em]">{cv.name}</h2>
      <p className="text-[14px] text-[#245744]">{cv.title}</p>
      <p className="mt-1 text-[11.5px] text-[#6f7972]">{[cv.email, cv.phone, cv.location, ...cv.links.map((l) => `${l.label}: ${l.url}`)].filter(Boolean).join('  ·  ')}</p>
      {v.order.filter((k) => !v.hidden.includes(k) && body[k] && !(Array.isArray(body[k]) && (body[k] as unknown[]).length === 0)).map((k) => <section key={k}><H>{sectionLabel[k]}</H>{body[k]}</section>)}
    </div>
  )
}

function cvToText(cv: Cv, v: CvVersion, projects: Project[]) {
  const out = [cv.name, cv.title, [cv.email, cv.phone, cv.location].filter(Boolean).join(' · '), '']
  for (const k of v.order) {
    if (v.hidden.includes(k)) continue
    out.push(sectionLabel[k].toUpperCase())
    if (k === 'summary') out.push(v.summary)
    if (k === 'education') cv.education.forEach((e) => out.push(`${e.degree} — ${e.school} (${e.years})`))
    if (k === 'experience') cv.experience.forEach((e) => out.push(`${e.role} — ${e.org} (${e.years})`, ...e.bullets.map((b) => `- ${b}`)))
    if (k === 'projects') v.projectIds.forEach((id) => { const p = projects.find((x) => x.id === id); if (p) out.push(`${p.name}: ${p.summary} [${p.stack.join(', ')}]`) })
    if (k === 'skills') cv.skills.forEach((s) => out.push(`${s.group}: ${s.items.join(', ')}`))
    if (k === 'languages' || k === 'certifications' || k === 'activities') out.push(...cv[k])
    out.push('')
  }
  return out.join('\n')
}

/* ---------------- Job tracker ---------------- */
const statuses = Object.keys(jobStatusLabel) as JobStatus[]
const blank = (): Job => ({ id: uid('j'), company: '', position: '', link: '', status: 'interested', contact: '', notes: '', cvVersion: 'fullstack' })

function JobTracker() {
  const { jobs, cvVersions, upsertJob, deleteJob } = useWS()
  const [view, setView] = useState<'list' | 'kanban'>('list')
  const [edit, setEdit] = useState<Job | null>(null)
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState<'all' | JobStatus>('all')
  const confirm = useConfirm()
  const shown = jobs.filter((j) => filter === 'all' || j.status === filter)
  const save = () => {
    if (!edit) return
    if (!edit.company.trim() || !edit.position.trim()) return setErr('Cần nhập công ty và vị trí')
    upsertJob(edit); setEdit(null); setErr('')
  }
  const cvName = (id: string) => cvVersions.find((v) => v.id === id)?.name ?? '—'

  return (
    <>
      <Toolbar>
        <Select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="h-8 w-auto" aria-label="Lọc trạng thái"><option value="all">Mọi trạng thái</option>{statuses.map((s) => <option key={s} value={s}>{jobStatusLabel[s]}</option>)}</Select>
        <Segmented label="Kiểu xem" value={view} onChange={setView} options={[{ key: 'list', label: 'Bảng', icon: <List size={14} /> }, { key: 'kanban', label: 'Kanban', icon: <Columns3 size={14} /> }]} />
        <Button variant="primary" className="ml-auto" icon={<Plus size={15} />} onClick={() => setEdit(blank())}>Thêm đơn</Button>
      </Toolbar>
      <div className="p-4 sm:p-6">
        {shown.length === 0 ? <EmptyState title="Chưa có đơn ứng tuyển" body="Thêm vị trí bạn quan tâm để theo dõi hạn nộp, phỏng vấn và phiên bản CV đã gửi." /> : view === 'list' ? (
          <div className="scroll-x rounded-lg border border-line bg-surface">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="border-b border-line bg-surface-2 text-left text-2xs text-fg-3"><tr>{['Công ty', 'Vị trí', 'Trạng thái', 'Ngày nộp', 'Hạn', 'Phỏng vấn', 'CV', 'Ghi chú', ''].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {shown.map((j) => (
                  <tr key={j.id} className="cursor-pointer hover:bg-surface-2" onClick={() => setEdit(j)}>
                    <td className="px-3 py-2.5 font-medium">{j.company}</td><td className="px-3">{j.position}</td><td className="px-3"><JobStatusBadge s={j.status} /></td>
                    <td className="px-3"><Meta>{fmtDate(j.applied)}</Meta></td><td className="px-3"><Meta>{fmtDate(j.deadline)}</Meta></td><td className="px-3"><Meta>{fmtDate(j.interview)}</Meta></td>
                    <td className="px-3 text-xs text-fg-2">{cvName(j.cvVersion)}</td><td className="max-w-[220px] truncate px-3 text-xs text-fg-2">{j.notes}</td>
                    <td className="px-2" onClick={(e) => e.stopPropagation()}><IconButton label="Xoá" onClick={() => confirm.ask('Xoá đơn ứng tuyển?', `${j.position} — ${j.company}`, 'Xoá', () => deleteJob(j.id))}><Trash2 size={14} /></IconButton></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="scroll-x grid auto-cols-[220px] grid-flow-col gap-3 pb-2">
            {statuses.map((s) => (
              <section key={s} className="flex min-h-[220px] flex-col rounded-lg border border-line bg-surface-2/50" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const j = jobs.find((x) => x.id === e.dataTransfer.getData('text/job')); if (j) upsertJob({ ...j, status: s }) }}>
                <header className="flex h-9 items-center px-3"><JobStatusBadge s={s} /><span className="ml-auto font-mono text-2xs text-fg-3">{jobs.filter((j) => j.status === s).length}</span></header>
                <div className="space-y-2 p-2">
                  {jobs.filter((j) => j.status === s).map((j) => (
                    <button key={j.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/job', j.id)} onClick={() => setEdit(j)} className="block w-full rounded-md border border-line bg-surface p-2.5 text-left hover:border-line-strong">
                      <p className="text-sm font-medium">{j.position}</p><p className="text-xs text-fg-2">{j.company}</p>
                      {(j.deadline || j.interview) && <p className="mt-1 font-mono text-2xs text-warn">{j.interview ? `PV ${fmtDate(j.interview)}` : `Hạn ${fmtDate(j.deadline)}`}</p>}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
      <Drawer open={!!edit} onClose={() => { setEdit(null); setErr('') }} title={edit && jobs.some((j) => j.id === edit.id) ? 'Sửa đơn ứng tuyển' : 'Đơn ứng tuyển mới'} width={420}>
        {edit && (
          <form className="grid gap-3 p-4" onSubmit={(e) => { e.preventDefault(); save() }}>
            <Field label="Công ty" error={err && !edit.company.trim() ? err : undefined}><Input value={edit.company} onChange={(e) => setEdit({ ...edit, company: e.target.value })} /></Field>
            <Field label="Vị trí" error={err && !edit.position.trim() ? err : undefined}><Input value={edit.position} onChange={(e) => setEdit({ ...edit, position: e.target.value })} /></Field>
            <Field label="Link tin tuyển dụng / JD"><Input value={edit.link} onChange={(e) => setEdit({ ...edit, link: e.target.value })} placeholder="https://" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Trạng thái"><Select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as JobStatus })}>{statuses.map((s) => <option key={s} value={s}>{jobStatusLabel[s]}</option>)}</Select></Field>
              <Field label="CV đã gửi"><Select value={edit.cvVersion} onChange={(e) => setEdit({ ...edit, cvVersion: e.target.value })}>{cvVersions.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</Select></Field>
              <Field label="Ngày nộp"><Input type="date" value={edit.applied ?? ''} onChange={(e) => setEdit({ ...edit, applied: e.target.value })} /></Field>
              <Field label="Hạn nộp"><Input type="date" value={edit.deadline ?? ''} onChange={(e) => setEdit({ ...edit, deadline: e.target.value })} /></Field>
              <Field label="Phỏng vấn"><Input type="date" value={edit.interview ?? ''} onChange={(e) => setEdit({ ...edit, interview: e.target.value })} /></Field>
              <Field label="Liên hệ"><Input value={edit.contact} onChange={(e) => setEdit({ ...edit, contact: e.target.value })} /></Field>
            </div>
            <Field label="Ghi chú / câu hỏi phỏng vấn / follow-up"><Textarea rows={5} value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><Button type="button" onClick={() => setEdit(null)}>Huỷ</Button><Button variant="primary" type="submit">Lưu</Button></div>
          </form>
        )}
      </Drawer>
      {confirm.node}
    </>
  )
}
