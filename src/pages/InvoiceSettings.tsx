import { useState } from 'react'
import { actions, useData } from '../store'
import type { InvoiceCfg } from '../types'
import { Btn, Field, Header, Icon, confirmDo, inputCls } from '../components/ui'
import { invNo } from '../records'
import { uid } from '../util'

/** Settings → Invoice settings: categories with default amounts, numbering, and what prints on every invoice. */
export default function InvoiceSettings() {
  const d = useData()
  const [cfg, setCfg] = useState<InvoiceCfg>(d.invCfg)
  const [msg, setMsg] = useState('')
  const dirty = JSON.stringify(cfg) !== JSON.stringify(d.invCfg)
  const set = (p: Partial<InvoiceCfg>) => { setMsg(''); setCfg((c) => ({ ...c, ...p })) }
  const setCat = (i: number, p: Partial<InvoiceCfg['categories'][number]>) => set({ categories: cfg.categories.map((c, j) => (j === i ? { ...c, ...p } : c)) })
  const inUse = (id: string) => d.invoices.some((inv) => inv.items.some((it) => it.catId === id))
  const problem = cfg.categories.some((c) => !c.name.trim()) ? 'Every category needs a name' : !cfg.prefix.trim() ? 'Enter a prefix' : cfg.next < 1 ? 'Next number must be 1 or more' : ''

  return (
    <div className="pb-28">
      <Header title="Invoice settings" hint="Fee categories with their usual amounts, invoice numbers, and the details printed on every invoice." />
      <div className="px-5 max-w-3xl">
        <p className="text-[17px] font-semibold mb-2">Categories</p>
        <p className="text-[13.5px] text-ink/60 mb-3">These show in the Category dropdown. The amount fills in automatically and can be changed on each invoice.</p>
        <div className="space-y-2">
          {cfg.categories.map((c, i) => (
            <div key={c.id} className="rounded-2xl bg-mist/60 p-3 grid grid-cols-[minmax(0,1fr)_120px_44px] gap-2 items-center">
              <input aria-label={`Category ${i + 1} name`} className={inputCls} value={c.name} onChange={(e) => setCat(i, { name: e.target.value })} placeholder="e.g. Monthly tuition fee" />
              <input aria-label={`Category ${i + 1} amount`} type="number" min={0} inputMode="decimal" className={inputCls} value={c.amount} onChange={(e) => setCat(i, { amount: Number(e.target.value) })} />
              <button aria-label={`Remove ${c.name || 'category'}`} className="w-11 h-11 rounded-full bg-white text-red-600 grid place-items-center"
                onClick={() => confirmDo(inUse(c.id) ? `"${c.name}" is used on saved invoices. Remove it from the list? Old invoices keep showing it as a blank item name.` : `Remove "${c.name}"?`, () => set({ categories: cfg.categories.filter((_, j) => j !== i) }))}>
                <span className="w-5 h-5">{Icon.close}</span>
              </button>
            </div>
          ))}
        </div>
        <button onClick={() => set({ categories: [...cfg.categories, { id: uid(), name: '', amount: 0 }] })} className="mt-2 w-full h-12 rounded-2xl border-2 border-dashed border-ink/25 hover:bg-mist font-semibold">+ Add category</button>

        <p className="text-[17px] font-semibold mb-2 mt-8">Invoice number</p>
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Prefix"><input className={inputCls} value={cfg.prefix} onChange={(e) => set({ prefix: e.target.value.replace(/\s/g, '').toUpperCase() })} /></Field>
          <Field label="Next number"><input type="number" min={1} className={inputCls} value={cfg.next} onChange={(e) => set({ next: Math.max(1, Number(e.target.value) || 1) })} /></Field>
        </div>
        <p className="text-[13.5px] text-ink/60 -mt-2 mb-2">The next invoice will be <b>{invNo(cfg, cfg.next)}</b>.</p>

        <p className="text-[17px] font-semibold mb-2 mt-6">Printed on every invoice</p>
        <Field label="Address"><textarea className={`${inputCls} h-20 py-3`} value={cfg.address} onChange={(e) => set({ address: e.target.value })} /></Field>
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Field label="Phone"><input className={inputCls} value={cfg.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
          <Field label="Email (optional)"><input className={inputCls} value={cfg.email} onChange={(e) => set({ email: e.target.value })} /></Field>
        </div>
        <Field label="UPI ID (optional)"><input className={inputCls} value={cfg.upi} onChange={(e) => set({ upi: e.target.value })} placeholder="e.g. name@okbank" /></Field>
        <Field label="Bank details (optional)"><textarea className={`${inputCls} h-24 py-3`} value={cfg.bank} onChange={(e) => set({ bank: e.target.value })} placeholder={'Account name\nAccount number\nIFSC'} /></Field>
        <Field label="Terms / message at the bottom"><textarea className={`${inputCls} h-20 py-3`} value={cfg.terms} onChange={(e) => set({ terms: e.target.value })} /></Field>
      </div>

      <div className="fixed bottom-[var(--tabbar,0px)] inset-x-0 md:left-[272px] z-30 bg-white/95 backdrop-blur border-t border-ink/10 px-5 py-3 flex items-center gap-3 justify-end">
        <p className="mr-auto text-sm font-medium" role="status">
          {msg ? <span className="text-goodtext">{msg}</span> : problem ? <span className="text-badtext">{problem}</span> : dirty ? <span className="text-warntext">Unsaved changes</span> : <span className="text-ink/55">Everything is saved</span>}
        </p>
        <Btn variant="ghost" full={false} disabled={!dirty} onClick={() => { setCfg(d.invCfg); setMsg('') }}>Discard</Btn>
        <Btn full={false} disabled={!dirty || !!problem} onClick={() => { actions.saveInvCfg({ ...cfg, categories: cfg.categories.map((c) => ({ ...c, name: c.name.trim() })) }); setMsg('Saved.') }}>Save changes</Btn>
      </div>
    </div>
  )
}
