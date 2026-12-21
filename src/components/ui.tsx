import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// Open sheets register here so the Android back button can close the top one.
const sheetStack: (() => void)[] = []
export function useBackClose(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    sheetStack.push(onClose)
    return () => { const i = sheetStack.lastIndexOf(onClose); if (i >= 0) sheetStack.splice(i, 1) }
  }, [open, onClose])
}
export function useIsDesktop() {
  const q = '(min-width: 768px)'
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const h = () => setM(mq.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [])
  return m
}
export const MenuCtx = createContext<() => void>(() => {})
export function closeTopSheet(): boolean {
  const top = sheetStack[sheetStack.length - 1]
  if (!top) return false
  top()
  return true
}

export const Icon = {
  attend: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="m8.5 12.3 2.4 2.4 4.6-5" /></svg>
  ),
  sections: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="9" r="3" /><path d="M3.5 19c.6-3 3-4.5 5.5-4.5s4.9 1.5 5.5 4.5" /><path d="M16 6.5a3 3 0 0 1 0 5.6M17.5 14.8c1.7.5 2.7 1.9 3 4.2" /></svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="5" width="16" height="15" rx="4" /><path d="M8 3v4M16 3v4M4 10h16" /></svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
  ),
  plus: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
  ),
  arrow: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 17 17 7M8 7h9v9" /></svg>
  ),
  left: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6" /></svg>),
  right: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>),
  search: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="6" /><path d="m20 20-4-4" /></svg>),
  close: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>),
  pdf: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 14h6M9 17h4" /></svg>),
  phone: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2Z" /></svg>),
  menu: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>),
  students: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-3.6 3.6-5.5 7-5.5s6.3 1.9 7 5.5" /></svg>),
  levels: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z" /></svg>),
  tag: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" /><circle cx="8" cy="8" r="1.4" /></svg>),
  backup: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V4M8 8l4-4 4 4" /><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" /></svg>),
  chevron: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>),
  check: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>),
  clock: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></svg>),
  trash: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>),
}

export function Chip({ active, onClick, children, tone = 'lime' }: {
  active?: boolean; onClick?: () => void; children: ReactNode; tone?: 'lime' | 'dark' | 'lav'
}) {
  const on = tone === 'dark' ? 'bg-ink text-white' : tone === 'lav' ? 'bg-lav text-white' : 'bg-lime text-ink'
  return (
    <button onClick={onClick}
      className={`shrink-0 rounded-full px-4 h-10 text-[13px] font-semibold transition-colors ${active ? on : 'bg-mist text-ink/70'}`}>
      {children}
    </button>
  )
}

export function Header({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  const openMenu = useContext(MenuCtx)
  return (
    <div className="pt-safe md:pt-8 px-5 pb-3 md:pb-5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[26px] md:text-[32px] font-semibold tracking-tight">{title}</h1>
        {hint && <p className="text-[14.5px] text-ink/65 mt-1 leading-snug">{hint}</p>}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {right}
        <span className="header-menu md:hidden"><RoundBtn label="Open menu" onClick={openMenu}>{Icon.menu}</RoundBtn></span>
      </div>
    </div>
  )
}

export function AddBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="px-5 mb-4">
      <button onClick={onClick} className="h-12 px-6 rounded-full bg-ink text-white font-semibold text-[15px] hover:bg-ink/85 active:scale-[.98]">{label}</button>
    </div>
  )
}

export function RoundBtn({ onClick, children, dark, label }: { onClick?: () => void; children: ReactNode; dark?: boolean; label: string }) {
  return (
    <button aria-label={label} onClick={onClick}
      className={`w-11 h-11 rounded-full grid place-items-center active:scale-95 transition ${dark ? 'bg-ink text-white' : 'bg-lav-soft text-ink'}`}>
      <span className="w-5 h-5">{children}</span>
    </button>
  )
}

export function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="flex items-center gap-2 bg-mist rounded-full h-11 px-4">
      <span className="w-4 h-4 text-ink/50">{Icon.search}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="bg-transparent outline-none flex-1 text-[14px]" />
      {value && <button onClick={() => onChange('')} className="w-4 h-4 text-ink/50" aria-label="Clear">{Icon.close}</button>}
    </div>
  )
}

export function Sheet({ open, onClose, title, children, full, high }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; full?: boolean; high?: boolean
}) {
  useBackClose(open, onClose)
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className={`fixed inset-0 ${high ? 'z-[70]' : 'z-50'} flex items-end md:items-center justify-center md:p-6 bg-black/40`} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[520px] md:max-w-xl bg-white rounded-t-[28px] md:rounded-[28px] md:shadow-2xl flex flex-col ${full ? 'h-[94%] md:h-auto md:max-h-[90vh]' : 'max-h-[88%] md:max-h-[88vh]'}`}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full bg-mist grid place-items-center"><span className="w-4 h-4">{Icon.close}</span></button>
        </div>
        <div className="overflow-y-auto px-5 pb-8 pb-safe flex-1">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="block mb-4">
      <span className="block text-[14px] font-semibold text-ink/80 mb-1.5">{label}</span>
      {children}
    </div>
  )
}

export const inputCls = 'w-full h-12 rounded-2xl bg-mist px-4 text-[15px] outline-none focus:ring-2 focus:ring-lav'

export function Btn({ children, onClick, variant = 'dark', disabled, full = true }: {
  children: ReactNode; onClick?: () => void; variant?: 'dark' | 'lime' | 'ghost' | 'danger'; disabled?: boolean; full?: boolean
}) {
  const v = { dark: 'bg-ink text-white', lime: 'bg-lime text-ink', ghost: 'bg-mist text-ink', danger: 'bg-red-50 text-red-600' }[variant]
  return (
    <button disabled={disabled} onClick={onClick}
      className={`${full ? 'w-full' : ''} h-12 rounded-full px-6 font-semibold text-[15px] active:scale-[.98] transition disabled:opacity-40 ${v}`}>
      {children}
    </button>
  )
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="text-center py-14 px-8">
      <div className="mx-auto w-14 h-14 rounded-full bg-lav-soft grid place-items-center text-lav text-2xl">अ</div>
      <p className="mt-4 font-semibold">{title}</p>
      {hint && <p className="mt-1 text-sm text-ink/55">{hint}</p>}
    </div>
  )
}

export function confirmDo(msg: string, fn: () => void) {
  if (window.confirm(msg)) fn()
}

export interface Opt { value: string; label: string; sub?: string; group?: string }

/** Light, searchable dropdown. A floating menu on computers, a bottom sheet on phones. */
export function Select({ label, value, onChange, options, placeholder = 'Select…' }: {
  label: string; value: string; onChange: (v: string) => void; options: Opt[]; placeholder?: string
}) {
  const desktop = useIsDesktop()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; max: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const cur = options.find((o) => o.value === value)
  const shown = useMemo(
    () => options.filter((o) => (o.label + ' ' + (o.sub ?? '') + ' ' + (o.group ?? '')).toLowerCase().includes(q.toLowerCase())),
    [options, q],
  )
  const groups = [...new Set(shown.map((o) => o.group ?? ''))]
  const close = () => { setOpen(false); setQ('') }
  useBackClose(open && desktop, close)

  const openIt = () => {
    if (desktop && btn.current) {
      const r = btn.current.getBoundingClientRect()
      const below = window.innerHeight - r.bottom - 16
      const above = r.top - 16
      const up = below < 240 && above > below
      setPos({ left: r.left, width: Math.max(r.width, 240), max: Math.min(360, up ? above : below), ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) })
    }
    setOpen(true)
  }

  const list = (
    <div role="listbox" className="space-y-1">
      {shown.length === 0 && <p className="text-sm text-ink/50 text-center py-6">No match</p>}
      {groups.map((g) => (
        <div key={g}>
          {g && <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45 px-1 pt-3 pb-1">{g}</p>}
          {shown.filter((o) => (o.group ?? '') === g).map((o) => {
            const on = o.value === value
            return (
              <button key={o.value} role="option" aria-selected={on} type="button"
                onClick={() => { onChange(o.value); close() }}
                className={`w-full text-left rounded-xl px-4 py-3 md:py-2.5 flex items-center justify-between gap-3 ${on ? 'bg-lime-soft' : 'hover:bg-mist active:bg-mist'}`}>
                <span className="min-w-0">
                  <span className={`block text-[15px] ${on ? 'font-semibold' : ''}`}>{o.label}</span>
                  {o.sub && <span className="block text-[12.5px] text-ink/55">{o.sub}</span>}
                </span>
                {on && <span className="w-5 h-5 text-ink shrink-0">{Icon.check}</span>}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )

  return (
    <>
      <button ref={btn} type="button" onClick={openIt} aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${cur ? cur.label : placeholder}`}
        className="w-full min-h-12 rounded-2xl bg-mist hover:bg-mist/70 px-4 text-left flex items-center justify-between gap-3 transition-colors">
        <span className={`truncate text-[15px] ${cur ? '' : 'text-ink/45'}`}>
          {cur ? cur.label : placeholder}
          {cur?.sub && <span className="text-ink/50 text-[13px]"> · {cur.sub}</span>}
        </span>
        <span className={`w-4 h-4 text-ink/50 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}>{Icon.chevron}</span>
      </button>

      {desktop && open && pos && createPortal(
        <>
          <div className="fixed inset-0 z-[80]" onClick={close} />
          <div style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom, maxHeight: pos.max }}
            className="fixed z-[81] bg-white rounded-2xl shadow-2xl border border-ink/10 flex flex-col overflow-hidden">
            {options.length > 8 && <div className="p-2 border-b border-ink/5"><SearchBar value={q} onChange={setQ} placeholder="Search" /></div>}
            <div className="overflow-y-auto p-1.5">{list}</div>
          </div>
        </>,
        document.body,
      )}

      {!desktop && (
        <Sheet open={open} onClose={close} title={label} high>
          {options.length > 8 && <div className="mb-3"><SearchBar value={q} onChange={setQ} placeholder="Search" /></div>}
          {list}
        </Sheet>
      )}
    </>
  )
}
