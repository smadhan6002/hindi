import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { actions, useData } from '../store'
import { Btn, Header } from '../components/ui'
import { cleanGroupLink, mergePdf, type PdfSettings } from '../pdfSettings'
import { logoLoaded, renderSheet } from '../sheet'
import { todayKey } from '../util'

// Sheet drawing size (see sheet.ts). Click areas are placed in these units.
const W = 794, H = 1123
const COLOURS = ['#2f6bd0', '#14284b', '#17703f', '#b42323', '#9a5b00', '#6b4fd0', '#1f1f1f']
const SAMPLE = [
  { name: 'Anitha S', level: 'Prathmik' }, { name: 'Divya M', level: 'Madhyama' }, { name: 'Karthik R', level: 'Praveshika' },
  { name: 'Rahul Kumar', level: 'Prathmik' }, { name: 'प्रिया शर्मा', level: 'Madhyama' }, { name: 'मोहन लाल', level: 'Rashtrabhasha' },
]

type Spot = 'tuition' | 'title' | 'footer' | 'color' | null
const box = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%`,
})
const hot = 'absolute rounded-lg outline-2 outline-dashed outline-transparent hover:outline-lav hover:bg-lav/10 transition cursor-pointer'

export default function PdfEditor() {
  const d = useData()
  const saved = useMemo(() => mergePdf(d.pdf), [d.pdf])
  const [draft, setDraft] = useState<PdfSettings>(saved)
  const [name, setName] = useState(d.tuitionName)
  const [active, setActive] = useState<Spot>(null)
  const [msg, setMsg] = useState('')
  const [pages, setPages] = useState<string[]>([])
  const [logoTick, setLogoTick] = useState(0)
  useEffect(() => { logoLoaded.then(() => setLogoTick((t) => t + 1)) }, [])
  const [scale, setScale] = useState(0.7)
  const wrap = useRef<HTMLDivElement>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved) || name.trim() !== d.tuitionName
  const set = (p: Partial<PdfSettings>) => { setMsg(''); setDraft((c) => ({ ...c, ...p })) }

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / W))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setPages(renderSheet({
      tuition: name.trim() || d.tuitionName, title: '', date: todayKey(), start: '17:00', end: '18:00',
      rows: SAMPLE, cfg: draft,
    })), 120)
    return () => clearTimeout(t)
  }, [draft, name, d.tuitionName, logoTick])

  const inputStyle = (size: number, weight: number, color: string, bg: string): CSSProperties =>
    ({ fontSize: size * scale, fontWeight: weight, color, background: bg, padding: `0 ${8 * scale}px` })
  const field = (spot: Exclude<Spot, 'color' | null>, value: string, onChange: (v: string) => void, style: CSSProperties, place: CSSProperties, placeholder: string) => (
    <input autoFocus value={value} placeholder={placeholder} onChange={(e) => { setMsg(''); onChange(e.target.value) }}
      onFocus={(e) => e.currentTarget.select()} onBlur={() => setActive(null)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') setActive(null) }}
      aria-label={`Edit the ${spot}`} className="absolute rounded-lg outline-2 outline-lav outline outline-offset-0 border-0" style={{ ...place, ...style }} />
  )

  return (
    <div>
      <Header title="PDF sheet" hint="Click on the sheet to change it: the institute name, the title, the coloured heading, or the note at the bottom. This sheet tells students the class date, time and who is coming." />
      <div className="px-5 pb-28 md:grid md:grid-cols-[minmax(0,640px)_minmax(0,1fr)] md:gap-8 md:items-start">
        <div ref={wrap} className="relative w-full max-w-[640px] rounded-xl shadow-xl overflow-visible bg-white select-none">
          {pages[0] && <img src={pages[0]} alt="Your PDF sheet" className="w-full rounded-xl block" draggable={false} />}

          {/* click areas */}
          {active !== 'tuition' && <button className={hot} style={box(56, 58, 470, 28)} title="Click to change the institute name" aria-label="Change the institute name" onClick={() => setActive('tuition')} />}
          {active !== 'title' && <button className={hot} style={box(56, 88, 590, 32)} title="Click to change the title" aria-label="Change the sheet title" onClick={() => setActive('title')} />}
          <button className={hot} style={box(40, 168, 714, 34)} title="Click to change the colour" aria-label="Change the heading colour" onClick={() => setActive(active === 'color' ? null : 'color')} />
          {active !== 'footer' && (
            <button className={`${hot} ${draft.footer ? '' : 'outline-lav/40'}`} style={box(36, 1080, 560, 30)} title="Click to add a note" aria-label="Edit the note at the bottom" onClick={() => setActive('footer')}>
              {!draft.footer && <span className="text-lav font-semibold" style={{ fontSize: 12 * scale }}>+ Click to add a note at the bottom</span>}
            </button>
          )}

          {/* editors that appear where you clicked */}
          {active === 'tuition' && field('tuition', name, setName, inputStyle(13, 700, '#f2b36b', '#14284b'), box(56, 58, 470, 28), 'Institute name')}
          {active === 'title' && field('title', draft.title, (v) => set({ title: v }), inputStyle(24, 600, '#fff', '#14284b'), box(56, 88, 590, 32), 'Sheet title')}
          {active === 'footer' && field('footer', draft.footer, (v) => set({ footer: v }), inputStyle(13, 500, '#14284b', '#fff'), box(36, 1080, 560, 30), 'e.g. Please arrive 5 minutes early')}
          {active === 'color' && (
            <div className="absolute z-20 bg-white rounded-2xl shadow-2xl border border-ink/10 p-3 flex flex-wrap items-center gap-2" style={{ left: '6%', top: `${(206 / H) * 100}%` }}>
              {COLOURS.map((c) => (
                <button key={c} aria-label={`Colour ${c}`} aria-pressed={draft.color === c} onClick={() => { set({ color: c }); setActive(null) }}
                  className={`w-10 h-10 rounded-full ${draft.color === c ? 'ring-2 ring-offset-2 ring-ink' : ''}`} style={{ background: c }} />
              ))}
              <input type="color" aria-label="Custom colour" value={draft.color} onChange={(e) => set({ color: e.target.value })} className="w-10 h-10 rounded-full border-0 bg-transparent" />
            </div>
          )}
        </div>

        <div className="mt-6 md:mt-0 md:sticky md:top-4 space-y-3 max-w-sm">
          <div>
            <label htmlFor="wa-group" className="text-[15px] font-semibold">WhatsApp group link</label>
            <p className="text-[13.5px] text-ink/60 mt-1">Paste your group's invite link once. Class details PDFs, invoices and the attendance register can then be sent straight to the group.</p>
            <input id="wa-group" type="url" inputMode="url" value={draft.groupLink} placeholder="https://chat.whatsapp.com/…"
              onChange={(e) => set({ groupLink: e.target.value })}
              className="mt-2 w-full h-12 rounded-2xl bg-mist px-4 outline-none focus:ring-2 focus:ring-ink" />
            {draft.groupLink.trim() && !cleanGroupLink(draft.groupLink) && (
              <p className="text-[13px] text-badtext mt-1.5">This does not look like a WhatsApp group link. It should start with https://chat.whatsapp.com/</p>
            )}
          </div>
          <p className="text-[13px] text-ink/55 pt-2">The names on this sheet are only an example. Your real sheets use your own classes.</p>
        </div>
      </div>

      <div className="fixed bottom-[var(--tabbar,0px)] inset-x-0 md:left-[272px] z-30 bg-white/95 backdrop-blur border-t border-ink/10 px-5 py-3 flex items-center gap-3 justify-end">
        <p className="mr-auto text-sm font-medium" role="status">
          {msg ? <span className="text-goodtext">{msg}</span> : dirty ? <span className="text-warntext">Unsaved changes</span> : <span className="text-ink/55">Everything is saved</span>}
        </p>
        <Btn variant="ghost" full={false} disabled={!dirty} onClick={() => { setDraft(saved); setName(d.tuitionName); setActive(null); setMsg('') }}>Discard</Btn>
        <Btn full={false} disabled={!dirty || (!!draft.groupLink.trim() && !cleanGroupLink(draft.groupLink))} onClick={() => {
          actions.savePdf({ ...draft, groupLink: cleanGroupLink(draft.groupLink) })
          if (name.trim() && name.trim() !== d.tuitionName) actions.setTuitionName(name.trim())
          setActive(null)
          setMsg('Saved. New sheets will look like this.')
        }}>Save changes</Btn>
      </div>
    </div>
  )
}
