import { useEffect, useMemo, useRef, useState } from 'react'
import { actions, useData } from '../store'
import { Btn, Header, Icon, confirmDo } from '../components/ui'
import { mergeContent, type SiteContent } from '../site/content'
import { PALETTES, paletteStyle } from '../site/palettes'
import { uploadPhoto } from './upload'

type Photo = SiteContent['gallery']['photos'][number]

/** A picture with a "Replace photo" button. */
function PhotoCard({ title, hint, src, busy, onPick }: {
  title: string; hint: string; src: string; busy: boolean; onPick: (f: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="rounded-3xl bg-mist p-3">
      <div className="relative overflow-hidden rounded-2xl bg-white aspect-[16/9]">
        <img src={src} alt={title} className="absolute inset-0 w-full h-full object-cover" />
        {busy && <div className="absolute inset-0 bg-black/45 grid place-items-center text-white font-semibold">Uploading…</div>}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="font-semibold leading-tight">{title}</p>
          <p className="text-[13px] text-ink/60 leading-snug">{hint}</p>
        </div>
        <button onClick={() => input.current?.click()} disabled={busy}
          className="shrink-0 h-11 px-5 rounded-full bg-ink text-white font-semibold text-[14px] disabled:opacity-50">Replace photo</button>
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onPick(f) }} />
      </div>
    </div>
  )
}

/** Change the pictures and the colour theme of the public website. Nothing else. */
export default function SiteEditor() {
  const d = useData()
  const saved = useMemo(() => mergeContent(d.site), [d.site])
  const [draft, setDraft] = useState<SiteContent>(saved)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState('')
  const addInput = useRef<HTMLInputElement>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved)

  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const edit = (fn: (c: SiteContent) => SiteContent) => { setDraft(fn); setMsg('') }
  const upload = async (key: string, f: File, done: (url: string) => void) => {
    setBusy(key); setErr('')
    try { done(await uploadPhoto(f)) } catch (x) { setErr(x instanceof Error ? x.message : 'Upload failed. Please try again.') } finally { setBusy('') }
  }
  const photos = draft.gallery.photos
  const setPhotos = (next: Photo[]) => edit((c) => ({ ...c, gallery: { ...c.gallery, photos: next } }))
  const move = (i: number, by: number) => {
    const j = i + by
    if (j < 0 || j >= photos.length) return
    const next = [...photos]; [next[i], next[j]] = [next[j], next[i]]
    setPhotos(next)
  }
  const addPhotos = async (files: File[]) => {
    setBusy('add'); setErr('')
    const urls: string[] = []
    try { for (const f of files) urls.push(await uploadPhoto(f)) } catch (x) { setErr(x instanceof Error ? x.message : 'Upload failed. Please try again.') }
    if (urls.length) setPhotos([...photos, ...urls.map((src) => ({ src, alt: '', cap: '' }))])
    setBusy('')
  }

  const save = () => { actions.saveSite(draft); setMsg('Saved. Your website is updated.') }
  const discard = () => confirmDo('Throw away your unsaved changes?', () => { setDraft(saved); setMsg(''); setErr('') })

  return (
    <div className="pb-16">
      <Header title="Photos & colours" hint="Change the pictures on your website and pick a colour theme. Press Save when you are happy." />

      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-y border-ink/10 px-5 py-3 flex flex-wrap items-center gap-3">
        <span className="mr-auto text-sm font-medium" role="status">
          {msg ? <span className="text-goodtext">{msg}</span> : dirty ? <span className="text-warntext">Unsaved changes</span> : <span className="text-ink/50">Everything is saved</span>}
        </span>
        <Btn variant="ghost" full={false} disabled={!dirty} onClick={discard}>Discard</Btn>
        <Btn full={false} disabled={!dirty} onClick={save}>Save changes</Btn>
        <a href="/" target="_blank" rel="noreferrer" className="hidden sm:inline-flex h-12 px-5 rounded-full bg-mist hover:bg-mist/70 font-semibold text-[15px] items-center">View website</a>
      </div>

      {err && (
        <div className="mx-5 mt-4 px-4 py-3 rounded-2xl bg-bad text-badtext text-sm font-medium flex items-center justify-between gap-3" role="alert">
          <span>{err}</span>
          <button onClick={() => setErr('')} aria-label="Dismiss" className="w-7 h-7 rounded-full hover:bg-white/60 grid place-items-center"><span className="w-4 h-4">{Icon.close}</span></button>
        </div>
      )}

      <div className="px-5 max-w-5xl">
        {/* ------------------------------------------------ colours */}
        <section className="mt-8">
          <h2 className="text-[22px] font-semibold tracking-tight">Colour theme</h2>
          <p className="text-[14.5px] text-ink/65 mt-1">Pick one. The whole website changes colour. Buttons, backgrounds and highlights all follow the theme.</p>
          <div role="radiogroup" aria-label="Colour theme" className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PALETTES.map((p) => {
              const on = draft.theme.palette === p.id
              return (
                <button key={p.id} role="radio" aria-checked={on} onClick={() => edit((c) => ({ ...c, theme: { palette: p.id } }))}
                  className={`text-left rounded-3xl p-2.5 transition ${on ? 'bg-lime ring-2 ring-ink' : 'bg-mist hover:bg-lime/60'}`}>
                  <div style={paletteStyle(p.id)} className="site overflow-hidden rounded-2xl bg-sand">
                    <div className="bg-coal p-4 h-[116px] flex flex-col justify-between">
                      <div className="flex gap-1.5"><span className="h-1.5 w-8 rounded bg-sand/50" /><span className="h-1.5 w-6 rounded bg-sand/30" /><span className="h-1.5 w-6 rounded bg-sand/30" /></div>
                      <p className="font-serif text-[21px] leading-[1] text-white">We Are Here<br /><em className="text-gold">for Your Dream!</em></p>
                      <span className="self-start rounded-full bg-sindoor text-white text-[10px] font-medium px-3 py-1">WhatsApp</span>
                    </div>
                    <div className="flex h-7"><span className="flex-1 bg-sand" /><span className="flex-1 bg-sand2" /><span className="flex-1 bg-sindoor" /><span className="flex-1 bg-gold" /><span className="flex-1 bg-coal" /></div>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2 pt-3 pb-1">
                    <div className="min-w-0"><p className="font-semibold leading-tight">{p.name}</p><p className="text-[13px] text-ink/60">{p.note}</p></div>
                    <span className={`shrink-0 w-7 h-7 rounded-full grid place-items-center ${on ? 'bg-ink text-white' : 'border-2 border-ink/20'}`}>{on && <span className="w-4 h-4">{Icon.check}</span>}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        {/* ------------------------------------------------ main photos */}
        <section className="mt-12">
          <h2 className="text-[22px] font-semibold tracking-tight">Main photos</h2>
          <p className="text-[14.5px] text-ink/65 mt-1">The big pictures. Tap Replace photo and choose a new one from your phone or computer.</p>
          <div className="mt-4 grid md:grid-cols-2 gap-4">
            <PhotoCard title="Top photo" hint="The big picture at the very top of the website" src={draft.hero.photo} busy={busy === 'hero'}
              onPick={(f) => upload('hero', f, (u) => edit((c) => ({ ...c, hero: { ...c.hero, photo: u } })))} />
            <PhotoCard title="Founder photo" hint="Shown in About the Founder" src={draft.founder.photo} busy={busy === 'founder'}
              onPick={(f) => upload('founder', f, (u) => edit((c) => ({ ...c, founder: { ...c.founder, photo: u } })))} />
            <PhotoCard title="Teacher photo" hint="Shown in the About section" src={draft.about.photo} busy={busy === 'about'}
              onPick={(f) => upload('about', f, (u) => edit((c) => ({ ...c, about: { ...c.about, photo: u } })))} />
          </div>
        </section>

        {/* ------------------------------------------------ gallery */}
        <section className="mt-12">
          <h2 className="text-[22px] font-semibold tracking-tight">Gallery photos</h2>
          <p className="text-[14.5px] text-ink/65 mt-1">The photos in "Moments from our classroom". Add new ones, change the order, replace or remove.</p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {photos.map((g, i) => (
              <div key={g.src + i} className="rounded-3xl bg-mist p-3">
                <div className="relative overflow-hidden rounded-2xl bg-white aspect-[4/3]">
                  <img src={g.src} alt={`Gallery photo ${i + 1}`} className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute left-2 top-2 h-7 min-w-7 px-2 rounded-full bg-white/95 text-[13px] font-bold grid place-items-center">{i + 1}</span>
                  {busy === `g${i}` && <div className="absolute inset-0 bg-black/45 grid place-items-center text-white font-semibold">Uploading…</div>}
                </div>
                <div className="mt-3 grid grid-cols-[auto_auto_1fr_auto] gap-2 items-center">
                  <button aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)} className="w-11 h-11 rounded-full bg-white grid place-items-center disabled:opacity-30"><span className="w-4 h-4">{Icon.left}</span></button>
                  <button aria-label={`Move photo ${i + 1} later`} disabled={i === photos.length - 1} onClick={() => move(i, 1)} className="w-11 h-11 rounded-full bg-white grid place-items-center disabled:opacity-30"><span className="w-4 h-4">{Icon.right}</span></button>
                  <label className="h-11 rounded-full bg-ink text-white font-semibold text-[14px] grid place-items-center cursor-pointer">
                    Replace
                    <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) upload(`g${i}`, f, (u) => setPhotos(photos.map((x, j) => (j === i ? { ...x, src: u } : x)))) }} />
                  </label>
                  <button aria-label={`Remove photo ${i + 1}`} onClick={() => confirmDo('Remove this photo from the website?', () => setPhotos(photos.filter((_, j) => j !== i)))}
                    className="w-11 h-11 rounded-full bg-red-50 text-red-600 grid place-items-center"><span className="w-5 h-5">{Icon.trash}</span></button>
                </div>
              </div>
            ))}
            <button onClick={() => addInput.current?.click()} disabled={busy === 'add'}
              className="rounded-3xl border-2 border-dashed border-ink/25 hover:bg-mist min-h-[200px] grid place-items-center text-center font-semibold disabled:opacity-60">
              <span>{busy === 'add' ? 'Uploading…' : <><span className="block text-[34px] leading-none">+</span>Add photos</>}</span>
            </button>
            <input ref={addInput} type="file" accept="image/*" multiple hidden onChange={(e) => { const fs = [...(e.target.files ?? [])]; e.target.value = ''; if (fs.length) addPhotos(fs) }} />
          </div>
        </section>
      </div>
    </div>
  )
}
