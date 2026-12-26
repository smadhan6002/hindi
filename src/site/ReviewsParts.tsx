import { useEffect, useRef, useState } from 'react'
import { REVIEW_ROLES, reviewHasLink, submitReview, type PublicReview, type SubmitResult } from './reviews'

const field = 'w-full rounded-xl bg-sand2/70 border border-coal/15 px-4 py-3 text-[16px] text-coal placeholder:text-coal/40 outline-none focus:border-sindoor transition-colors'
const MESSAGE: Record<Exclude<SubmitResult, 'ok'>, string> = {
  wait: 'You just sent a review. Please wait a minute before sending another.',
  short: 'Please write at least 10 characters (up to 600 characters).',
  links: 'Please write your review without web links.',
  busy: 'Many reviews are coming in right now. Please try again in a few minutes.',
  error: 'Could not send your review. Please check your internet and try again.',
}

/** Review submission card placed below the published reviews. */
export function ReviewForm({ focusSignal = 0 }: { focusSignal?: number }) {
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [body, setBody] = useState('')
  const [trap, setTrap] = useState('')   // hidden box: people never fill it, spam bots do
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  const [highlighted, setHighlighted] = useState(false)
  const sendingRef = useRef(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!focusSignal) return
    setDone(false)
    setHighlighted(true)
    const raf = requestAnimationFrame(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      cardRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
      nameRef.current?.focus({ preventScroll: true })
    })
    const timer = window.setTimeout(() => setHighlighted(false), 2600)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
    }
  }, [focusSignal])

  const trimmedBody = body.trim()
  const send = async () => {
    if (busy || sendingRef.current) return
    if (trap) { setDone(true); return }
    if (trimmedBody.length < 10 || trimmedBody.length > 600) {
      setErr(MESSAGE.short)
      return
    }
    if (reviewHasLink(`${trimmedBody} ${name.trim()} ${role}`)) {
      setErr(MESSAGE.links)
      return
    }
    sendingRef.current = true
    setBusy(true)
    setErr('')
    try {
      const r = await submitReview(name, role, body)
      if (r === 'ok') {
        setDone(true)
        setName('')
        setRole('')
        setBody('')
      } else {
        setErr(MESSAGE[r])
      }
    } finally {
      sendingRef.current = false
      setBusy(false)
    }
  }

  return (
    <div
      id="review-form"
      ref={cardRef}
      className={`rounded-3xl bg-sand border p-6 md:p-8 scroll-mt-24 md:scroll-mt-28 transition-[box-shadow,border-color] duration-300 ${
        highlighted
          ? 'border-sindoor ring-4 ring-gold/45 shadow-[0_20px_50px_-15px_rgba(15,42,34,0.22)]'
          : 'border-coal/12'
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-coal/10">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-[.2em] text-sindoor">Share Your Experience</p>
          <h3 className="mt-1 font-serif text-[26px] md:text-[32px] leading-tight text-coal">Write a review</h3>
        </div>
        <p className="text-[13px] text-coal-soft">Reviews are published after approval</p>
      </div>

      {done ? (
        <div className="mt-5 rounded-2xl bg-sand2/80 border border-coal/12 p-5" role="status">
          <p className="font-serif text-[24px] leading-tight text-coal">Thank you!</p>
          <p className="mt-1.5 text-[15.5px] text-coal/85">Thank you! Your review has been submitted and is awaiting admin approval.</p>
          <button type="button" onClick={() => setDone(false)} className="mt-4 text-[14px] font-semibold underline underline-offset-4 text-coal hover:text-sindoor transition-colors">
            Write another review
          </button>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void send() }} className="mt-5 space-y-4">
          <div className="grid md:grid-cols-2 gap-4 items-start">
            <div>
              <label htmlFor="rv-name" className="block text-[13px] font-semibold text-coal mb-1.5">Your name <span className="font-normal text-coal-soft">(optional)</span></label>
              <input ref={nameRef} id="rv-name" className={field} value={name} maxLength={60} onChange={(e) => { setName(e.target.value); if (err) setErr('') }} autoComplete="name" placeholder="e.g. Karthik / Parent" />
            </div>
            <div>
              <p className="text-[13px] font-semibold text-coal mb-1.5">I am a <span className="font-normal text-coal-soft">(optional)</span></p>
              <div className="flex flex-wrap gap-2">
                {REVIEW_ROLES.map((r) => (
                  <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(role === r ? '' : r)}
                    className={`h-10 px-3.5 rounded-full text-[13.5px] font-medium border transition-colors ${role === r ? 'bg-coal text-sand border-coal' : 'bg-sand2/60 border-coal/20 text-coal hover:border-coal'}`}>{r}</button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="rv-body" className="block text-[13px] font-semibold text-coal mb-1.5">Your review</label>
            <textarea id="rv-body" rows={4} className={`${field} resize-y`} value={body} maxLength={600} onChange={(e) => { setBody(e.target.value); if (err) setErr('') }} placeholder="Tell us about your experience at Dasagriva Hindi Institute" />
            <div className="mt-1 flex items-center justify-between text-[12px] text-coal-soft">
              <span>Minimum 10 characters, no web links</span>
              <span className="tabular-nums">{body.trim().length} / 600</span>
            </div>
          </div>

          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="website" />
          {err && <p className="text-[14px] font-medium text-sindoor2" role="alert">{err}</p>}

          <div className="flex items-center gap-4 pt-1">
            <button type="submit" disabled={busy || trimmedBody.length < 10} className="h-12 px-7 rounded-full bg-sindoor text-white font-semibold text-[15px] disabled:opacity-40 hover:bg-sindoor2 transition-colors">
              {busy ? 'Sending…' : 'Send Review'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

/** Published reviews: pinned ones first (the database sends them in that order). */
export function ReviewList({ list }: { list: PublicReview[] }) {
  const [all, setAll] = useState(false)
  const shown = all ? list : list.slice(0, 6)
  if (list.length === 0) return (
    <div className="rounded-3xl border border-dashed border-coal/25 bg-sand/50 p-8 text-center">
      <p className="font-serif text-[26px] leading-tight text-coal">Be the first to write a review</p>
      <p className="mt-2 text-[15px] text-coal-soft">Your words help other students and parents learn about Dasagriva Hindi Institute.</p>
    </div>
  )
  return (
    <>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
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
      {list.length > 6 && (
        <div className="mt-6 flex justify-center">
          <button type="button" onClick={() => setAll((v) => !v)} className="h-12 px-7 rounded-full border border-coal/25 font-semibold text-[15px] hover:bg-sand transition-colors">
            {all ? 'Show fewer reviews' : `Show all reviews (${list.length})`}
          </button>
        </div>
      )}
    </>
  )
}
