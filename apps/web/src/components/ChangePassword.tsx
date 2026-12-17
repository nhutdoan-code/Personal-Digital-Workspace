import { useState } from 'react'
import { Check, Copy, KeyRound } from 'lucide-react'
import { useAuth } from '@/lib/auth'
import { useT } from '@/i18n'
import { Button, Field, Input } from '@/components/ui'

/**
 * Change the owner password. After a recovery-code unlock (`forced`) the current password is not
 * asked. On success the server returns 10 new recovery codes, shown here exactly once.
 */
export function ChangePassword({ forced, onFinished }: { forced?: boolean; onFinished?: () => void }) {
  const t = useT()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [codes, setCodes] = useState<string[] | null>(null)
  const [copied, setCopied] = useState(false)

  const errors: Record<string, string> = {
    wrong_current: t('Mật khẩu hiện tại không đúng.', 'The current password is wrong.'),
    too_short: t('Mật khẩu mới cần ít nhất 10 ký tự.', 'The new password needs at least 10 characters.'),
    too_long: t('Mật khẩu mới quá dài.', 'The new password is too long.'),
    locked: t('Phiên đã hết, hãy mở khóa lại.', 'Your session ended, unlock again.'),
    offline: t('Không kết nối được máy chủ.', 'Cannot reach the server.'),
    demo: t('Bản xem trước không có máy chủ nên không đổi được mật khẩu.', 'The preview has no server, so the password cannot be changed.'),
  }

  if (codes) {
    const text = codes.join('\n')
    return (
      <div className="grid gap-3">
        <p className="text-sm text-fg-2">{t('Đã đổi mật khẩu. Đây là 10 mã khôi phục mới, mỗi mã dùng được một lần, gõ vào chính ô mật khẩu ở trang mở khóa khi quên mật khẩu. Mã cũ không còn dùng được. Mã chỉ hiện một lần này.', 'Password changed. These are 10 new recovery codes, each usable once, typed into the same password field on the unlock page if you forget the password. Old codes no longer work. They are shown only this once.')}</p>
        <ol className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-md border border-line bg-surface-2 p-3 font-mono text-sm">{codes.map((c) => <li key={c}>{c}</li>)}</ol>
        <div className="flex flex-wrap gap-2">
          <Button icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true) } catch { /* clipboard blocked */ } }}>{copied ? t('Đã chép', 'Copied') : t('Chép mã', 'Copy codes')}</Button>
          <Button variant="primary" onClick={() => { setCodes(null); onFinished?.() }}>{t('Tôi đã cất mã', 'I have stored the codes')}</Button>
        </div>
      </div>
    )
  }

  return (
    <form className="grid gap-3" onSubmit={async (e) => {
      e.preventDefault()
      setErr('')
      if (next !== again) { setErr(t('Hai lần nhập mật khẩu mới không khớp.', 'The two new passwords differ.')); return }
      if (next.length < 10) { setErr(errors.too_short); return }
      setBusy(true)
      const r = await useAuth.getState().changePassword(current, next)
      setBusy(false)
      if (r.ok) { setCodes(r.recoveryCodes); setCurrent(''); setNext(''); setAgain('') } else setErr(errors[r.error] ?? r.error)
    }}>
      {forced && <p className="text-sm text-fg-2">{t('Bạn vừa mở khóa bằng mã khôi phục. Hãy đặt mật khẩu mới ngay; các mã cũ sẽ được thay bằng bộ mã mới.', 'You unlocked with a recovery code. Set a new password now; the old codes will be replaced by a new set.')}</p>}
      {!forced && <Field label={t('Mật khẩu hiện tại', 'Current password')}><Input type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required /></Field>}
      <Field label={t('Mật khẩu mới', 'New password')} hint={t('Ít nhất 10 ký tự. Một câu dài dễ nhớ là tốt nhất.', 'At least 10 characters. A long, memorable sentence works best.')}><Input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required /></Field>
      <Field label={t('Nhập lại mật khẩu mới', 'Repeat the new password')}><Input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required /></Field>
      {err && <p className="text-xs text-danger">{err}</p>}
      <div><Button variant="primary" type="submit" disabled={busy} icon={<KeyRound size={14} />}>{busy ? t('Đang lưu…', 'Saving…') : t('Đổi mật khẩu', 'Change password')}</Button></div>
    </form>
  )
}
