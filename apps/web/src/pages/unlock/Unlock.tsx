import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ArrowRight, KeyRound, Lock, Users } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'
import type { Phase, UnlockScene } from './scene'

/**
 * /unlock (v0.1.5). No visible UI at first: code rings assemble, the camera drops onto the pedestal
 * and you look around with the pointer. Double-click (double-tap on touch, or Enter) shows the
 * single password field. A recovery code typed into the same field also works.
 * v0.3.0: collaborators have their own entry (the "Cộng tác viên" tab, the link at the bottom, or
 * /unlock?collab): invite key, their name for the log, and a confirmation. Keys are refused in the
 * owner's password field.
 */
export default function Unlock() {
  const t = useT()
  const nav = useNavigate()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<UnlockScene | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLFormElement>(null)
  const [phase, setPhase] = useState<Phase | 'loading' | 'nogl'>('loading')
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [params] = useSearchParams()
  const [mode, setMode] = useState<'owner' | 'collab'>(() => (params.has('collab') ? 'collab' : 'owner'))
  const [key, setKey] = useState('')
  const [name, setName] = useState('')
  /** v0.4.0: the name is asked only the first time a key is used; after that the key keeps it. */
  const [needName, setNeedName] = useState(false)
  const [agree, setAgree] = useState(false)
  const keyRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'err' | 'info'; text: string } | null>(null)
  const [waitUntil, setWaitUntil] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [shake, setShake] = useState(0)
  const [ejecting, setEjecting] = useState(false)
  const cornersRef = useRef<HTMLDivElement>(null)
  const alarmOn = useRef(false)
  const status = useAuth((s) => s.status)

  useEffect(() => { document.title = 'Workspace' }, [])

  // Already unlocked (e.g. opened /unlock again): go straight in.
  useEffect(() => {
    useAuth.getState().check().then((s) => { if (s === 'unlocked') nav('/w', { replace: true }); else if (s === 'collab') nav('/c', { replace: true }) })
  }, [nav])

  // Build the scene once fonts are ready (the rings are drawn with JetBrains Mono).
  useEffect(() => {
    let disposed = false
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const lowPower = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4
    const fontReady = Promise.race([document.fonts?.load('500 26px "JetBrains Mono"') ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1200))])
    Promise.all([import('./scene'), fontReady]).then(([mod]) => {
      if (disposed || !canvasRef.current) return
      try {
        const s = new mod.UnlockScene(canvasRef.current, { reducedMotion: reduced, lowPower, font: '"JetBrains Mono", ui-monospace, monospace' })
        s.onPhase = (p) => { setPhase(p); if (p === 'eject') { setOpen(false); setEjecting(true) } }
        // Wrong-password alarm (v0.1.11): red corners pulse with the scene. v0.1.12: when time runs
        // out the code is pulled into one point; the public page then opens out of that point.
        s.onAlarmFrame = (level, pulse) => {
          const el = cornersRef.current
          if (el) el.style.opacity = String(Math.min(1, level * (0.55 + 0.45 * pulse) * 1.15 + level * 0.15))
        }
        s.onAlarmEnd = () => {
          alarmOn.current = false
          if (!reduced) sessionStorage.setItem('pdw-eject-reveal', '1')
          nav('/', { replace: true })
        }
        s.onDone = () => {
          // v0.3.0: a collaborator goes to their project space, never into the owner's workspace
          if (useAuth.getState().status === 'collab') { nav('/c', { replace: true }); return }
          sessionStorage.setItem('pdw-just-unlocked', '1')
          nav('/w', { replace: true })
        }
        sceneRef.current = s
        setPhase(s.phase)
      } catch {
        setPhase('nogl')
        setOpen(true)
      }
    })
    const onResize = () => sceneRef.current?.resize()
    window.addEventListener('resize', onResize)
    return () => { disposed = true; window.removeEventListener('resize', onResize); sceneRef.current?.dispose(); sceneRef.current = null }
  }, [nav])

  // Pointer drives the view; works for mouse and for a finger dragging on touch screens.
  useEffect(() => {
    const move = (e: PointerEvent) => sceneRef.current?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1)
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  // Any use of the password field (click into it, type) calls the alarm off.
  const calm = () => {
    if (!alarmOn.current) return
    alarmOn.current = false
    sceneRef.current?.stopAlarm()
  }

  const reveal = () => {
    const s = sceneRef.current
    if (s && (s.phase === 'assemble' || s.phase === 'dive')) s.skipIntro()
    if (s && s.phase !== 'explore') return
    setOpen(true)
    setTimeout(() => (mode === 'collab' ? keyRef : inputRef).current?.focus(), 30)
  }
  const openCollab = () => {
    setMode('collab')
    setMsg(null)
    const s = sceneRef.current
    if (s && (s.phase === 'assemble' || s.phase === 'dive')) s.skipIntro()
    setOpen(true)
    setTimeout(() => keyRef.current?.focus(), 60)
  }
  // /unlock?collab (the link in an invite message) opens the collaborator form as soon as the scene settles
  const autoCollab = useRef(params.has('collab'))
  useEffect(() => {
    if (!autoCollab.current || (phase !== 'explore' && phase !== 'nogl')) return
    autoCollab.current = false
    openCollab()
  }, [phase]) // eslint-disable-line react-hooks/exhaustive-deps

  const switchMode = (m: 'owner' | 'collab') => {
    setMode(m)
    setMsg(null)
    setTimeout(() => (m === 'collab' ? keyRef : inputRef).current?.focus(), 30)
  }
  const hide = () => {
    if (busy) return
    setOpen(false)
    setValue('')
    setMsg(null)
    sceneRef.current?.setTyped(0)
  }

  // Double-tap on touch screens (the browser's dblclick is unreliable with touch-action: none).
  const lastTap = useRef({ t: 0, x: 0, y: 0 })
  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType !== 'touch') return
    const l = lastTap.current
    if (e.timeStamp - l.t < 450 && Math.hypot(e.clientX - l.x, e.clientY - l.y) < 40) { reveal(); l.t = 0 } else lastTap.current = { t: e.timeStamp, x: e.clientX, y: e.clientY }
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide()
      else if (e.key === 'Enter' && !open) reveal()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  // Click outside the field closes it again; the scene stays as it was.
  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node) && e.detail < 2) hide() }
    window.addEventListener('pointerdown', down)
    return () => window.removeEventListener('pointerdown', down)
  })

  useEffect(() => {
    if (waitUntil <= Date.now()) return
    const id = setInterval(() => { setNow(Date.now()); if (Date.now() >= waitUntil) clearInterval(id) }, 250)
    return () => clearInterval(id)
  }, [waitUntil])
  const waitLeft = Math.max(0, Math.ceil((waitUntil - now) / 1000))

  // /unlock?collab: open the collaborator entry as soon as the scene can show it
  useEffect(() => {
    if (params.has('collab') && (phase === 'explore' || phase === 'nogl') && !open) openCollab()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const fail = (r: Exclude<Awaited<ReturnType<ReturnType<typeof useAuth.getState>['unlock']>>, { ok: true }>, what: 'password' | 'key') => {
    sceneRef.current?.flashError()
    setShake((n) => n + 1)
    if (r.reason === 'wrong' || r.reason === 'throttled') { alarmOn.current = true; sceneRef.current?.startAlarm() }
    if (r.reason === 'wrong') {
      if (what === 'password') { setValue(''); sceneRef.current?.setTyped(0) }
      if (r.retryAfter > 0) { setWaitUntil(Date.now() + r.retryAfter * 1000); setNow(Date.now()) }
      const label = what === 'password' ? t('Sai mật khẩu', 'Wrong password') : t('Key không đúng, đã hết hạn hoặc đã bị thu hồi', 'Key is wrong, expired or revoked')
      setMsg({ tone: 'err', text: r.retryAfter > 0 ? `${label}.` : t(`${label} · còn ${r.remaining} lần`, `${label} · ${r.remaining} tries left`) })
    } else if (r.reason === 'throttled') {
      setWaitUntil(Date.now() + r.retryAfter * 1000)
      setNow(Date.now())
      setMsg({ tone: 'err', text: t('Thử quá nhiều lần.', 'Too many attempts.') })
    } else if (r.reason === 'unconfigured') {
      setMsg({ tone: 'info', text: t('Chưa đặt mật khẩu. Trên máy chủ chạy: docker compose exec api java -jar /app/app.jar set-password', 'No password set yet. On the server run: docker compose exec api java -jar /app/app.jar set-password') })
    } else if (r.reason === 'name') {
      setMsg({ tone: 'err', text: t('Tên cần từ 2 đến 60 ký tự.', 'Your name needs 2 to 60 characters.') })
    } else if (r.reason === 'name_required') {
      setNeedName(true)
      setMsg({ tone: 'info', text: t('Lần đầu dùng key này: ghi tên của bạn. Tên sẽ gắn cố định với key, lần sau chỉ cần dán key.', 'First time with this key: type your name. It stays with the key, so next time the key is enough.') })
      requestAnimationFrame(() => document.getElementById('collab-name')?.focus())
    } else if (r.reason === 'confirm') {
      setMsg({ tone: 'err', text: t('Hãy đánh dấu ô xác nhận.', 'Please tick the confirmation.') })
    } else {
      setMsg({ tone: 'err', text: t('Không kết nối được máy chủ.', 'Cannot reach the server.') })
    }
  }

  const submitCollab = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || waitLeft > 0 || !key.trim()) return
    if (needName && name.trim().length < 2) { setMsg({ tone: 'err', text: t('Nhập tên của bạn (2 đến 60 ký tự).', 'Type your name (2 to 60 characters).') }); return }
    if (!agree) { setMsg({ tone: 'err', text: t('Hãy đánh dấu ô xác nhận.', 'Please tick the confirmation.') }); return }
    setBusy(true)
    setMsg(null)
    sceneRef.current?.setVerifying(true)
    const r = await useAuth.getState().enterCollab(key.trim(), needName ? name.trim() : '', agree)
    sceneRef.current?.setVerifying(false)
    setBusy(false)
    if (r.ok) {
      setOpen(false)
      setKey('')
      if (sceneRef.current) sceneRef.current.succeed()
      else nav('/c', { replace: true })
      return
    }
    fail(r, 'key')
    setTimeout(() => keyRef.current?.focus(), 30)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || waitLeft > 0 || !value) return
    setBusy(true)
    setMsg(null)
    sceneRef.current?.setVerifying(true)
    const r = await useAuth.getState().unlock(value)
    sceneRef.current?.setVerifying(false)
    setBusy(false)
    if (r.ok) {
      setOpen(false)
      setValue('')
      if (sceneRef.current) sceneRef.current.succeed()
      else { sessionStorage.setItem('pdw-just-unlocked', '1'); nav('/w', { replace: true }) }
      return
    }
    if (r.reason === 'collab_key') {
      // an invite key typed into the owner's field: move it to the collaborator entry, no penalty
      setKey(value)
      setValue('')
      sceneRef.current?.setTyped(0)
      switchMode('collab')
      setMsg({ tone: 'info', text: t('Đây là key cộng tác viên. Nhập tên của bạn để tiếp tục.', 'This is a collaborator key. Type your name to continue.') })
      return
    }
    fail(r, 'password')
    setTimeout(() => inputRef.current?.focus(), 30)
  }

  const tabs = (
    <div role="tablist" aria-label={t('Ai đang vào', 'Who is entering')} className="mb-2 flex gap-1 rounded-lg border border-white/10 bg-[rgba(10,13,11,.88)] p-1 backdrop-blur-md">
      {([['owner', t('Chủ workspace', 'Owner'), Lock], ['collab', t('Cộng tác viên', 'Collaborator'), Users]] as const).map(([m, label, Icon]) => (
        <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchMode(m)}
          className={cn('flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-[12.5px] transition-colors', mode === m ? 'bg-white/[.1] text-[#e8eee9]' : 'text-[#8d978f] hover:text-[#cdd5cf]')}>
          <Icon size={13} aria-hidden />{label}
        </button>
      ))}
    </div>
  )

  const falling = phase === 'fall' || phase === 'done'

  return (
    <div data-phase={phase} className="fixed inset-0 overflow-hidden bg-[#050706] text-[#e8eee9] select-none" style={{ touchAction: 'none' }}
      onDoubleClick={reveal} onPointerUp={onPointerUp}>
      <canvas ref={canvasRef} className="absolute inset-0 block size-full" aria-hidden />
      <span className="pointer-events-none absolute right-3 bottom-2 font-mono text-[10px] text-white/20">v{__APP_VERSION__}</span>

      {/* light at the bottom of the vortex grows into the workspace background */}
      <div aria-hidden className={cn('pointer-events-none absolute inset-0 transition-opacity ease-in', falling ? 'opacity-100 delay-[1500ms] duration-[1100ms]' : 'opacity-0 duration-0')}
        style={{ background: 'radial-gradient(circle at 50% 50%, #e9fff1 0%, #9fe7bd 22%, #151917 70%)' }} />

      {/* wrong password: the four corners glow red in beats (opacity driven by the scene each frame) */}
      <div ref={cornersRef} aria-hidden className="pointer-events-none absolute inset-0" style={{ opacity: 0,
        background: 'radial-gradient(circle at 0% 0%, rgba(255,40,40,.85), rgba(255,20,20,0) 38%), radial-gradient(circle at 100% 0%, rgba(255,40,40,.85), rgba(255,20,20,0) 38%), radial-gradient(circle at 0% 100%, rgba(255,40,40,.85), rgba(255,20,20,0) 38%), radial-gradient(circle at 100% 100%, rgba(255,40,40,.85), rgba(255,20,20,0) 38%)' }} />

      {open && mode === 'collab' && (
        <form ref={boxRef} key={`c${shake}`} onSubmit={submitCollab} onDoubleClick={(e) => e.stopPropagation()} onPointerDown={calm} onKeyDown={calm} autoComplete="off"
          className={cn('unlock-field absolute left-1/2 top-1/2 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2', shake > 0 && 'unlock-shake')}>
          {tabs}
          <div className={cn('rounded-xl border bg-[rgba(10,13,11,.92)] p-4 shadow-[0_18px_50px_rgba(0,0,0,.6)] backdrop-blur-md', msg?.tone === 'err' ? 'border-[#ff5f5f]' : 'border-white/15')}>
            <label htmlFor="collab-key" className="mb-1 block text-[12px] text-[#a5b0a8]">{t('Key được mời', 'Invite key')}</label>
            <div className="flex h-11 items-center gap-2 rounded-lg border border-white/12 bg-black/40 px-3 focus-within:border-[#6fe3a0]">
              <KeyRound size={14} className="shrink-0 text-[#a5b0a8]" aria-hidden />
              <input id="collab-key" ref={keyRef} value={key} spellCheck={false} autoCapitalize="characters" placeholder="PDWG-XXXXX-XXXXX-XXXXX-XXXXX" disabled={busy || waitLeft > 0}
                onChange={(e) => { calm(); setKey(e.target.value); setNeedName(false); if (msg?.tone === 'err') setMsg(null) }}
                className="h-full min-w-0 flex-1 bg-transparent font-mono text-[14px] tracking-wide text-[#e8eee9] outline-none placeholder:text-[#5c665f]" />
            </div>
            {needName && <>
            <label htmlFor="collab-name" className="mt-3 mb-1 block text-[12px] text-[#a5b0a8]">{t('Tên của bạn (chỉ hỏi lần đầu, ghi vào nhật ký)', 'Your name (asked once, written to the log)')}</label>
            <input id="collab-name" value={name} maxLength={60} placeholder={t('Ví dụ: Trần Minh', 'e.g. Alex Tran')} disabled={busy}
              onChange={(e) => { setName(e.target.value); if (msg?.tone === 'err') setMsg(null) }}
              className="h-11 w-full rounded-lg border border-white/12 bg-black/40 px-3 text-[15px] text-[#e8eee9] outline-none placeholder:text-[#5c665f] focus:border-[#6fe3a0]" />
            </>}
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-snug text-[#cdd5cf]">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#6fe3a0]" />
              <span>{t('Tôi là cộng tác viên được mời. Tôi đồng ý mọi thao tác của mình trong project (xem, bình luận, task, file, công cụ) được ghi lại kèm tên của tôi.', 'I am an invited collaborator. I agree that everything I do in the project (viewing, comments, tasks, files, tools) is logged under my name.')}</span>
            </label>
            <button type="submit" disabled={busy || !key.trim() || waitLeft > 0}
              className={cn('mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-medium transition-colors', key.trim() && (!needName || name.trim().length >= 2) && agree && !busy ? 'bg-[#6fe3a0] text-[#08130d]' : 'bg-white/[.07] text-[#a5b0a8]')}>
              {busy ? <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <>{waitLeft > 0 ? t(`Thử lại sau ${waitLeft} giây`, `Try again in ${waitLeft}s`) : t('Vào project', 'Enter the project')}<ArrowRight size={15} /></>}
            </button>
          </div>
          <p role="status" className={cn('mt-2.5 min-h-[16px] text-center font-mono text-[11px] tracking-[.03em]', msg?.tone === 'err' ? 'text-[#ff8a8a]' : 'text-[#7f8a82]')}>
            {msg?.text ?? t('Key do chủ workspace gửi · ESC để ẩn', 'The key comes from the workspace owner · ESC to hide')}
          </p>
        </form>
      )}

      {open && mode === 'owner' && (
        <form ref={boxRef} key={shake} onSubmit={submit} onDoubleClick={(e) => e.stopPropagation()} onPointerDown={calm} onKeyDown={calm}
          className={cn('unlock-field absolute left-1/2 top-1/2 w-[min(380px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2', shake > 0 && 'unlock-shake')}>
          {tabs}
          {/* lets password managers file the entry; the API has no username */}
          <input type="text" name="username" autoComplete="username" value="owner" readOnly hidden />
          <label htmlFor="unlock-secret" className="sr-only">{t('Mật khẩu', 'Password')}</label>
          <div className={cn('flex h-[52px] items-center gap-2.5 rounded-xl border bg-[rgba(14,18,16,.62)] pr-1.5 pl-4 shadow-[0_18px_50px_rgba(0,0,0,.6)] backdrop-blur-md transition-colors',
            msg?.tone === 'err' ? 'border-[#ff5f5f]' : value ? 'border-[#6fe3a0] shadow-[0_0_0_3px_rgba(111,227,160,.15),0_18px_50px_rgba(0,0,0,.6)]' : 'border-white/15')}>
            <Lock size={15} className="shrink-0 text-[#a5b0a8]" aria-hidden />
            <input id="unlock-secret" ref={inputRef} type="password" autoComplete="current-password" spellCheck={false} disabled={busy || waitLeft > 0}
              value={value} placeholder={waitLeft > 0 ? t(`Thử lại sau ${waitLeft} giây`, `Try again in ${waitLeft}s`) : t('Mật khẩu', 'Password')}
              onChange={(e) => { calm(); setValue(e.target.value); sceneRef.current?.setTyped(e.target.value.length); if (msg?.tone === 'err') setMsg(null) }}
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] tracking-wide text-[#e8eee9] outline-none placeholder:text-[#6f7972] disabled:opacity-60" />
            <button type="submit" aria-label={t('Mở khóa', 'Unlock')} disabled={busy || !value || waitLeft > 0}
              className={cn('grid size-9 shrink-0 place-items-center rounded-lg transition-colors', value && !busy ? 'bg-[#6fe3a0] text-[#08130d]' : 'bg-white/[.07] text-[#a5b0a8]')}>
              {busy ? <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <ArrowRight size={16} />}
            </button>
          </div>
          <p role="status" className={cn('mt-2.5 min-h-[16px] text-center font-mono text-[11px] tracking-[.03em]', msg?.tone === 'err' ? 'text-[#ff8a8a]' : 'text-[#7f8a82]')}>
            {msg?.text ?? (status === 'offline' ? t('Không kết nối được máy chủ.', 'Cannot reach the server.') : t('ENTER để mở khóa · ESC để ẩn', 'ENTER to unlock · ESC to hide'))}
          </p>
        </form>
      )}

      {/* The scene stays silent for the owner, except when it cannot work: no password yet, or no server. */}
      {(phase === 'explore' || phase === 'nogl') && !open && !ejecting && (status === 'unconfigured' || status === 'offline') && (
        <div role="status" className="unlock-field pointer-events-none absolute bottom-8 left-1/2 w-[min(560px,calc(100vw-32px))] -translate-x-1/2 rounded-xl border border-white/10 bg-[rgba(14,18,16,.7)] px-4 py-3 text-center text-[13px] text-[#a5b0a8] backdrop-blur-md">
          {status === 'unconfigured' ? (
            <>
              <p className="text-[#e8eee9]">{t('Chưa đặt mật khẩu cho workspace.', 'No workspace password has been set yet.')}</p>
              <p className="mt-1.5">{t('Trên máy chạy server, mở terminal tại thư mục dự án và chạy:', 'On the server machine, open a terminal in the project folder and run:')}</p>
              <code className="mt-1.5 block font-mono text-[12px] text-[#6fe3a0]">docker compose exec api java -jar /app/app.jar set-password</code>
              <p className="mt-1.5 text-[12px]">{t('Đặt xong, tải lại trang rồi nhấp đúp để nhập.', 'Then reload this page and double-click to type it.')}</p>
            </>
          ) : t('Không kết nối được máy chủ API, nên chưa mở khóa được.', 'Cannot reach the API server, so unlocking is not possible yet.')}
        </div>
      )}

      {/* v0.3.0: a visible way in for collaborators, who do not know the hidden gesture */}
      {phase !== 'loading' && !falling && !open && !ejecting && (
        <button onClick={openCollab} onDoubleClick={(e) => e.stopPropagation()}
          className="unlock-field absolute bottom-4 left-4 flex items-center gap-1.5 rounded-lg border border-white/10 bg-[rgba(14,18,16,.55)] px-3 py-2 text-[12px] text-[#a5b0a8] backdrop-blur-md hover:text-[#e8eee9]">
          <Users size={13} aria-hidden />{t('Cộng tác viên? Nhập key', 'Collaborator? Enter your key')}
        </button>
      )}

      {phase === 'nogl' && !open && (
        <button onClick={reveal} className="absolute left-1/2 top-1/2 -translate-1/2 text-sm text-[#a5b0a8]">{t('Mở khóa', 'Unlock')}</button>
      )}
    </div>
  )
}
