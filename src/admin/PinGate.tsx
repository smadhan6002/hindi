import { useCallback, useEffect, useState } from 'react'
import Logo from '../site/Logo'
import { login } from './access'
import { isInstalled } from '../native'

export default function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [pass, setPass] = useState('')
  const [msg, setMsg] = useState('')
  const [bad, setBad] = useState(false)
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)

  const submit = useCallback(async () => {
    if (busy || pass.length < 4) return
    setBusy(true); setMsg('')
    const r = await login(pass)
    setBusy(false)
    if (r === 'ok') { onUnlock(); return }
    setPass('')
    setBad(true); setTimeout(() => setBad(false), 450)
    setMsg(
      r === 'wrong' ? 'That passkey is not right. Try again.'
      : r === 'locked' ? 'Too many wrong tries. Please wait one minute.'
      : r === 'setup' ? 'The database is not set up yet. Please ask your developer to run the setup.'
      : 'Cannot reach the internet. Check your connection and try again.')
  }, [pass, busy, onUnlock])

  const press = useCallback((d: string) => { setMsg(''); setPass((p) => (p.length < 10 ? p + d : p)) }, [])
  const del = useCallback(() => setPass((p) => p.slice(0, -1)), [])

  useEffect(() => {
    if (forgot) return
    const h = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') del()
      else if (e.key === 'Enter') void submit()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [press, del, submit, forgot])

  const key = 'h-[58px] sm:h-[62px] rounded-full bg-white/12 hover:bg-white/20 active:bg-white/30 text-2xl font-bold transition'
  return (
    <div className="min-h-full bg-gradient-to-b from-deep to-brand text-white grid place-items-center px-5 py-6">
      <div className="w-full max-w-[340px] text-center">
        <div className="mx-auto w-32 rounded-3xl bg-white grid place-items-center shadow-xl p-2.5"><Logo size={108} full /></div>
        <h1 className="mt-4 text-2xl font-extrabold">{forgot ? 'Forgot your passkey?' : 'Enter your passkey'}</h1>
        <p className="mt-1 text-white/70 text-sm">{forgot ? 'It cannot be shown here for safety.' : 'Teacher login'}</p>

        {forgot ? (
          <div className="mt-6 text-left">
            <p className="text-white/85 text-[15px] leading-relaxed">Please ask your developer to reset it. Your students and classes are not deleted.</p>
            <button onClick={() => setForgot(false)} className="mt-6 w-full h-14 rounded-full bg-white/15 font-bold text-lg">Back</button>
          </div>
        ) : (
          <>
            <div className={`mt-5 h-6 flex justify-center items-center gap-3 ${bad ? 'shake' : ''}`} aria-label={`${pass.length} digits entered`}>
              {pass.length === 0 && <span className="text-white/40 text-sm">Type your passkey</span>}
              {[...pass].map((_, i) => <span key={i} className="w-4 h-4 rounded-full bg-sun" />)}
            </div>
            <p className="h-10 mt-2 text-sm font-semibold text-sun leading-snug" role="alert">{msg}</p>
            <div className="grid grid-cols-3 gap-2.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} onClick={() => press(d)} className={key}>{d}</button>)}
              <button onClick={del} aria-label="Delete last digit" className="h-[58px] sm:h-[62px] rounded-full text-white/80 grid place-items-center active:bg-white/10">
                <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 5H9l-6 7 6 7h12z" /><path d="m13 9 4 6M17 9l-4 6" /></svg>
              </button>
              <button onClick={() => press('0')} className={key}>0</button>
              <span />
            </div>
            <button onClick={() => void submit()} disabled={busy || pass.length < 4}
              className="mt-4 w-full h-13 rounded-full bg-sun font-bold text-lg disabled:opacity-40 active:scale-[.98] transition">
              {busy ? 'Checking…' : 'Unlock'}
            </button>
            <button onClick={() => setForgot(true)} className="mt-4 text-sm text-white/70 underline underline-offset-4">Forgot passkey?</button>
            {!isInstalled && <a href="/" className="block mt-3 text-xs text-white/50 hover:text-white/80">← Back to website</a>}
          </>
        )}
      </div>
    </div>
  )
}
