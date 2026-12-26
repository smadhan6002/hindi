import { createContext, useContext, useEffect, useRef, useState, type ElementType, type ReactNode } from 'react'
import Logo from './Logo'
import { phoneDigits, type SiteContent, type UiKey } from './content'
import { paletteStyle } from './palettes'
import { uploadPhoto } from '../admin/upload'
import { usePublicReviews } from './reviews'
import { ReviewForm, ReviewList } from './ReviewsParts'

/** Present only while the teacher is editing the site from the admin page. */
export interface EditApi {
  update: (fn: (c: SiteContent) => SiteContent) => void
  /** called while typing; `commit` applies the text typed so far */
  dirty: (commit: () => void) => void
  /** called when a text box finishes editing */
  done: () => void
  error: (message: string) => void
}
const EditCtx = createContext<EditApi | null>(null)

/** Text that becomes click-to-edit in edit mode. Saves when you click away or press Enter. */
function T({ value, onChange, as = 'span', className = '', ph = 'Click to write…' }: {
  value: string; onChange: (v: string) => void; as?: ElementType; className?: string; ph?: string
}) {
  const edit = useContext(EditCtx)
  const Tag = as
  if (!edit) return <Tag className={className}>{value}</Tag>
  const commit = (el: HTMLElement) => {
    const v = el.innerText.replace(/\s*\n+\s*/g, ' ').trim()
    if (v !== value) onChange(v)
  }
  return (
    <Tag className={`${className} ed-text`} contentEditable suppressContentEditableWarning spellCheck={false}
      data-ph={ph} title="Click to edit"
      onInput={(e: React.FormEvent<HTMLElement>) => { const el = e.currentTarget; edit.dirty(() => commit(el)) }}
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }}
      onPaste={(e: React.ClipboardEvent<HTMLElement>) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }}
      onBlur={(e: React.FocusEvent<HTMLElement>) => { commit(e.currentTarget); edit.done() }}>{value}</Tag>
  )
}

/** Covers a photo in edit mode; clicking it lets you pick a new photo. */
function Replace({ onPick, label = 'Click to replace photo' }: { onPick: (url: string) => void; label?: string }) {
  const edit = useContext(EditCtx)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  if (!edit) return null
  return (
    <>
      <button type="button" onClick={() => input.current?.click()} aria-label="Replace photo"
        className="absolute inset-0 z-10 grid place-items-center bg-ink/0 hover:bg-ink/35 transition-colors group/ph">
        <span className="pointer-events-none inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white text-ink text-sm font-semibold shadow-lg opacity-90 group-hover/ph:opacity-100">
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
          {busy ? 'Uploading…' : label}
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (!f) return
        setBusy(true)
        try { onPick(await uploadPhoto(f)) } catch (x) { edit.error(x instanceof Error ? x.message : 'Upload failed') } finally { setBusy(false) }
      }} />
    </>
  )
}

function AddPhotos({ onAdd }: { onAdd: (urls: string[]) => void }) {
  const edit = useContext(EditCtx)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  if (!edit) return null
  return (
    <button type="button" onClick={() => input.current?.click()}
      className="rounded-3xl border-2 border-dashed border-brand/40 bg-brand/5 hover:bg-brand/10 min-h-[160px] grid place-items-center text-brand font-semibold">
      {busy ? 'Uploading…' : '+ Add photos'}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={async (e) => {
        const files = [...(e.target.files ?? [])]
        e.target.value = ''
        if (!files.length) return
        setBusy(true)
        const urls: string[] = []
        try { for (const f of files) urls.push(await uploadPhoto(f)) } catch (x) { edit.error(x instanceof Error ? x.message : 'Upload failed') }
        if (urls.length) onAdd(urls)
        setBusy(false)
      }} />
    </button>
  )
}

function Reveal({ children, className = '', delay = 0, immediate = false }: { children: ReactNode; className?: string; delay?: number; immediate?: boolean }) {
  const edit = useContext(EditCtx)
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (edit || immediate) return
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.02 })
    io.observe(el)
    return () => io.disconnect()
  }, [edit, immediate])
  if (edit || immediate) return <div className={className}>{children}</div>
  return <div ref={ref} style={{ transitionDelay: `${delay}ms` }} className={`reveal ${on ? 'in' : ''} ${className}`}>{children}</div>
}

/** Section heading: the last words turn italic vermilion on the live site; while editing it is one text box. */
function Duo({ value, onChange, dark = false, className = '' }: { value: string; onChange: (v: string) => void; dark?: boolean; className?: string }) {
  const edit = useContext(EditCtx)
  const base = `font-serif block text-[32px] sm:text-[40px] md:text-[50px] leading-[1.02] tracking-[-.02em] ${dark ? 'text-sand' : 'text-coal'} ${className}`
  if (edit) return <T as="h2" className={base} value={value} onChange={onChange} />
  const w = value.trim().split(/\s+/)
  const n = w.length > 3 ? 2 : 1
  return <h2 className={base}>{w.slice(0, -n).join(' ')} <em className={`italic ${dark ? 'text-gold' : 'text-sindoor'}`}>{w.slice(-n).join(' ')}</em></h2>
}

const Star = ({ cls = 'w-3.5 h-3.5' }: { cls?: string }) => (
  <svg viewBox="0 0 24 24" className={`${cls} fill-current`} aria-hidden="true"><path d="m12 2 2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17l-6.1 3.6 1.4-6.8L2.2 9.1l6.9-.8z" /></svg>
)

/** Counts a pure numeric stat up from zero once, e.g. 0 → 16. Text such as "5–60+" is shown verbatim. */
function CountUp({ value }: { value: string }) {
  const trimmed = value.trim()
  const isPureNum = /^\d+(\.\d+)?$/.test(trimmed)
  const n = isPureNum ? parseFloat(trimmed) : Number.NaN
  const dec = isPureNum ? (trimmed.split('.')[1] || '').length : 0
  const [v, setV] = useState(Number.isNaN(n) ? value : (0).toFixed(dec))
  useEffect(() => {
    if (Number.isNaN(n) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(value); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1400)
      setV((n * (1 - Math.pow(1 - p, 3))).toFixed(dec))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const done = window.setTimeout(() => setV(value), 1600)
    return () => { cancelAnimationFrame(raf); window.clearTimeout(done) }
  }, [value, n, dec])
  return <>{v}</>
}

const Stars = ({ cls }: { cls?: string }) => <span className="inline-flex gap-0.5">{[0, 1, 2, 3, 4].map((i) => <Star key={i} cls={cls} />)}</span>
const Arrow = ({ cls = 'w-4 h-4' }: { cls?: string }) => (
  <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)
const Check = ({ cls = 'w-4 h-4' }: { cls?: string }) => (
  <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
)
const Shield = ({ cls = 'w-5 h-5' }: { cls?: string }) => (
  <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3 4 6.5v5.5c0 5 3.4 8.5 8 9.8 4.6-1.3 8-4.8 8-9.8V6.5L12 3z" /><path d="m9 12 2 2 4-4" /></svg>
)

function ModeIcon({ idx }: { idx: number }) {
  const cls = 'w-5 h-5'
  if (idx === 0) return <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10.5 12 4l9 6.5" /><path d="M5 9.5V20h14V9.5" /><path d="M9.5 20v-5.5h5V20" /></svg>
  if (idx === 1) return <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 21h8M12 17v4" /></svg>
  if (idx === 2) return <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" /></svg>
  return <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="13" width="4" height="6" rx="1.5" /><rect x="17" y="13" width="4" height="6" rx="1.5" /></svg>
}

const SPAN = ['col-span-2 row-span-2', 'col-span-1 row-span-1', 'col-span-1 row-span-2', 'col-span-1 row-span-1', 'col-span-2 row-span-1', 'col-span-2 row-span-1']
const ctl = 'w-9 h-9 rounded-full bg-white/95 text-ink grid place-items-center shadow hover:bg-white disabled:opacity-30'
const WRAP = 'mx-auto max-w-[1320px] px-5 md:px-10'

export default function Home({ content: c, edit }: { content: SiteContent; edit?: EditApi }) {
  const [open, setOpen] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const [prog, setProg] = useState(0)
  const [active, setActive] = useState('')
  const [reviewFocus, setReviewFocus] = useState(0)
  const pendingReviewScrollRef = useRef(false)

  const rv = usePublicReviews()
  const reviewsOn = !edit && rv.available   // stays hidden until the database has the reviews setup

  const openReviewForm = () => {
    if (edit) return
    if (document.getElementById('review-form')) {
      setReviewFocus((n) => n + 1)
      return
    }
    const sec = document.getElementById('reviews')
    if (sec) {
      sec.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
      setReviewFocus((n) => n + 1)
      return
    }
    pendingReviewScrollRef.current = true
  }

  useEffect(() => {
    if (!reviewsOn || !pendingReviewScrollRef.current) return
    pendingReviewScrollRef.current = false
    setReviewFocus((n) => n + 1)
  }, [reviewsOn])
  const secNo = (n: number) => String(n + (photos.length || edit ? 1 : 0) + 0).padStart(2, '0')
  const up = <K extends Exclude<keyof SiteContent, 'v'>>(k: K, v: Partial<SiteContent[K]>) => edit?.update((x) => ({ ...x, [k]: { ...x[k], ...v } }))
  /** an editable small label (button text, menu item, number...) */
  const U = (k: UiKey, cls = '') => <T className={cls} value={c.ui[k]} onChange={(v) => up('ui', { [k]: v } as Partial<SiteContent['ui']>)} />

  const phone = c.contact.phone
  const landline = c.contact.landline
  const TEL = `tel:+${phoneDigits(phone)}`
  const LAND_TEL = `tel:+${phoneDigits(landline)}`
  const WA = `https://wa.me/${phoneDigits(phone)}?text=${encodeURIComponent('Hello, I would like to know about Hindi courses at Dasagriva Hindi Institute.')}`
  const PLACE = `Dasagriva Hindi Institute, ${c.contact.address}`
  const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(PLACE)}`
  const MAP_EMBED = `https://www.google.com/maps?q=${encodeURIComponent(PLACE)}&output=embed`
  const photos = c.gallery.photos

  const setPhoto = (i: number, p: Partial<SiteContent['gallery']['photos'][number]>) =>
    up('gallery', { photos: photos.map((x, j) => (j === i ? { ...x, ...p } : x)) })
  const movePhoto = (i: number, by: number) => {
    const j = i + by
    if (j < 0 || j >= photos.length) return
    const next = [...photos]; [next[i], next[j]] = [next[j], next[i]]
    up('gallery', { photos: next })
  }

  useEffect(() => {
    if (edit) return
    const h = () => {
      setScrolled(window.scrollY > 12)
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProg(max > 0 ? Math.min(1, window.scrollY / max) : 0)
    }
    h()
    window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [edit])
  useEffect(() => {
    if (edit) return
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) }), { rootMargin: '-45% 0px -50% 0px' })
    ;['about', 'learning', 'gallery', 'why', 'reviews', 'contact'].forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [edit, photos.length, reviewsOn])
  const touchX = useRef<number | null>(null)
  // phones: the bottom Call/WhatsApp bar only shows when no other Call/WhatsApp buttons are on screen
  const [showBar, setShowBar] = useState(false)
  useEffect(() => {
    if (edit) return
    const seen: Record<string, boolean> = {}
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { seen[e.target.id] = e.isIntersecting })
      setShowBar(!seen['hero-cta'] && !seen['contact'] && !seen['site-footer'])
    })
    ;['hero-cta', 'contact', 'site-footer'].forEach((id) => { const el = document.getElementById(id); if (el) { seen[id] = id === 'hero-cta'; io.observe(el) } })
    return () => io.disconnect()
  }, [edit])
  const step = (by: number) => setLightbox((i) => (i === null ? i : (i + by + photos.length) % photos.length))
  useEffect(() => {
    if (lightbox === null) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
      if (e.key === 'ArrowRight') setLightbox((i) => (i === null ? i : (i + 1) % photos.length))
      if (e.key === 'ArrowLeft') setLightbox((i) => (i === null ? i : (i + photos.length - 1) % photos.length))
    }
    window.addEventListener('keydown', h)
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = prevOverflow }
  }, [lightbox, photos.length])

  const nav = ([['navAbout', '#about'], ['navLearning', '#learning'], ...(photos.length || edit ? [['navGallery', '#gallery']] : []), ['navWhy', '#why'], ...(reviewsOn ? [['navReviews', '#reviews']] : []), ['navContact', '#contact']] as [UiKey, string][])
  const lb = lightbox !== null ? photos[lightbox] : null
  const onDark = !edit && !scrolled

  const Label = ({ n, k, dark = false }: { n: string; k: 'about' | 'founder' | 'learning' | 'gallery' | 'why' | 'reviews' | 'contact'; dark?: boolean }) => (
    <div className={`flex items-center gap-4 text-[12px] font-medium uppercase tracking-[.2em] ${dark ? 'text-sand/55' : 'text-coal-soft'}`}>
      <span className="font-mono tracking-normal">§ {n}</span>
      <span className={`h-px flex-1 ${dark ? 'bg-sand/20' : 'bg-coal/15'}`} />
      <T value={c[k].eyebrow} onChange={(v) => up(k, { eyebrow: v })} />
    </div>
  )

  return (
    <EditCtx.Provider value={edit ?? null}>
    <div className="site bg-sand text-coal antialiased" style={paletteStyle(c.theme.palette)}>
      {/* Header */}
      <header className={edit ? 'relative z-20 bg-sand border-b border-coal/10' : `fixed inset-x-0 top-0 z-40 transition-[background-color,border-color] duration-300 ${scrolled ? 'bg-sand/95 backdrop-blur-lg border-b border-coal/10 shadow-[0_8px_30px_-20px_rgba(16,26,51,.45)]' : 'border-b border-transparent text-sand'}`}>
        <div className={`${WRAP} h-[66px] md:h-[72px] flex items-center justify-between gap-6`}>
          <a href="#top" className="flex items-center gap-3" aria-label="Dasagriva Hindi Institute home">
            <span className={onDark ? 'bg-white/95 rounded-lg p-1 grid shadow-sm' : 'grid'}><Logo size={36} /></span>
            <span className="flex items-baseline gap-2">
              <span className="font-serif text-[24px] leading-none">{U('brand')}</span>
              <span className={`hidden sm:inline text-[13px] font-medium tracking-wide ${onDark ? 'text-gold' : 'text-sindoor'}`}>{U('brandHi')}</span>
            </span>
          </a>
          <nav className="hidden lg:flex items-center gap-8 text-[14px]">
            {nav.map(([l, h]) => (
              <a key={h} href={h} className={`navlink relative py-1 transition-colors hover:text-sindoor ${onDark ? (active === h.slice(1) ? 'is-on' : 'opacity-85') : active === h.slice(1) ? 'is-on text-coal' : 'text-coal/70'}`}>{U(l)}</a>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <a href={TEL} className="hidden md:inline link-u text-[14px] font-medium tabular-nums">{phone}</a>
            <a href={WA} target="_blank" rel="noopener noreferrer" className={`hidden sm:inline-flex h-10 items-center gap-2 rounded-full px-5 text-[14px] font-medium hover:bg-sindoor hover:text-white transition-colors ${onDark ? 'bg-sand text-coal' : 'bg-coal text-sand'}`}>
              {U('book')} <Arrow cls="w-3.5 h-3.5" />
            </a>
            <button onClick={() => setOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={open}
              className="lg:hidden w-10 h-10 rounded-full border border-current/25 grid place-items-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 9h16M4 15h16" />}</svg>
            </button>
          </div>
        </div>
        {!edit && <div className="absolute left-0 bottom-0 h-[2px] bg-sindoor" style={{ width: `${prog * 100}%` }} aria-hidden="true" />}
        {open && (
          <div className="lg:hidden bg-sand text-coal border-t border-coal/10 px-5 pb-5">
            {nav.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)} className="block py-3.5 font-serif text-[22px] border-b border-coal/10">{U(l)}</a>)}
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <a href={TEL} className="flex h-12 items-center justify-center gap-1.5 rounded-full bg-sindoor text-white font-medium text-[14px]">{U('call')} {phone}</a>
              <a href={LAND_TEL} className="flex h-12 items-center justify-center rounded-full border border-coal/25 text-coal font-medium text-[14px]">{landline}</a>
            </div>
          </div>
        )}
      </header>

      <main id="main-content">
      {/* Hero */}
      <section id="top" className="relative isolate overflow-hidden bg-coal text-sand">
        <img src={c.hero.photo} alt="Hindi tuition class in progress at Dasagriva Hindi Institute in Old Washermanpet, Chennai" width={1400} height={1050} decoding="async" className="absolute inset-0 -z-10 w-full h-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b md:bg-gradient-to-r from-coal/95 via-coal/80 to-sindoor2/35" />
        <div className="absolute inset-x-0 bottom-0 h-48 -z-10 bg-gradient-to-t from-coal/90 to-transparent" />
        {edit && <div className="absolute right-4 top-4 z-20 w-48 h-12 rounded-full overflow-hidden"><Replace onPick={(u) => up('hero', { photo: u })} label="Change photo" /></div>}
        <div className={`${WRAP} ${edit ? 'pt-20' : 'pt-[110px] md:pt-[124px]'} pb-10 md:pb-14 min-h-[640px] md:min-h-[88vh] flex flex-col justify-end`}>
          <Reveal immediate>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="inline-flex items-center gap-2.5 rounded-full bg-sand/12 backdrop-blur-md ring-1 ring-sand/20 px-4 py-2 text-[13px] font-medium">
                <span className="text-gold font-semibold"><T value={c.hero.subtitle} onChange={(v) => up('hero', { subtitle: v })} /></span>
              </p>
              <p className="inline-flex items-center gap-2 rounded-full bg-sand/10 backdrop-blur-md ring-1 ring-sand/20 px-4 py-2 text-[13px]">
                <span className="text-gold"><Stars /></span>
                <span><b className="font-semibold"><T value={c.hero.rating} onChange={(v) => up('hero', { rating: v })} /></b> {U('onGoogle')}</span>
              </p>
            </div>
          </Reveal>
          <Reveal immediate delay={60}>
            <h1 className="mt-6 max-w-3xl">
              <span className="block text-[13px] sm:text-[14px] font-semibold uppercase tracking-[.22em] text-gold">
                <T value={c.hero.instituteName} onChange={(v) => up('hero', { instituteName: v })} />
              </span>
              <span className="block font-serif mt-2.5 text-[46px] sm:text-[62px] lg:text-[80px] leading-[.98] tracking-[-.02em]">
                <T value={c.hero.line1} onChange={(v) => up('hero', { line1: v })} /><br />
                <T as="em" className="italic text-gold" value={c.hero.line2} onChange={(v) => up('hero', { line2: v })} />
              </span>
            </h1>
          </Reveal>
          <Reveal immediate delay={120}>
            <T as="p" className="block mt-5 font-serif italic text-[21px] md:text-[26px] text-sand/95" value={c.hero.tagline} onChange={(v) => up('hero', { tagline: v })} />
            <T as="p" className="block mt-3 text-[16px] md:text-[18px] leading-relaxed text-sand/80 max-w-xl" value={c.hero.intro} onChange={(v) => up('hero', { intro: v })} />
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[14px] text-sand/85">
              <a href={TEL} className="hover:text-gold transition-colors">Mobile: <b className="font-semibold tabular-nums">{phone}</b></a>
              <a href={LAND_TEL} className="hover:text-gold transition-colors">Landline: <b className="font-semibold tabular-nums">{landline}</b></a>
            </div>
          </Reveal>
          <Reveal immediate delay={180}>
            <div id="hero-cta" className="mt-7 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2.5 sm:gap-3.5 max-w-md sm:max-w-none">
              <a href={WA} target="_blank" rel="noopener noreferrer" className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-sindoor px-6 text-white text-[15px] font-medium hover:bg-sindoor2 transition-colors">
                <span className="sm:hidden">{U('whatsappShort')}</span><span className="hidden sm:inline">{U('whatsapp')}</span> <Arrow cls="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </a>
              <a href={TEL} className="inline-flex h-12 items-center justify-center rounded-full bg-sand px-6 text-coal text-[15px] font-medium hover:bg-white transition-colors">
                <span className="sm:hidden">{U('call')}</span><span className="hidden sm:inline">{U('call')} {phone}</span>
              </a>
              <a
                href={reviewsOn ? '#review-form' : '#reviews'}
                onClick={(e) => { e.preventDefault(); openReviewForm() }}
                className="group col-span-2 sm:col-span-1 inline-flex h-12 items-center justify-center gap-2 rounded-full border border-gold/75 bg-coal/80 backdrop-blur-md px-6 text-sand text-[15px] font-medium shadow-[0_8px_24px_-10px_rgba(0,0,0,0.45)] hover:bg-gold hover:text-coal hover:border-gold transition-colors"
              >
                <Star cls="w-4 h-4 text-gold group-hover:text-coal transition-colors" />
                <span>Write a Review</span>
              </a>
            </div>
          </Reveal>
          <Reveal immediate delay={240}>
            <div className="mt-10 md:mt-14 pt-6 border-t border-sand/20 flex flex-wrap items-end justify-between gap-6">
              <dl className="grid grid-cols-3 gap-6 sm:gap-12">
                {([['stat1n', 'stat1l'], ['stat2n', 'stat2l'], ['stat3n', 'stat3l']] as [UiKey, UiKey][]).map(([n, l]) => (
                  <div key={n}><dd className="font-serif text-[32px] md:text-[38px] leading-none tabular-nums">{edit ? U(n) : <CountUp value={c.ui[n]} />}</dd><dt className="mt-1.5 text-[11.5px] uppercase tracking-[.16em] text-sand/60">{U(l)}</dt></div>
                ))}
              </dl>
              <T as="p" className="hidden md:block max-w-xs text-right text-[13px] text-sand/65" value={c.hero.photoNote} onChange={(v) => up('hero', { photoNote: v })} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Varnamala band */}
      <div className="bg-coal text-sand py-4 md:py-5 overflow-hidden" aria-hidden="true" lang="hi">
        {edit ? <div className="px-5 font-deva text-[24px] md:text-[30px] leading-snug" lang="hi">{U('letters')}</div> : <div className="marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-8 md:gap-10 pr-8 md:pr-10 font-deva text-[24px] md:text-[30px] leading-none">
              {c.ui.letters.split(/\s+/).filter(Boolean).map((ch, i) => <span key={i} className={i % 6 === 0 ? 'text-gold' : 'text-sand/85'}>{ch}</span>)}
            </div>
          ))}
        </div>}
      </div>

      {/* About: Hindi Is For Everyone + Safe & Secure Learning Space */}
      <section id="about" className="py-14 md:py-20">
        <div className={WRAP}>
          <Label n="01" k="about" />
          <div className="mt-7 md:mt-10 grid lg:grid-cols-12 gap-10 lg:gap-16">
            <Reveal className="lg:col-span-5">
              <figure className="fig lg:sticky lg:top-28">
                <div className="relative overflow-hidden aspect-[4/3] sm:aspect-[4/5] bg-sand2">
                  <img src={c.about.photo} alt="Hindi classroom and learning space at Dasagriva Hindi Institute, Chennai" width={1158} height={1400} loading="lazy" decoding="async" className="photo w-full h-full object-cover object-top" />
                  <Replace onPick={(u) => up('about', { photo: u })} />
                </div>
                <figcaption className="mt-3 flex gap-3 text-[13px] text-coal-soft"><span className="font-mono text-coal">{U('aboutFig')}</span>{U('aboutCaption')}</figcaption>
              </figure>
            </Reveal>
            <Reveal delay={100} className="lg:col-span-7">
              <Duo value={c.about.title} onChange={(v) => up('about', { title: v })} />
              <T as="p" className="block mt-5 font-serif italic text-[21px] md:text-[24px] leading-snug text-sindoor" value={c.about.subtitle} onChange={(v) => up('about', { subtitle: v })} />
              <T as="p" className="block mt-3 text-[16.5px] md:text-[18px] leading-[1.65] text-coal/85 max-w-2xl" value={c.about.body} onChange={(v) => up('about', { body: v })} />
              <ol className="mt-7 border-t border-coal">
                {c.about.points.map((t, i) => (edit || t) && (
                  <li key={i} className="grid grid-cols-[40px_1fr] gap-3 py-4 border-b border-coal/15 items-baseline">
                    <span className="font-serif italic text-[24px] leading-none text-sindoor">{i + 1}.</span>
                    <T className="text-[15.5px] md:text-[16.5px] font-medium leading-relaxed" value={t} onChange={(v) => up('about', { points: c.about.points.map((x, j) => (j === i ? v : x)) })} />
                  </li>
                ))}
              </ol>

              {/* Safe and Secure Learning Space */}
              <div className="mt-10 rounded-3xl bg-sand2 border border-coal/12 p-6 md:p-8">
                <div className="flex items-start gap-3.5">
                  <span className="w-10 h-10 rounded-full bg-sindoor text-white grid place-items-center shrink-0">
                    <Shield />
                  </span>
                  <div>
                    <p className="text-[11.5px] font-semibold uppercase tracking-[.2em] text-sindoor">
                      <T value={c.safety.eyebrow} onChange={(v) => up('safety', { eyebrow: v })} />
                    </p>
                    <h3 className="mt-1 font-serif text-[26px] md:text-[32px] leading-tight text-coal">
                      <T value={c.safety.title} onChange={(v) => up('safety', { title: v })} />
                    </h3>
                    <T as="p" className="block mt-1.5 text-[15px] text-coal-soft" value={c.safety.subtitle} onChange={(v) => up('safety', { subtitle: v })} />
                  </div>
                </div>
                <ul className="mt-5 pt-4 border-t border-coal/12 grid gap-3">
                  {c.safety.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-[15.5px] font-medium text-coal">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-coal text-sand grid place-items-center shrink-0"><Check cls="w-3 h-3" /></span>
                      <T value={item} onChange={(v) => up('safety', { items: c.safety.items.map((x, j) => (j === i ? v : x)) })} />
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* About the Founder */}
      <section id="founder" className="py-14 md:py-20 border-t border-coal/10">
        <div className={WRAP}>
          <Label n="02" k="founder" />
          <div className="mt-7 md:mt-10 grid lg:grid-cols-12 gap-9 lg:gap-16">
            <Reveal className="lg:col-span-5">
              <figure className="fig lg:sticky lg:top-28 max-w-md mx-auto lg:max-w-none">
                <div className="relative overflow-hidden aspect-[4/5] rounded-3xl bg-sand2">
                  <img src={c.founder.photo} alt={`${c.founder.name}, ${c.founder.role} at Dasagriva Hindi Institute, Chennai`} width={1100} height={1412} loading="lazy" decoding="async" className="photo w-full h-full object-cover object-top" />
                </div>
                <figcaption className="mt-3 text-[13px] text-coal-soft"><span className="font-semibold text-coal">{c.founder.name}</span> · {c.founder.role}</figcaption>
              </figure>
            </Reveal>
            <Reveal delay={100} className="lg:col-span-7">
              <h2 className="font-serif text-[40px] sm:text-[48px] md:text-[60px] leading-[1.02] tracking-[-.02em] text-coal break-words">{c.founder.name}</h2>
              <p className="mt-2 font-serif italic text-[21px] md:text-[25px] leading-snug text-sindoor">{c.founder.role}</p>
              <p className="text-[14px] text-coal-soft">{c.founder.place}</p>
              <div className="mt-6 space-y-3.5 text-[16px] md:text-[17.5px] leading-[1.65] text-coal/85 max-w-2xl">
                {c.founder.intro.map((t, i) => <p key={i}>{t}</p>)}
              </div>

              <div className="mt-8 rounded-3xl bg-sand2 border border-coal/12 p-5 md:p-7">
                <h3 className="text-[11.5px] font-semibold uppercase tracking-[.2em] text-sindoor">Educational Qualifications</h3>
                <ul className="mt-4 grid gap-3">
                  {c.founder.qualifications.map((q, i) => (
                    <li key={i} className="flex items-start gap-3 text-[15.5px] font-medium text-coal">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-coal text-sand grid place-items-center shrink-0"><Check cls="w-3 h-3" /></span>{q}
                    </li>
                  ))}
                </ul>
              </div>

              {c.founder.sections.map((s) => (
                <div key={s.title} className="mt-9 pt-7 border-t border-coal/15">
                  <h3 className="font-serif text-[27px] md:text-[32px] leading-tight text-coal">{s.title}</h3>
                  <div className="mt-3 space-y-3 text-[16px] md:text-[17px] leading-[1.65] text-coal/80 max-w-2xl">
                    {s.paragraphs.map((t, i) => <p key={i}>{t}</p>)}
                  </div>
                </div>
              ))}

              <figure className="mt-9 rounded-3xl bg-coal text-sand p-6 md:p-9">
                <figcaption className="text-[11.5px] font-semibold uppercase tracking-[.2em] text-gold">A Personal Belief</figcaption>
                <blockquote className="mt-4 space-y-3 font-serif italic text-[23px] md:text-[29px] leading-[1.3]">
                  {c.founder.quote.map((t, i) => <p key={i}>{i === 0 ? '“' : ''}{t}{i === c.founder.quote.length - 1 ? '”' : ''}</p>)}
                </blockquote>
                <p className="mt-5 text-[14px] text-sand/70">– {c.founder.name}<br />{c.founder.role}, {c.founder.place}</p>
              </figure>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Courses Offered & Learning Modes */}
      <section id="learning" className="py-14 md:py-20 bg-sand2">
        <div className={WRAP}>
          <Label n="03" k="learning" />
          <div className="mt-7 md:mt-10 grid lg:grid-cols-12 gap-6 lg:gap-10 items-end">
            <Reveal className="lg:col-span-7"><Duo value={c.learning.title} onChange={(v) => up('learning', { title: v })} /></Reveal>
            <Reveal delay={100} className="lg:col-span-5"><T as="p" className="block text-[16px] md:text-[17px] leading-relaxed text-coal-soft" value={c.learning.intro} onChange={(v) => up('learning', { intro: v })} /></Reveal>
          </div>

          {/* 1. DBHPS Hindi Examinations */}
          <Reveal delay={60}>
            <div className="mt-10 rounded-3xl bg-sand border border-coal/12 p-6 md:p-9">
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-5 border-b border-coal/12">
                <div>
                  <span className="inline-block rounded-full bg-sindoor/10 text-sindoor px-3.5 py-1 text-[12px] font-semibold uppercase tracking-[.14em]">
                    <T value={c.learning.dbhps.subtitle} onChange={(v) => up('learning', { dbhps: { ...c.learning.dbhps, subtitle: v } })} />
                  </span>
                  <h3 className="mt-3 font-serif text-[28px] md:text-[36px] leading-tight text-coal">
                    <T value={c.learning.dbhps.title} onChange={(v) => up('learning', { dbhps: { ...c.learning.dbhps, title: v } })} />
                  </h3>
                </div>
                <T as="p" className="text-[15px] text-coal-soft" value={c.learning.dbhps.lead} onChange={(v) => up('learning', { dbhps: { ...c.learning.dbhps, lead: v } })} />
              </div>

              <div className="mt-6 grid md:grid-cols-3 gap-6">
                {c.learning.dbhps.groups.map((grp, gi) => (
                  <div key={gi} className="rounded-2xl bg-sand2/75 border border-coal/10 p-5">
                    <p className="font-mono text-[11px] uppercase tracking-[.18em] text-sindoor font-semibold">
                      <T value={grp.group} onChange={(v) => up('learning', {
                        dbhps: { ...c.learning.dbhps, groups: c.learning.dbhps.groups.map((g, j) => (j === gi ? { ...g, group: v } : g)) },
                      })} />
                    </p>
                    <ol className="mt-3.5 space-y-2.5">
                      {grp.exams.map((ex, ei) => (
                        <li key={ei} className="flex items-center gap-2.5 font-serif text-[20px] leading-snug text-coal">
                          <span className="w-2 h-2 rounded-full bg-sindoor shrink-0" />
                          <T value={ex} onChange={(v) => up('learning', {
                            dbhps: {
                              ...c.learning.dbhps,
                              groups: c.learning.dbhps.groups.map((g, j) => (j === gi ? { ...g, exams: g.exams.map((x, k) => (k === ei ? v : x)) } : g)),
                            },
                          })} />
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {/* 2. Spoken Hindi & 3. School Hindi */}
          <div className="mt-6 grid lg:grid-cols-12 gap-6">
            <Reveal delay={100} className="lg:col-span-7">
              <div className="h-full rounded-3xl bg-sand border border-coal/12 p-6 md:p-8">
                <span className="inline-block rounded-full bg-coal text-sand px-3.5 py-1 text-[12px] font-semibold uppercase tracking-[.14em]">
                  <T value={c.learning.spoken.subtitle} onChange={(v) => up('learning', { spoken: { ...c.learning.spoken, subtitle: v } })} />
                </span>
                <h3 className="mt-3 font-serif text-[28px] md:text-[34px] leading-tight text-coal">
                  <T value={c.learning.spoken.title} onChange={(v) => up('learning', { spoken: { ...c.learning.spoken, title: v } })} />
                </h3>
                <T as="p" className="block mt-2 text-[15px] text-coal-soft" value={c.learning.spoken.lead} onChange={(v) => up('learning', { spoken: { ...c.learning.spoken, lead: v } })} />
                <ul className="mt-5 pt-5 border-t border-coal/12 grid sm:grid-cols-2 gap-3.5">
                  {c.learning.spoken.items.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-[15.5px] font-medium text-coal">
                      <span className="mt-0.5 w-5 h-5 rounded-full bg-sindoor/12 text-sindoor grid place-items-center shrink-0"><Check cls="w-3.5 h-3.5" /></span>
                      <T value={pt} onChange={(v) => up('learning', {
                        spoken: { ...c.learning.spoken, items: c.learning.spoken.items.map((x, j) => (j === i ? v : x)) },
                      })} />
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={140} className="lg:col-span-5">
              <div className="h-full rounded-3xl bg-coal text-sand p-6 md:p-8 flex flex-col justify-between">
                <div>
                  <span className="inline-block rounded-full bg-sand/15 text-gold px-3.5 py-1 text-[12px] font-semibold uppercase tracking-[.14em]">
                    <T value={c.learning.school.subtitle} onChange={(v) => up('learning', { school: { ...c.learning.school, subtitle: v } })} />
                  </span>
                  <h3 className="mt-3 font-serif text-[28px] md:text-[34px] leading-tight text-sand">
                    <T value={c.learning.school.title} onChange={(v) => up('learning', { school: { ...c.learning.school, title: v } })} />
                  </h3>
                  <T as="p" className="block mt-4 text-[16px] md:text-[17px] leading-relaxed text-sand/80" value={c.learning.school.body} onChange={(v) => up('learning', { school: { ...c.learning.school, body: v } })} />
                </div>
                <div className="mt-8 pt-5 border-t border-sand/15">
                  <a href={WA} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[15px] font-medium text-gold hover:text-sand transition-colors">
                    Enquire about batches <Arrow cls="w-4 h-4" />
                  </a>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Learning Modes */}
          <Reveal delay={160}>
            <div className="mt-10 pt-10 border-t border-coal/15">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-[12px] font-semibold uppercase tracking-[.2em] text-sindoor">
                    <T value={c.learning.modes.title} onChange={(v) => up('learning', { modes: { ...c.learning.modes, title: v } })} />
                  </h3>
                  <T as="p" className="block mt-1.5 font-serif text-[26px] md:text-[32px] leading-tight text-coal" value={c.learning.modes.lead} onChange={(v) => up('learning', { modes: { ...c.learning.modes, lead: v } })} />
                </div>
              </div>
              <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {c.learning.modes.items.map((mode, i) => (
                  <div key={i} className="rounded-2xl bg-sand border border-coal/12 p-4 sm:p-5 flex items-center gap-3.5 hover:border-sindoor/50 transition-colors">
                    <span className="w-11 h-11 rounded-full bg-sand2 text-sindoor grid place-items-center shrink-0">
                      <ModeIcon idx={i} />
                    </span>
                    <T as="span" className="font-serif text-[19px] sm:text-[21px] leading-tight text-coal" value={mode} onChange={(v) => up('learning', {
                      modes: { ...c.learning.modes, items: c.learning.modes.items.map((x, j) => (j === i ? v : x)) },
                    })} />
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Gallery */}
      {(photos.length > 0 || edit) && (
        <section id="gallery" className="py-14 md:py-20">
          <div className={WRAP}>
            <Label n="04" k="gallery" />
            <div className="mt-7 md:mt-10 flex flex-wrap items-end justify-between gap-6">
              <Reveal><Duo value={c.gallery.title} onChange={(v) => up('gallery', { title: v })} /></Reveal>
            </div>
            <div className="mt-8 md:mt-10 grid grid-cols-2 md:grid-cols-4 grid-flow-dense auto-rows-[120px] sm:auto-rows-[170px] md:auto-rows-[190px] gap-2 md:gap-3">
              {photos.map((g, i) => (
                <Reveal key={g.src + i} delay={(i % 4) * 70} className={SPAN[i % SPAN.length]}>
                  {edit ? (
                    <div className="relative w-full h-full overflow-hidden bg-coal/5">
                      <img src={g.src} alt={g.alt || g.cap} className="absolute inset-0 w-full h-full object-cover" />
                      <Replace onPick={(u) => setPhoto(i, { src: u })} label="Replace" />
                      <div className="absolute top-2 left-2 z-20 flex gap-1.5">
                        <button className={ctl} aria-label="Move photo earlier" disabled={i === 0} onClick={() => movePhoto(i, -1)}>
                          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6" /></svg>
                        </button>
                        <button className={ctl} aria-label="Move photo later" disabled={i === photos.length - 1} onClick={() => movePhoto(i, 1)}>
                          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
                        </button>
                      </div>
                      <button className={`${ctl} absolute top-2 right-2 z-20 text-red-600`} aria-label="Remove photo"
                        onClick={() => { if (window.confirm('Remove this photo from the website?')) up('gallery', { photos: photos.filter((_, j) => j !== i) }) }}>
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
                      </button>
                      <div className="absolute inset-x-0 bottom-0 z-20 p-3 bg-gradient-to-t from-black/75 to-transparent text-white text-[13px] font-medium">
                        <T value={g.cap} ph="Click to add a caption" onChange={(v) => setPhoto(i, { cap: v, alt: v })} />
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setLightbox(i)} className="group relative block w-full h-full overflow-hidden bg-coal/5" aria-label={`Open photo: ${g.cap}`}>
                      <img src={g.src} alt={g.alt || g.cap || 'Classroom moment at Dasagriva Hindi Institute, Chennai'} loading="lazy" decoding="async" className="photo absolute inset-0 w-full h-full object-cover" />
                      <span className="absolute inset-0 bg-coal/0 group-hover:bg-coal/20 transition-colors duration-500" aria-hidden="true" />
                      <span className="absolute right-3 top-3 w-10 h-10 rounded-full bg-sand/95 text-coal grid place-items-center opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300" aria-hidden="true">
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
                      </span>
                    </button>
                  )}
                </Reveal>
              ))}
              {edit && <div className="col-span-2 md:col-span-1"><AddPhotos onAdd={(urls) => up('gallery', { photos: [...photos, ...urls.map((src) => ({ src, alt: '', cap: '' }))] })} /></div>}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Dasagriva Hindi Institute */}
      <section id="why" className="py-14 md:py-20 bg-coal text-sand">
        <div className={WRAP}>
          <Label n={photos.length || edit ? '05' : '04'} k="why" dark />
          <div className="mt-7 md:mt-10 grid lg:grid-cols-12 gap-10 lg:gap-14">
            <Reveal className="lg:col-span-5">
              <Duo dark value={c.why.title} onChange={(v) => up('why', { title: v })} />
              <T as="p" className="block mt-5 text-[16px] md:text-[17px] leading-relaxed text-sand/70" value={c.why.intro} onChange={(v) => up('why', { intro: v })} />
              <div className="mt-8 pt-6 border-t border-sand/15 flex items-end gap-5">
                <T className="font-serif text-[76px] md:text-[92px] leading-[.8] tracking-[-.03em]" value={c.hero.rating} onChange={(v) => up('hero', { rating: v })} />
                <div className="pb-1">
                  <span className="text-gold"><Stars cls="w-4 h-4" /></span>
                  <p className="mt-2 text-[14px] text-sand/65">{U('whyRating')}</p>
                  <a href={MAP} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-[14px] link-u">{U('readGoogle')} <Arrow cls="w-3.5 h-3.5" /></a>
                </div>
              </div>
            </Reveal>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 border-t border-l border-sand/15 self-start">
              {c.why.items.map((w, i) => {
                const spanFull = c.why.items.length % 2 === 1 && i === c.why.items.length - 1
                return (
                  <Reveal key={i} delay={i * 70} className={spanFull ? 'sm:col-span-2' : ''}>
                    <div className="h-full p-5 sm:p-6 md:p-7 border-r border-b border-sand/15 flex flex-col hover:bg-sand/[.04] transition-colors">
                      <span className="font-serif italic text-[30px] md:text-[36px] leading-none text-sindoor">{String(i + 1).padStart(2, '0')}</span>
                      <T as="h3" className="block mt-4 sm:mt-6 font-serif text-[21px] sm:text-[24px] leading-tight text-sand" value={w.title} onChange={(v) => up('why', { items: c.why.items.map((x, j) => (j === i ? { ...x, title: v } : x)) })} />
                      <T as="p" className="block mt-2 text-[14px] sm:text-[15px] leading-relaxed text-sand/70" value={w.text} onChange={(v) => up('why', { items: c.why.items.map((x, j) => (j === i ? { ...x, text: v } : x)) })} />
                    </div>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Reviews written by visitors */}
      {reviewsOn && (
        <section id="reviews" className="py-14 md:py-20 bg-sand2">
          <div className={WRAP}>
            <Label n={secNo(5)} k="reviews" />
            <Reveal className="mt-7 md:mt-10 max-w-2xl">
              <Duo value={c.reviews.title} onChange={(v) => up('reviews', { title: v })} />
              <T as="p" className="block mt-4 text-[16px] md:text-[17px] leading-relaxed text-coal-soft" value={c.reviews.intro} onChange={(v) => up('reviews', { intro: v })} />
            </Reveal>
            <Reveal delay={80} className="mt-8 md:mt-10">
              <ReviewList list={rv.list} />
            </Reveal>
            <Reveal delay={140} className="mt-10 md:mt-12 max-w-3xl">
              <ReviewForm focusSignal={reviewFocus} />
            </Reveal>
          </div>
        </section>
      )}

      {/* Your Dream, Our Commitment band */}
      <section className="relative overflow-hidden bg-[linear-gradient(115deg,var(--color-sindoor),var(--color-sindoor2))] text-white py-14 md:py-20 text-center">
        <span aria-hidden="true" className="absolute -left-6 -bottom-16 font-deva text-[160px] leading-none text-white/[.08] select-none">अ</span>
        <span aria-hidden="true" className="absolute -right-4 -top-20 font-deva text-[160px] leading-none text-white/[.08] select-none">ज्ञ</span>
        <div className="relative max-w-4xl mx-auto px-5">
          <p className="text-[12px] font-semibold uppercase tracking-[.25em] text-white/80"><T value={c.band.eyebrow} onChange={(v) => up('band', { eyebrow: v })} /></p>
          <T as="p" className="block mt-4 font-serif text-[30px] sm:text-[42px] md:text-[52px] leading-[1.15]" value={c.band.english} onChange={(v) => up('band', { english: v })} />
          <T as="p" className="block mt-4 font-serif italic text-[20px] md:text-[25px] text-white/95" value={c.band.subline} onChange={(v) => up('band', { subline: v })} />
          <T as="p" className="block mt-6 text-[13px] font-semibold uppercase tracking-[.22em] text-white/85" value={c.band.motto} onChange={(v) => up('band', { motto: v })} />
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="py-14 md:py-20">
        <div className={WRAP}>
          <Label n={secNo(5 + (reviewsOn ? 1 : 0))} k="contact" />
          <div className="mt-7 md:mt-10 grid lg:grid-cols-12 gap-10 lg:gap-14">
            <Reveal className="lg:col-span-5">
              <Duo value={c.contact.title} onChange={(v) => up('contact', { title: v })} />
              <T as="p" className="block mt-4 text-[16px] md:text-[17px] leading-relaxed text-coal-soft" value={c.contact.intro} onChange={(v) => up('contact', { intro: v })} />
              <dl className="mt-7 border-t border-coal">
                <div className="py-5 border-b border-coal/15 grid grid-cols-[100px_1fr] gap-4 items-baseline">
                  <dt className="text-[12px] uppercase tracking-[.18em] text-coal-soft">{U('lblPhone')}</dt>
                  <dd className="font-serif text-[28px] md:text-[32px] leading-none tabular-nums">{edit ? <T value={phone} onChange={(v) => up('contact', { phone: v })} /> : <a href={TEL} className="hover:text-sindoor transition-colors">{phone}</a>}</dd>
                </div>
                <div className="py-5 border-b border-coal/15 grid grid-cols-[100px_1fr] gap-4 items-baseline">
                  <dt className="text-[12px] uppercase tracking-[.18em] text-coal-soft">{U('lblLandline')}</dt>
                  <dd className="font-serif text-[24px] md:text-[28px] leading-none tabular-nums">{edit ? <T value={landline} onChange={(v) => up('contact', { landline: v })} /> : <a href={LAND_TEL} className="hover:text-sindoor transition-colors">{landline}</a>}</dd>
                </div>
                <div className="py-5 border-b border-coal/15 grid grid-cols-[100px_1fr] gap-4 items-baseline">
                  <dt className="text-[12px] uppercase tracking-[.18em] text-coal-soft">{U('lblAddress')}</dt>
                  <T as="dd" className="block text-[15.5px] leading-relaxed" value={c.contact.address} onChange={(v) => up('contact', { address: v })} />
                </div>
                <div className="py-5 border-b border-coal/15 grid grid-cols-[100px_1fr] gap-4 items-baseline">
                  <dt className="text-[12px] uppercase tracking-[.18em] text-coal-soft">{U('lblWhatsapp')}</dt>
                  <dd><a href={WA} target="_blank" rel="noopener noreferrer" className="link-u inline-flex items-center gap-2 text-[16px]">{U('sendMsg')} <Arrow cls="w-3.5 h-3.5" /></a></dd>
                </div>
              </dl>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={TEL} className="inline-flex h-12 items-center rounded-full bg-sindoor px-6 text-white font-medium hover:bg-coal transition-colors">{U('callNow')}</a>
                <a href={LAND_TEL} className="inline-flex h-12 items-center rounded-full border border-coal/25 px-6 font-medium hover:border-coal transition-colors">{U('callLandline')}</a>
                <a href={MAP} target="_blank" rel="noopener noreferrer" className="group inline-flex h-12 items-center gap-2 rounded-full border border-coal/25 px-6 font-medium hover:border-coal transition-colors">{U('directions')} <Arrow cls="w-4 h-4 transition-transform group-hover:translate-x-1" /></a>
              </div>
            </Reveal>
            <Reveal delay={100} className="lg:col-span-7">
              <div className="relative h-full min-h-[300px] md:min-h-[460px] overflow-hidden bg-sand2">
                <iframe title="Dasagriva Hindi Institute on Google Maps" src={MAP_EMBED} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="map relative z-0 w-full h-full min-h-[300px] md:min-h-[460px] border-0" />
              </div>
            </Reveal>
          </div>
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer id="site-footer" className="bg-coal text-sand overflow-hidden">
        <div className={`${WRAP} pt-14 md:pt-20`}>
          <div className="grid lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8">
              <p className="text-[12px] uppercase tracking-[.22em] text-sand/55"><T value={c.cta.eyebrow} onChange={(v) => up('cta', { eyebrow: v })} /></p>
              <T as="p" className="block mt-4 font-serif text-[36px] sm:text-[46px] md:text-[56px] leading-[1.04] tracking-[-.02em]" value={c.cta.title} onChange={(v) => up('cta', { title: v })} />
              <T as="p" className="block mt-4 text-[15px] tracking-wide text-gold" value={c.cta.intro} onChange={(v) => up('cta', { intro: v })} />
            </div>
            <div className="lg:col-span-4 flex flex-wrap gap-3 lg:justify-end">
              <a href={TEL} className="inline-flex h-12 items-center gap-1.5 rounded-full bg-sindoor px-6 text-white font-medium hover:bg-sand hover:text-coal transition-colors">{U('call')} {phone}</a>
              <a href={WA} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center rounded-full border border-sand/30 px-6 font-medium hover:border-sand transition-colors">{U('whatsappShort')}</a>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-sand/15 grid grid-cols-2 md:grid-cols-4 gap-8 text-[14px] text-sand/60">
            <div className="col-span-2 flex items-start gap-3">
              <span className="bg-white rounded-lg p-1.5 shrink-0"><Logo size={36} /></span>
              <span><span className="block font-serif text-[22px] leading-none text-sand">{U('footerName')}</span><span className="block mt-2 leading-relaxed">{U('footerPlace')}</span></span>
            </div>
            <ul className="space-y-2">{nav.map(([l, h]) => <li key={h}><a href={h} className="hover:text-sand transition-colors">{U(l)}</a></li>)}</ul>
            <div className="space-y-1.5">
              <p><a href={TEL} className="text-sand hover:text-sindoor transition-colors">Mobile: {phone}</a></p>
              <p><a href={LAND_TEL} className="text-sand/85 hover:text-sindoor transition-colors">Landline: {landline}</a></p>
              <p className="pt-2">© {new Date().getFullYear()} {U('copyright')}</p>
            </div>
          </div>
          <div className="relative z-10 mt-8 pt-6 border-t border-sand/10 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] text-sand/65">
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5">
              <span>This website is created by <span className="font-medium text-sand/85">DOMINOVA</span></span>
              <span aria-hidden="true" className="text-sand/30">|</span>
              <a
                href="https://www.instagram.com/dominova.tech/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DOMINOVA on Instagram"
                className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sand/85 hover:text-gold transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
                <span>Instagram</span>
              </a>
            </div>
          </div>
        </div>
        <div aria-hidden={!edit} className={`mt-10 font-serif text-sand/[.07] text-[19vw] leading-[.78] tracking-[-.045em] text-center whitespace-nowrap select-none ${edit ? '' : 'pointer-events-none'}`}>{U('bigWord')}</div>
      </footer>

      {!edit && (
        <div aria-hidden={!showBar} className={`sm:hidden fixed inset-x-0 bottom-0 z-30 flex gap-2 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] bg-sand/95 backdrop-blur-lg border-t border-coal/10 transition-transform duration-300 ${showBar ? 'translate-y-0' : 'translate-y-full pointer-events-none'}`}>
          <a href={TEL} className="flex-1 h-12 rounded-full bg-coal text-sand font-medium grid place-items-center">{U('call')}</a>
          <a href={WA} target="_blank" rel="noopener noreferrer" className="flex-1 h-12 rounded-full bg-sindoor text-white font-medium grid place-items-center">{U('whatsappShort')}</a>
        </div>
      )}

      {!edit && lb && lightbox !== null && (
        <div className="lb-in fixed inset-0 z-50 bg-[#100f0d]/95 backdrop-blur-sm grid place-items-center p-4 md:p-10" onClick={() => setLightbox(null)} role="dialog" aria-modal="true" aria-label="Photo viewer"
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
          onTouchEnd={(e) => { const s0 = touchX.current; touchX.current = null; if (s0 === null) return; const dx = e.changedTouches[0].clientX - s0; if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1) }}>
          <span className="absolute top-5 left-5 md:left-8 font-mono text-[13px] text-white/60 tabular-nums">{String(lightbox + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span>
          <button className="absolute top-3 right-3 md:top-5 md:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white grid place-items-center transition-colors" aria-label="Close" onClick={() => setLightbox(null)}>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
          <button className="hidden sm:grid absolute left-4 md:left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white place-items-center transition-colors" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); step(-1) }}>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6" /></svg>
          </button>
          <button className="hidden sm:grid absolute right-4 md:right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white place-items-center transition-colors" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); step(1) }}>
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
          </button>
          <img key={lightbox} src={lb.src} alt={lb.alt || lb.cap} onClick={(e) => e.stopPropagation()} className="lb-img max-h-[78vh] md:max-h-[84vh] max-w-full w-auto object-contain shadow-2xl" />
          <div className="absolute bottom-6 inset-x-0 flex justify-center gap-1.5" aria-hidden="true">
            {photos.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === lightbox ? 'w-6 bg-white' : 'w-1.5 bg-white/35'}`} />)}
          </div>
        </div>
      )}
    </div>
    </EditCtx.Provider>
  )
}
