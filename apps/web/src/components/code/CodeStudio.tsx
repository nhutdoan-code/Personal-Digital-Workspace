import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ChevronDown, ChevronRight, CloudDownload, Download, FilePlus2, FileText, Folder, FolderUp, GitBranch, GitCommitHorizontal, GitMerge, History as HistoryIcon, Lock, Plus, RefreshCw, Search, TerminalSquare, Trash2, Undo2, Upload } from 'lucide-react'
import type { Task } from '@/data/types'
import { codeApi, codeError, personColor, type Branch, type Changes, type CodeActivity, type CodeStatus, type FileBody, type LogEntry, type TreeFile } from '@/lib/code'
import { LiveEditor, type Peer } from '@/components/code/LiveEditor'
import { BrandIcon } from '@/components/BrandIcon'
import { Badge, Button, EmptyState, IconButton, Input, Modal, Textarea, useConfirm } from '@/components/ui'
import { fmtDateTime } from '@/lib/format'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

/**
 * Studio code (v0.4.0), shared by the owner's project page and the collaborator space.
 * me.actor is "owner" or "collab:<id>"; the server decides every action anyway.
 */
type Me = { actor: string; name: string; owner: boolean }

const SKIP = /(^|\/)(node_modules|\.git|dist|build|target|\.venv|__pycache__)\//

export default function CodeStudio({ projectId, tasks, me }: { projectId: string; tasks: Task[]; me: Me }) {
  const t = useT()
  const [sp, setSp] = useSearchParams()
  const [st, setSt] = useState<CodeStatus | null>(null)
  const [err, setErr] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState('')
  const load = useCallback(() => codeApi.status(projectId).then(setSt, (e) => setErr(codeError(e, t))), [projectId, t])
  useEffect(() => { void load() }, [load])

  if (!st) return <div className="h-40 animate-pulse rounded-lg bg-surface-2" aria-label={t('Đang tải', 'Loading')}>{err && <p className="p-4 text-sm text-danger">{err}</p>}</div>
  if (!st.connected) return <Connect projectId={projectId} st={st} onDone={setSt} />

  const branch = sp.get('branch') && st.branches?.some((b) => b.name === sp.get('branch')) ? sp.get('branch')! : st.defaultBranch!
  const setBranch = (b: string) => { const n = new URLSearchParams(sp); n.set('branch', b); n.delete('file'); setSp(n, { replace: true }) }
  const run = async (label: string, f: () => Promise<unknown>) => {
    setBusy(label); setErr(''); setNote('')
    try { await f() } catch (e) { setErr(codeError(e, t)) }
    setBusy('')
  }

  return (
    <Workspace key={branch} projectId={projectId} st={st} branch={branch} setBranch={setBranch} tasks={tasks} me={me}
      reload={load} run={run} busy={busy} err={err} note={note} setNote={setNote} setErr={setErr} />
  )
}

/* ---------------- connect ---------------- */

function Connect({ projectId, st, onDone }: { projectId: string; st: CodeStatus; onDone: (s: CodeStatus) => void }) {
  const t = useT()
  const [url, setUrl] = useState(st.projectRepo ?? '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (!st.canConnect) return (
    <div className="rounded-lg border border-line bg-surface"><EmptyState icon={<BrandIcon kind="github" size={28} />} title={t('Project chưa nối repo GitHub', 'This project has no GitHub repo yet')} body={t('Chủ workspace cần nối repo trước, sau đó bạn mở được code, làm trên nhánh của task và commit.', 'The owner connects a repo first; then you can open the code, work on your task branch and commit.')} /></div>
  )
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="rounded-lg border border-line bg-surface p-4">
        <h2 className="mb-1 flex items-center gap-2 text-md font-semibold"><BrandIcon kind="github" size={18} />{t('Nối repo GitHub cho project', 'Connect a GitHub repo')}</h2>
        <p className="mb-3 text-sm text-fg-2">{t('Máy chủ tải repo về một lần (bản sao trên máy chủ). Sau đó mọi người trong project mở code ngay trên web, mỗi task một nhánh, sửa cùng lúc và commit lên GitHub bằng một nút.', 'The server clones the repo once. Then everyone in the project opens the code on the web, one branch per task, edits together and commits to GitHub with one button.')}</p>
        <form className="flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { onDone(await codeApi.connect(projectId, url.trim())) } catch (x) { setErr(codeError(x, t)) } setBusy(false) }}>
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/<chủ>/<repo>" aria-label={t('Đường dẫn repo', 'Repo URL')} className="min-w-[260px] flex-1 font-mono text-xs" />
          <Button type="submit" variant="primary" icon={<BrandIcon kind="github" size={14} />} disabled={busy || !url.trim()}>{busy ? t('Đang tải repo…', 'Cloning…') : t('Nối repo', 'Connect')}</Button>
        </form>
        {err && <p role="alert" className="mt-2 text-sm text-danger">{err}</p>}
      </section>
      <aside className="rounded-lg border border-line bg-surface p-4 text-sm">
        <h3 className="mb-2 font-semibold">{t('Token GitHub', 'GitHub token')} {st.hasToken ? <Badge tone="ok">{t('đã có', 'set')}</Badge> : <Badge tone="warn">{t('chưa có', 'missing')}</Badge>}</h3>
        <p className="text-fg-2">{t('Repo công khai đọc được không cần token. Để commit (và để đọc repo riêng tư) cần một fine-grained token, chỉ cho đúng repo này, quyền Contents: Read and write.', 'Public repos can be read without a token. To commit (and to read a private repo) you need a fine-grained token for this repo only, with Contents: Read and write.')}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-fg-2">
          <li>GitHub → Settings → Developer settings → Fine-grained tokens → Generate.</li>
          <li>{t('Repository access: Only select repositories → repo của project.', 'Repository access: Only select repositories → the project repo.')}</li>
          <li>{t('Permissions → Contents: Read and write.', 'Permissions → Contents: Read and write.')}</li>
          <li>{t('Ghi vào file .env trên máy chủ:', 'Put it in .env on the server:')} <code className="font-mono">GITHUB_TOKEN_{projectId.toUpperCase().replace(/-/g, '_')}=…</code></li>
          <li><code className="font-mono">docker compose up -d</code></li>
        </ol>
        <p className="mt-2 text-2xs text-fg-3">{t('Token chỉ nằm trên máy chủ, không bao giờ gửi tới trình duyệt.', 'The token stays on the server, never sent to a browser.')}</p>
      </aside>
    </div>
  )
}

/* ---------------- workspace ---------------- */

type WsProps = {
  projectId: string; st: CodeStatus; branch: string; setBranch: (b: string) => void; tasks: Task[]; me: Me
  reload: () => Promise<void>; run: (label: string, f: () => Promise<unknown>) => Promise<void>
  busy: string; err: string; note: string; setNote: (s: string) => void; setErr: (s: string) => void
}

function Workspace({ projectId, st, branch, setBranch, tasks, me, reload, run, busy, err, note, setNote, setErr }: WsProps) {
  const t = useT()
  const [sp, setSp] = useSearchParams()
  const info = st.branches!.find((b) => b.name === branch)!
  const writable = info.writable
  const [tree, setTree] = useState<TreeFile[] | null>(null)
  const [changes, setChanges] = useState<Changes | null>(null)
  const [file, setFile] = useState<FileBody | null>(null)
  const [peers, setPeers] = useState<Peer[]>([])
  const [vs, setVs] = useState(false)
  const confirm = useConfirm()
  const openPath = sp.get('file')
  const open = (p: string | null) => { const n = new URLSearchParams(sp); if (p) n.set('file', p); else n.delete('file'); setSp(n, { replace: true }) }

  const refresh = useCallback(async () => {
    const [tr, ch] = await Promise.all([codeApi.tree(projectId, branch), codeApi.changes(projectId, branch)])
    setTree(tr); setChanges(ch)
  }, [projectId, branch])
  useEffect(() => { void refresh().catch((e) => setErr(codeError(e, t))) }, [refresh, setErr, t])
  useEffect(() => {
    setFile(null); setPeers([])
    if (!openPath) return
    codeApi.read(projectId, branch, openPath).then(setFile, (e) => setErr(codeError(e, t)))
  }, [projectId, branch, openPath, setErr, t])

  const meColor = personColor(me.actor)
  const editorMe = useMemo(() => ({ name: me.name, color: meColor }), [me.name, meColor])
  const savedTick = useRef<number | undefined>(undefined)
  const onSaved = useCallback(() => { window.clearTimeout(savedTick.current); savedTick.current = window.setTimeout(() => { void refresh() }, 400) }, [refresh])

  const myTasks = tasks.filter((x) => x.status !== 'done' && (me.owner || x.assignee === me.actor))
  const taskOf = (b: Branch) => tasks.find((x) => x.id === b.taskId)
  const label = (b: Branch) => b.name === st.defaultBranch ? `${b.name} (${t('chính', 'main')})` : taskOf(b) ? `${b.name} · ${taskOf(b)!.title}` : b.name

  const upload = async (list: FileList | null, folder: boolean) => {
    const files = [...(list ?? [])].map((f) => {
      const rel = folder && f.webkitRelativePath ? f.webkitRelativePath.split('/').slice(1).join('/') : f.name
      const base = openPath && !folder ? openPath.split('/').slice(0, -1).join('/') : ''
      return { path: base ? `${base}/${rel}` : rel, file: f }
    }).filter((x) => x.path && !SKIP.test(x.path + '/'))
    if (!files.length) return
    await run('upload', async () => {
      const r = await codeApi.upload(projectId, branch, files.slice(0, 2000))
      setNote(t(`Đã đưa lên ${r.saved} file thành thay đổi chưa commit${r.skipped.length ? `, bỏ qua ${r.skipped.length} file nhị phân hoặc quá lớn` : ''}.`, `Uploaded ${r.saved} files as uncommitted changes${r.skipped.length ? `, skipped ${r.skipped.length} binary or too large` : ''}.`))
      await refresh()
    })
  }

  return (
    <div className="grid gap-3">
      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-2">
        <GitBranch size={15} className="ml-1 text-fg-3" />
        <select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label={t('Nhánh', 'Branch')} className="h-8 max-w-[min(100%,420px)] rounded-md border border-line bg-surface-2 px-2 text-sm">
          {st.branches!.map((b) => <option key={b.name} value={b.name}>{label(b)}{b.drafts ? ` · ${b.drafts} ✎` : ''}</option>)}
        </select>
        {!writable && <Badge><Lock size={11} className="mr-1 inline" />{t('chỉ xem', 'read-only')}</Badge>}
        {info.pushed ? <Badge tone="ok">{t('đã lên GitHub', 'on GitHub')}</Badge> : <Badge tone="warn">{t('chưa đẩy lên', 'not pushed')}</Badge>}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <Button size="sm" icon={<RefreshCw size={13} className={cn(busy === 'fetch' && 'animate-spin')} />} disabled={!!busy} onClick={() => run('fetch', async () => { const s = await codeApi.fetch(projectId); await reload(); await refresh(); setNote(s.diverged?.length ? t(`Nhánh lệch với GitHub: ${s.diverged.join(', ')}`, `Diverged from GitHub: ${s.diverged.join(', ')}`) : t('Đã kéo về bản mới nhất từ GitHub.', 'Fetched the latest from GitHub.')) })}>{t('Kéo về', 'Fetch')}</Button>
          <a href={codeApi.zipUrl(projectId, branch)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs hover:bg-surface-2"><Download size={13} />{t('Tải zip', 'Zip')}</a>
          <Button size="sm" icon={<TerminalSquare size={13} />} onClick={() => setVs(true)}>VS Code</Button>
          {me.owner && branch !== st.defaultBranch && (
            <Button size="sm" icon={<GitMerge size={13} />} disabled={!!busy || info.drafts > 0} title={info.drafts > 0 ? t('Commit hết thay đổi trước khi gộp', 'Commit everything before merging') : undefined}
              onClick={() => confirm.ask(t(`Gộp ${branch} vào ${st.defaultBranch}?`, `Merge ${branch} into ${st.defaultBranch}?`), t('Gộp trên máy chủ rồi đẩy nhánh chính lên GitHub. Nếu có xung đột thì không gì thay đổi.', 'Merged on the server, then the main branch is pushed. On conflicts nothing changes.'), t('Gộp', 'Merge'),
                () => void run('merge', async () => { const r = await codeApi.merge(projectId, branch); if (!r.merged) setErr(t(`Xung đột ở: ${r.conflicts?.join(', ')}. Hãy gộp bằng VS Code.`, `Conflicts in: ${r.conflicts?.join(', ')}. Merge in VS Code.`)); else { setNote(r.pushed ? t('Đã gộp và đẩy lên GitHub.', 'Merged and pushed.') : codeError(r.pushError, t)); await reload() } }))}>
              {t(`Gộp vào ${st.defaultBranch}`, `Merge into ${st.defaultBranch}`)}
            </Button>
          )}
        </div>
      </div>
      {(err || note || st.lastError) && <p role={err ? 'alert' : 'status'} className={cn('rounded-md px-3 py-2 text-sm', err ? 'bg-danger/10 text-danger' : 'bg-info/10 text-info')}>{err || note || t(`Lần trước: ${st.lastError}`, `Last time: ${st.lastError}`)}</p>}

      <div className="grid items-start gap-3 lg:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)_340px]">
        {/* left: my desk + files */}
        <div className="grid min-w-0 gap-3">
          {myTasks.length > 0 && (
            <section className="rounded-lg border border-line bg-surface p-2">
              <p className="px-1.5 pb-1 text-2xs font-medium text-fg-3">{me.owner ? t('Task (mỗi task một nhánh)', 'Tasks (one branch each)') : t('Bàn làm việc của bạn', 'Your desk')}</p>
              <ul className="grid gap-1">
                {myTasks.slice(0, 12).map((x) => {
                  const b = st.branches!.find((y) => y.taskId === x.id)
                  return (
                    <li key={x.id} className="flex items-center gap-1.5 text-xs">
                      <span className="min-w-0 flex-1 truncate" title={x.title}>{x.title}</span>
                      {b ? <button type="button" onClick={() => setBranch(b.name)} className={cn('rounded px-1.5 py-0.5', branch === b.name ? 'bg-primary-soft text-primary' : 'text-fg-2 hover:bg-surface-2')}>{t('Mở', 'Open')}</button>
                        : <button type="button" disabled={!!busy} onClick={() => run('branch', async () => { const r = await codeApi.taskBranch(projectId, x.id); await reload(); setBranch(r.branch) })} className="rounded px-1.5 py-0.5 text-primary hover:bg-primary-soft">{t('Bắt đầu', 'Start')}</button>}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          <FileTree tree={tree} openPath={openPath} open={open} writable={writable}
            onNew={(p) => run('new', async () => { await codeApi.save(projectId, branch, p, ''); await refresh(); open(p) })}
            onDelete={(p) => confirm.ask(t('Xoá file?', 'Delete file?'), t(`${p} sẽ bị xoá ở lần commit tới (bỏ được trước khi commit).`, `${p} is deleted at the next commit (undo before committing).`), t('Xoá', 'Delete'), () => void run('delete', async () => { await codeApi.remove(projectId, branch, p); if (openPath === p) open(null); await refresh() }))}
            onUpload={upload} />
        </div>

        {/* center: editor */}
        <section className="flex min-h-[560px] min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-surface">
          <header className="flex min-h-10 flex-wrap items-center gap-2 border-b border-line px-3 py-1.5">
            <FileText size={14} className="text-fg-3" />
            <span className="min-w-0 flex-1 truncate font-mono text-xs">{openPath ?? t('Chọn một file bên trái', 'Pick a file on the left')}</span>
            {file?.draft && <Badge tone="warn">{t('chưa commit', 'uncommitted')}</Badge>}
            <div className="flex -space-x-1.5" aria-label={t('Đang mở file này', 'Here now')}>
              {peers.map((p) => <span key={p.id} title={p.me ? t(`${p.name} (bạn)`, `${p.name} (you)`) : p.name} className="grid size-6 place-items-center rounded-full border-2 border-surface text-[10px] font-semibold text-white" style={{ background: p.color }}>{p.name.slice(0, 1).toUpperCase()}</span>)}
            </div>
            {file?.draft && writable && openPath && <IconButton label={t('Bỏ thay đổi của file này', 'Discard changes to this file')} onClick={() => run('discard', async () => { await codeApi.discard(projectId, branch, openPath); await refresh(); open(null); open(openPath) })}><Undo2 size={14} /></IconButton>}
          </header>
          <div className="min-h-0 flex-1">
            {!openPath ? <EmptyState icon={<FileText size={26} />} title={t('Chưa mở file nào', 'No file open')} body={writable ? t('Mở một file để sửa. Ai cùng mở file đó sẽ thấy con trỏ của nhau, mỗi người một màu.', 'Open a file to edit. Everyone with the same file open sees each other\'s cursor, each in their own color.') : t('Nhánh chính chỉ xem. Bấm "Bắt đầu" ở một task để có nhánh riêng và sửa code.', 'The main branch is read-only. Press "Start" on a task to get its own branch.')} />
              : !file ? <div className="h-full animate-pulse bg-surface-2/40" />
                : file.binary ? <EmptyState title={t('File nhị phân hoặc quá lớn', 'Binary or too large')} body={t('Tải zip để xem file này.', 'Download the zip to see it.')} />
                  : file.deleted ? <EmptyState title={t('File sẽ bị xoá ở lần commit tới', 'Deleted at the next commit')} />
                    : <LiveEditor project={projectId} branch={branch} path={openPath} initial={file.content} writable={writable} me={editorMe} onSaved={onSaved} onPeers={setPeers} onError={(m) => setErr(m === 'reload' ? t('Phiên sửa trực tiếp vừa kết thúc, hãy mở lại file.', 'The live session ended; reopen the file.') : codeError(m, t))} />}
          </div>
        </section>

        {/* right: changes + commit + history */}
        <div className="grid min-w-0 gap-3 lg:col-span-2 2xl:col-span-1">
          <CommitPanel projectId={projectId} branch={branch} writable={writable} changes={changes} open={open} busy={busy} run={run}
            after={async (msg) => { setNote(msg); await Promise.all([refresh(), reload()]); if (openPath) { const p = openPath; open(null); setTimeout(() => open(p), 0) } }} />
          <History projectId={projectId} branch={branch} />
        </div>
      </div>
      <VsCode open={vs} onClose={() => setVs(false)} url={st.url!} branch={branch} />
      {confirm.node}
    </div>
  )
}

/* ---------------- file tree ---------------- */

type Node = { name: string; path: string; dir: boolean; status?: TreeFile['status']; children: Node[] }
function build(files: TreeFile[]): Node {
  const root: Node = { name: '', path: '', dir: true, children: [] }
  for (const f of files) {
    const parts = f.path.split('/')
    let cur = root
    parts.forEach((p, i) => {
      const path = parts.slice(0, i + 1).join('/')
      const last = i === parts.length - 1
      let n = cur.children.find((c) => c.name === p && c.dir === !last)
      if (!n) { n = { name: p, path, dir: !last, status: last ? f.status : undefined, children: [] }; cur.children.push(n) }
      cur = n
    })
  }
  const sort = (n: Node) => { n.children.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1)); n.children.forEach(sort) }
  sort(root)
  return root
}
const mark: Record<string, [string, string]> = { modified: ['M', 'text-warn'], added: ['A', 'text-ok'], deleted: ['D', 'text-danger'] }

function FileTree({ tree, openPath, open, writable, onNew, onDelete, onUpload }: {
  tree: TreeFile[] | null; openPath: string | null; open: (p: string) => void; writable: boolean
  onNew: (p: string) => void; onDelete: (p: string) => void; onUpload: (l: FileList | null, folder: boolean) => void
}) {
  const t = useT()
  const [q, setQ] = useState('')
  const [shut, setShut] = useState<Set<string>>(() => new Set())
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const fileIn = useRef<HTMLInputElement>(null)
  const dirIn = useRef<HTMLInputElement>(null)
  const root = useMemo(() => build(tree ?? []), [tree])
  const hits = q.trim() ? (tree ?? []).filter((f) => f.path.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 200) : null
  const toggle = (p: string) => setShut((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n })
  // folders start closed except the first level
  useEffect(() => { if (tree) setShut(new Set(build(tree).children.flatMap(function all(n: Node): string[] { return n.dir ? [n.path, ...n.children.flatMap(all)] : [] }))) }, [tree === null]) // eslint-disable-line react-hooks/exhaustive-deps

  const row = (n: Node, depth: number): React.ReactNode => n.dir ? (
    <li key={n.path}>
      <button type="button" onClick={() => toggle(n.path)} className="flex h-7 w-full items-center gap-1 rounded px-1 text-left text-xs text-fg-2 hover:bg-surface-2" style={{ paddingLeft: 4 + depth * 12 }}>
        {shut.has(n.path) ? <ChevronRight size={12} /> : <ChevronDown size={12} />}<Folder size={13} className="text-fg-3" /><span className="truncate">{n.name}</span>
      </button>
      {!shut.has(n.path) && <ul>{n.children.map((c) => row(c, depth + 1))}</ul>}
    </li>
  ) : (
    <li key={n.path} className="group flex items-center">
      <button type="button" onClick={() => open(n.path)} aria-current={openPath === n.path ? 'true' : undefined}
        className={cn('flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded px-1 text-left text-xs', openPath === n.path ? 'bg-primary-soft text-primary' : 'hover:bg-surface-2', n.status === 'deleted' && 'line-through opacity-60')} style={{ paddingLeft: 18 + depth * 12 }}>
        <span className="truncate">{n.name}</span>
        {n.status && mark[n.status] && <span className={cn('ml-auto font-mono text-[10px] font-semibold', mark[n.status][1])}>{mark[n.status][0]}</span>}
      </button>
      {writable && n.status !== 'deleted' && <button type="button" aria-label={t(`Xoá ${n.path}`, `Delete ${n.path}`)} onClick={() => onDelete(n.path)} className="hidden size-6 place-items-center rounded text-fg-3 hover:text-danger group-hover:grid"><Trash2 size={12} /></button>}
    </li>
  )

  return (
    <section className="flex max-h-[70vh] min-w-0 flex-col rounded-lg border border-line bg-surface p-2">
      <label className="relative mb-1.5 block">
        <Search size={13} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-fg-3" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tìm file…', 'Find a file…')} aria-label={t('Tìm file', 'Find a file')} className="h-8 pl-7 text-xs" />
      </label>
      {writable && (
        <div className="mb-1.5 flex gap-1">
          <Button size="sm" className="flex-1" icon={<FilePlus2 size={13} />} onClick={() => { setAdding(true); setName(openPath ? openPath.split('/').slice(0, -1).concat('').join('/') : '') }}>{t('File mới', 'New file')}</Button>
          <IconButton label={t('Đưa file lên', 'Upload files')} onClick={() => fileIn.current?.click()}><Upload size={14} /></IconButton>
          <IconButton label={t('Đưa cả thư mục lên', 'Upload a folder')} onClick={() => dirIn.current?.click()}><FolderUp size={14} /></IconButton>
          <input ref={fileIn} type="file" multiple className="hidden" onChange={(e) => { onUpload(e.target.files, false); e.target.value = '' }} />
          <input ref={dirIn} type="file" multiple className="hidden" {...{ webkitdirectory: '' }} onChange={(e) => { onUpload(e.target.files, true); e.target.value = '' }} />
        </div>
      )}
      {adding && (
        <form className="mb-1.5 flex gap-1" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !name.endsWith('/')) { onNew(name.trim()); setAdding(false) } }}>
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="src/new-file.ts" aria-label={t('Tên file mới', 'New file name')} className="h-8 font-mono text-xs" onKeyDown={(e) => { if (e.key === 'Escape') setAdding(false) }} />
          <IconButton label={t('Tạo', 'Create')} type="submit"><Plus size={14} /></IconButton>
        </form>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!tree ? <div className="h-32 animate-pulse rounded bg-surface-2" />
          : hits ? <ul>{hits.map((f) => <li key={f.path}><button type="button" onClick={() => open(f.path)} className="flex h-7 w-full items-center gap-1.5 truncate rounded px-1.5 text-left font-mono text-[11px] hover:bg-surface-2">{f.path}{mark[f.status] && <span className={cn('ml-auto', mark[f.status][1])}>{mark[f.status][0]}</span>}</button></li>)}</ul>
            : <ul>{root.children.map((c) => row(c, 0))}</ul>}
      </div>
    </section>
  )
}

/* ---------------- commit ---------------- */

function CommitPanel({ projectId, branch, writable, changes, open, busy, run, after }: {
  projectId: string; branch: string; writable: boolean; changes: Changes | null; open: (p: string) => void
  busy: string; run: (label: string, f: () => Promise<unknown>) => Promise<void>; after: (msg: string) => Promise<void>
}) {
  const t = useT()
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const files = changes?.files ?? []
  return (
    <section className="rounded-lg border border-line bg-surface">
      <h3 className="flex items-center gap-2 border-b border-line px-3 py-2 text-sm font-semibold"><GitCommitHorizontal size={15} />{t('Thay đổi chưa commit', 'Uncommitted changes')}<span className="font-mono text-xs text-fg-3">{files.length}</span></h3>
      {files.length === 0 ? <p className="px-3 py-3 text-xs text-fg-3">{t('Chưa có thay đổi. Sửa file thì thay đổi tự lưu và hiện ở đây.', 'No changes. Edits save themselves and show up here.')}</p> : (
        <ul className="max-h-56 divide-y divide-line overflow-y-auto">
          {files.map((f) => (
            <li key={f.path} className="flex items-center gap-2 px-3 py-1.5 text-xs">
              <span className={cn('font-mono text-[10px] font-semibold', mark[f.status][1])}>{mark[f.status][0]}</span>
              <button type="button" onClick={() => open(f.path)} className="min-w-0 flex-1 truncate text-left font-mono hover:text-primary">{f.path}</button>
              {f.conflict && <Badge tone="danger">{t('xung đột', 'conflict')}</Badge>}
              <span className="shrink-0 text-2xs text-fg-3">{f.by}</span>
            </li>
          ))}
        </ul>
      )}
      {changes && changes.contributors.length > 0 && (
        <p className="border-t border-line px-3 py-2 text-2xs text-fg-2">{t('Ghi công trong commit:', 'Credited in the commit:')} {changes.contributors.map((c) => <span key={c.name} className="mr-1.5 inline-flex items-center gap-1"><span className="inline-block size-2 rounded-full" style={{ background: personColor(c.name) }} />{c.name}{!c.hasEmail && <span className="text-fg-3">{t(' (chưa có email)', ' (no email)')}</span>}</span>)}</p>
      )}
      {writable && (
        <form className="grid gap-2 border-t border-line p-3" onSubmit={(e) => {
          e.preventDefault()
          void run('commit', async () => {
            const r = await codeApi.commit(projectId, branch, title.trim(), desc.trim())
            setTitle(''); setDesc('')
            await after(r.pushed ? t(`Đã commit ${r.sha.slice(0, 7)} và đẩy lên GitHub.`, `Committed ${r.sha.slice(0, 7)} and pushed.`) : t(`Đã commit ${r.sha.slice(0, 7)} trên máy chủ. `, `Committed ${r.sha.slice(0, 7)} on the server. `) + codeError(r.pushError, t))
          })
        }}>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder={t('Tiêu đề commit', 'Commit title')} aria-label={t('Tiêu đề commit', 'Commit title')} />
          <Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={5000} placeholder={t('Mô tả (không bắt buộc)', 'Description (optional)')} aria-label={t('Mô tả commit', 'Commit description')} />
          <Button type="submit" variant="primary" icon={<BrandIcon kind="github" size={14} />} disabled={!!busy || !title.trim() || files.length === 0 || (changes?.conflicts.length ?? 0) > 0}>
            {busy === 'commit' ? t('Đang commit…', 'Committing…') : t('Commit và đẩy lên GitHub', 'Commit and push')}
          </Button>
        </form>
      )}
    </section>
  )
}

/* ---------------- history ---------------- */

const actionLabel: Record<string, [string, string]> = {
  'code.connect': ['nối repo', 'connected the repo'], 'code.fetch': ['kéo về từ GitHub', 'fetched'], 'code.branch': ['mở nhánh', 'opened a branch'],
  'code.edit': ['sửa', 'edited'], 'code.create': ['tạo', 'created'], 'code.delete': ['xoá', 'deleted'], 'code.discard': ['bỏ thay đổi', 'discarded'],
  'code.upload': ['đưa file lên', 'uploaded'], 'code.commit': ['commit', 'committed'], 'code.push': ['đẩy lên', 'pushed'], 'code.merge': ['gộp nhánh', 'merged'],
  'code.download': ['tải zip', 'downloaded'], 'code.disconnect': ['gỡ repo', 'disconnected'],
}

function History({ projectId, branch }: { projectId: string; branch: string }) {
  const t = useT()
  const [tab, setTab] = useState<'activity' | 'commits'>('activity')
  const [act, setAct] = useState<CodeActivity[] | null>(null)
  const [log, setLog] = useState<LogEntry[] | null>(null)
  useEffect(() => {
    let live = true
    const load = () => {
      if (tab === 'activity') codeApi.activity(projectId).then((x) => live && setAct(x), () => live && setAct([]))
      else codeApi.log(projectId, branch).then((x) => live && setLog(x), () => live && setLog([]))
    }
    load()
    const id = window.setInterval(load, 20_000)
    return () => { live = false; window.clearInterval(id) }
  }, [tab, projectId, branch])
  return (
    <section className="rounded-lg border border-line bg-surface">
      <div className="flex border-b border-line">
        {([['activity', t('Nhật ký hoạt động', 'Activity')], ['commits', t('Commit của nhánh', 'Branch commits')]] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className={cn('flex h-9 items-center gap-1.5 border-b-2 px-3 text-xs', tab === k ? 'border-primary font-medium' : 'border-transparent text-fg-2')}>{k === 'activity' ? <HistoryIcon size={13} /> : <CloudDownload size={13} />}{l}</button>
        ))}
      </div>
      <ul className="max-h-72 divide-y divide-line overflow-y-auto text-xs">
        {tab === 'activity' ? (act ?? []).map((a, i) => (
          <li key={i} className={cn('flex gap-2 px-3 py-1.5', !a.ok && 'bg-danger/5')}>
            <span className="mt-1 inline-block size-2 shrink-0 rounded-full" style={{ background: personColor(a.who) }} />
            <span className="min-w-0 flex-1"><b className="font-medium">{a.who}</b> {t(...(actionLabel[a.action] ?? [a.action, a.action]))}{a.target && <span className="block truncate font-mono text-[11px] text-fg-3" title={a.target}>{a.target}</span>}</span>
            <span className="shrink-0 font-mono text-2xs text-fg-3">{fmtDateTime(a.at)}</span>
          </li>
        )) : (log ?? []).map((c) => (
          <li key={c.sha} className="flex gap-2 px-3 py-1.5"><code className="font-mono text-2xs text-fg-3">{c.sha.slice(0, 7)}</code><span className="min-w-0 flex-1 truncate">{c.title}</span><span className="shrink-0 text-2xs text-fg-3">{c.author}</span></li>
        ))}
        {tab === 'activity' && act?.length === 0 && <li className="px-3 py-3 text-fg-3">{t('Chưa có hoạt động.', 'No activity yet.')}</li>}
      </ul>
    </section>
  )
}

/* ---------------- VS Code ---------------- */

function VsCode({ open, onClose, url, branch }: { open: boolean; onClose: () => void; url: string; branch: string }) {
  const t = useT()
  const cmds = `git clone ${url}\ncd ${url.split('/').pop()?.replace(/\.git$/, '')}\ngit fetch origin\ngit switch ${branch}\n# ${t('sửa trong VS Code, rồi:', 'edit in VS Code, then:')}\ngit add -A\ngit commit -m "…"\ngit push origin ${branch}`
  return (
    <Modal open={open} onClose={onClose} title={t('Làm bằng VS Code', 'Work in VS Code')} width={560} footer={<Button onClick={onClose}>{t('Đóng', 'Close')}</Button>}>
      <p className="mb-2 text-sm text-fg-2">{t('Cần được chủ thêm vào repo trên GitHub. Làm trên đúng nhánh này rồi đẩy lên; sau đó bấm "Kéo về" trong Studio là mọi người thấy.', 'You need to be added to the repo on GitHub. Work on this branch and push; then press "Fetch" in the Studio and everyone sees it.')}</p>
      <pre className="overflow-x-auto rounded-md bg-surface-2 p-3 font-mono text-xs">{cmds}</pre>
      <Button size="sm" className="mt-2" onClick={() => void navigator.clipboard?.writeText(cmds)}>{t('Chép lệnh', 'Copy commands')}</Button>
      <p className="mt-3 text-2xs text-fg-3">{t('Không dùng git? Bấm "Tải zip" để lấy code (kể cả thay đổi chưa commit), sửa xong dùng nút đưa thư mục lên ở cây file.', 'No git? Download the zip (uncommitted changes included), then upload the folder back from the file tree.')}</p>
    </Modal>
  )
}
