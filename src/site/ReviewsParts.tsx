import { useState } from 'react'
import { REVIEW_ROLES, submitReview, type PublicReview, type SubmitResult } from './reviews'

const field = 'w-full rounded-xl bg-sand border border-coal/15 px-4 py-3 text-[16px] text-coal placeholder:text-coal/40 outline-none focus:border-sindoor'
const MESSAGE: Record<Exclude<SubmitResult, 'ok'>, string> = {
  wait: 'You just sent a review. Please wait a minute before sending another.',
  short: 'Please write at least a short sentence (10 to 600 letters).',
  links: 'Please write your review without web links.',
  busy: 'Many reviews are coming in right now. Please try again in a few minutes.',
  error: 'Could not send your review. Please check your internet and try again.',
}

/** "Write a review" button that opens a short form: name (optional), who you are (optional) and the review. */
export function ReviewForm() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [body, setBody] = useState('')
  const [trap, setTrap] = useState('')   // hidden box: people never fill it, spam bots do
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)

  const send = async () => {
    if (busy) return
    if (trap) { setDone(true); return }
    setBusy(true); setErr('')
    const r = await submitReview(name, role, body)
    setBusy(false)
    if (r === 'ok') { setDone(true); setName(''); setRole(''); setBody('') } else setErr(MESSAGE[r])
  }

  if (done) return (
    <div className="mt-7 rounded-3xl bg-sand border border-coal/12 p-5" role="status">
      <p className="font-serif text-[24px] leading-tight text-coal">Thank you!</p>
      <p className="mt-1.5 text-[15px] text-coal-soft">Thank you! Your review is now on this page.</p>
      <button onClick={() => { setDone(false); setOpen(false) }} className="mt-3 text-[14px] font-semibold underline underline-offset-4">Close</button>
    </div>
  )
  if (!open) return (
    <button onClick={() => setOpen(true)} className="mt-7 h-12 px-7 rounded-full bg-coal text-sand font-semibold text-[15px] hover:bg-coal-soft transition-colors">Write a review</button>
  )
  return (
    <form onSubmit={(e) => { e.preventDefault(); void send() }} className="mt-7 rounded-3xl bg-sand border border-coal/12 p-5 md:p-6 space-y-4">
      <div>
        <label htmlFor="rv-name" className="block text-[13px] font-semibold text-coal mb-1.5">Your name <span className="font-normal text-coal-soft">(optional)</span></label>
        <input id="rv-name" className={field} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      </div>
      <div>
        <p className="text-[13px] font-semibold text-coal mb-1.5">I am a <span className="font-normal text-coal-soft">(optional)</span></p>
        <div className="flex flex-wrap gap-2">
          {REVIEW_ROLES.map((r) => (
            <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(role === r ? '' : r)}
              className={`h-10 px-4 rounded-full text-[14px] font-medium border transition-colors ${role === r ? 'bg-coal text-sand border-coal' : 'bg-sand border-coal/20 text-coal hover:border-coal'}`}>{r}</button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="rv-body" className="block text-[13px] font-semibold text-coal mb-1.5">Your review</label>
        <textarea id="rv-body" rows={5} className={`${field} resize-y`} value={body} maxLength={600} onChange={(e) => setBody(e.target.value)} placeholder="Tell us about your experience at Dasagriva Hindi Institute" />
        <p className="mt-1 text-[12px] text-coal-soft text-right">{body.trim().length} / 600</p>
      </div>
      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
      {err && <p className="text-[14px] font-medium text-sindoor2" role="alert">{err}</p>}
      <div className="flex items-center gap-4">
        <button type="submit" disabled={busy || body.trim().length < 10} className="h-12 px-7 rounded-full bg-sindoor text-white font-semibold text-[15px] disabled:opacity-40 hover:bg-sindoor2 transition-colors">{busy ? 'Sending…' : 'Send review'}</button>
        <button type="button" onClick={() => setOpen(false)} className="text-[14px] font-semibold text-coal-soft underline underline-offset-4">Cancel</button>
      </div>
    </form>
  )
}

/** Published reviews: pinned ones first (the database sends them in that order). */
export function ReviewList({ list }: { list: PublicReview[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, 6)
  if (list.length === 0) return (
    <div className="rounded-3xl border border-dashed border-coal/25 p-8 text-center">
      <p className="font-serif text-[26px] leading-tight text-coal">Be the first to write a review</p>
      <p className="mt-2 text-[15px] text-coal-soft">Your words help other students and parents.</p>
    </div>
  )
  return (
    <>
      <div className="grid sm:grid-cols-2 gap-4 md:gap-5">
        {shown.map((r) => (
          <figure key={r.id} className="rounded-3xl bg-sand border border-coal/10 p-6 md:p-7 flex flex-col">
            <span aria-hidden="true" className="font-serif text-[54px] leading-[.6] text-sindoor">“</span>
            <blockquote className="mt-2 mb-5 text-[16px] md:text-[17px] leading-[1.6] text-coal/90 whitespace-pre-line break-words">{r.body}</blockquote>
            <figcaption className="mt-auto pt-4 border-t border-coal/10">
              <p className="font-semibold text-coal">{r.name || 'Anonymous'}</p>
              {r.role && <p className="text-[12px] uppercase tracking-[.16em] text-sindoor">{r.role}</p>}
            </figcaption>
          </figure>
        ))}
      </div>
      {list.length > 6 && !all && (
        <button onClick={() => setAll(true)} className="mt-6 h-12 px-7 rounded-full border border-coal/25 font-semibold text-[15px] hover:bg-sand transition-colors">Show all reviews</button>
      )}
    </>
  )
}
