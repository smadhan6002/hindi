import { useEffect, useMemo, useState } from 'react'
import { actions, useData } from '../store'
import type { Data, Invoice, InvItem, PayMode } from '../types'
import { Btn, Empty, Field, Header, Icon, SearchBar, Select, Sheet, confirmDo, inputCls, useIsDesktop } from '../components/ui'
import SendPdf from '../components/SendPdf'
import {
  addMonths, invNo, invStatus, invTotals, lineTotal, monthAtt, monthName, rupees, thisMonth, type InvStatus,
} from '../records'
import { renderInvoice } from '../docs'
import { logoLoaded, makePdf } from '../sheet'
import { fmtDate, todayKey, uid } from '../util'

const OTHER = '__other'
const PAY: PayMode[] = ['Cash', 'UPI', 'Bank transfer', 'Card', 'Other']
const TONE: Record<InvStatus, string> = { Paid: 'bg-good text-goodtext', 'Part paid': 'bg-warn text-warntext', Unpaid: 'bg-bad text-badtext' }

const catName = (d: Data) => (id: string) => d.invCfg.categories.find((c) => c.id === id)?.name ?? ''
const pages = (d: Data, inv: Invoice) => renderInvoice({ tuition: d.tuitionName, cfg: d.invCfg, inv, color: d.pdf.color, catName: catName(d) })
const fileOf = (d: Data, inv: Invoice) => makePdf(pages(d, inv), `invoice-${inv.no}`)
const message = (d: Data, inv: Invoice) => {
  const t = invTotals(inv)
  return `*${d.tuitionName}* — Invoice ${inv.no}\nFor: ${monthName(inv.period)}\nTotal: ${rupees(t.total)}${t.due ? `\nBalance due: ${rupees(t.due)}` : '\nPaid in full. Thank you!'}\nPlease find the invoice PDF attached.`
}

function blank(d: Data): Invoice {
  const c = d.invCfg.categories[0]
  return {
    id: uid(), no: invNo(d.invCfg, d.invCfg.next), date: todayKey(), period: thisMonth(),
    studentId: '', name: '', phone: '',
    items: [{ catId: c?.id ?? '', desc: '', qty: 1, rate: c?.amount ?? 0 }],
    discount: 0, paid: 0, payMode: '', paidOn: '', note: '',
  }
}

export default function Invoices({ initialId = '' }: { initialId?: string }) {
  const d = useData()
  const [mode, setMode] = useState<'list' | 'edit' | 'saved'>(initialId ? 'saved' : 'list')
  const [draft, setDraft] = useState<Invoice>(() => blank(d))
  const [savedId, setSavedId] = useState(initialId)
  const open = (inv: Invoice) => { setSavedId(inv.id); setMode('saved') }
  const edit = (inv: Invoice) => { setDraft(structuredClone(inv)); setMode('edit') }

  if (mode === 'edit') return <Editor draft={draft} setDraft={setDraft} onCancel={() => setMode(savedId && d.invoices.some((i) => i.id === draft.id) ? 'saved' : 'list')} onSaved={(inv) => open(inv)} />
  const saved = d.invoices.find((i) => i.id === savedId)
  if (mode === 'saved' && saved) return <Saved inv={saved} onBack={() => setMode('list')} onEdit={() => edit(saved)}
    onDuplicate={() => { const n = blank(d); setDraft({ ...n, studentId: saved.studentId, name: saved.name, phone: saved.phone, items: structuredClone(saved.items), discount: saved.discount, period: addMonths(saved.period, 1) }); setMode('edit') }} />
  return <List onNew={() => { setDraft(blank(d)); setSavedId(''); setMode('edit') }} onOpen={open} />
}

/* ------------------------------------------------ list */

function List({ onNew, onOpen }: { onNew: () => void; onOpen: (inv: Invoice) => void }) {
  const d = useData()
  const [month, setMonth] = useState(thisMonth())
  const [status, setStatus] = useState('')
  const [q, setQ] = useState('')
  const [bulk, setBulk] = useState(false)
  const inMonth = d.invoices.filter((i) => i.period === month)
  const shown = inMonth
    .filter((i) => !status || invStatus(i) === status)
    .filter((i) => (i.name + ' ' + i.no + ' ' + i.phone).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no))
  const sum = inMonth.reduce((t, i) => { const x = invTotals(i); return { total: t.total + x.total, paid: t.paid + x.paid, due: t.due + x.due } }, { total: 0, paid: 0, due: 0 })

  return (
    <div className="pb-10">
      <Header title="Invoices" hint="Make fee invoices with categories, send them on WhatsApp, and keep track of what is paid." />
      <div className="px-5 max-w-4xl">
        <div className="flex flex-wrap gap-2 mb-4">
          <Btn full={false} onClick={onNew}>+ New invoice</Btn>
          <Btn full={false} variant="lime" onClick={() => setBulk(true)}>Fee invoices for the month's list</Btn>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-mist p-2 max-w-xl">
          <button aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))} className="w-10 h-10 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.left}</span></button>
          <p className="font-semibold text-[17px]">Fees for {monthName(month)}</p>
          <button aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} className="w-10 h-10 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.right}</span></button>
        </div>
        <div className="grid grid-cols-3 gap-2 my-4 text-center max-w-xl">
          <div className="bg-mist rounded-2xl py-3"><p className="text-xl font-bold">{rupees(sum.total)}</p><p className="text-[12px] font-medium text-ink/65">Billed ({inMonth.length})</p></div>
          <div className="bg-good text-goodtext rounded-2xl py-3"><p className="text-xl font-bold">{rupees(sum.paid)}</p><p className="text-[12px] font-medium">Collected</p></div>
          <div className="bg-bad text-badtext rounded-2xl py-3"><p className="text-xl font-bold">{rupees(sum.due)}</p><p className="text-[12px] font-medium">Pending</p></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px] mb-3">
          <SearchBar value={q} onChange={setQ} placeholder="Search name, number or phone" />
          <Select label="Status" value={status} onChange={setStatus} options={[{ value: '', label: 'All' }, { value: 'Unpaid', label: 'Unpaid' }, { value: 'Part paid', label: 'Part paid' }, { value: 'Paid', label: 'Paid' }]} />
        </div>
        <div className="grid grid-cols-1 gap-2">
          {shown.map((i) => {
            const t = invTotals(i), st = invStatus(i)
            return (
              <button key={i.id} onClick={() => onOpen(i)} className="w-full text-left rounded-2xl border-2 border-ink/10 bg-white p-4 hover:border-lav/50 flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{i.name || '—'}</p>
                  <p className="text-[13px] text-ink/60 truncate">{i.no} · {fmtDate(i.date, { day: 'numeric', month: 'short' })} · {i.items.map((it) => catName(d)(it.catId)).filter(Boolean).join(', ')}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold">{rupees(t.total)}</p>
                  <span className={`inline-block mt-0.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${TONE[st]}`}>{st}{st === 'Part paid' ? ` · ${rupees(t.due)} due` : ''}</span>
                </div>
              </button>
            )
          })}
          {shown.length === 0 && <Empty title={inMonth.length ? 'No match' : 'No invoices yet'} hint={inMonth.length ? 'Try another search or status.' : `No invoices for ${monthName(month)}. Press + New invoice.`} />}
        </div>
      </div>
      <Sheet open={bulk} onClose={() => setBulk(false)} title="Fee invoices for the month's list">
        <Bulk onDone={(m) => { setBulk(false); setMonth(m) }} />
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------ bulk create */

function Bulk({ onDone }: { onDone: (month: string) => void }) {
  const d = useData()
  const [month, setMonth] = useState(thisMonth())
  const cats = d.invCfg.categories
  const [catId, setCatId] = useState(cats[0]?.id ?? '')
  const [amount, setAmount] = useState(String(cats[0]?.amount ?? 0))
  const roster = monthAtt(d, month).roster.filter((id) => d.students.some((s) => s.id === id))
  const already = new Set(d.invoices.filter((i) => i.period === month && i.items.some((it) => it.catId === catId)).map((i) => i.studentId))
  const todo = roster.filter((id) => !already.has(id))
  const monthOpts = [-1, 0, 1].map((n) => addMonths(thisMonth(), n)).map((m) => ({ value: m, label: monthName(m) }))

  const create = () => {
    let n = d.invCfg.next
    const list: Invoice[] = todo.map((id) => {
      const s = d.students.find((x) => x.id === id)!
      const inv: Invoice = {
        id: uid(), no: invNo(d.invCfg, n), date: todayKey(), period: month, studentId: id, name: s.name, phone: s.phone || s.parentPhone,
        items: [{ catId, desc: '', qty: 1, rate: Number(amount) || 0 }], discount: 0, paid: 0, payMode: '', paidOn: '', note: '',
      }
      n++
      return inv
    })
    actions.saveInvoices(list, n)
    onDone(month)
  }

  return (
    <div>
      <p className="text-[14px] text-ink/65 mb-4">Makes one unpaid invoice for every student on the month's attendance list. Students who already have this item for the month are skipped.</p>
      <Field label="Month"><Select label="Month" value={month} onChange={setMonth} options={monthOpts} /></Field>
      <Field label="Category"><Select label="Category" value={catId} onChange={(v) => { setCatId(v); setAmount(String(cats.find((c) => c.id === v)?.amount ?? 0)) }} options={cats.map((c) => ({ value: c.id, label: c.name, sub: rupees(c.amount) }))} /></Field>
      <Field label="Amount (₹)"><input type="number" inputMode="decimal" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <p className="text-[14px] mb-3">{roster.length === 0 ? <span className="text-warntext">No students on the {monthName(month)} list yet. Make the list in Attendance or Settings → Monthly list.</span>
        : <><b>{todo.length}</b> invoice{todo.length === 1 ? '' : 's'} will be made{already.size ? ` (${roster.length - todo.length} already have one)` : ''}.</>}</p>
      <Btn disabled={todo.length === 0 || !catId} onClick={create}>Make {todo.length} invoice{todo.length === 1 ? '' : 's'}</Btn>
    </div>
  )
}

/* ------------------------------------------------ editor */

function Editor({ draft, setDraft, onCancel, onSaved }: { draft: Invoice; setDraft: (f: (i: Invoice) => Invoice) => void; onCancel: () => void; onSaved: (inv: Invoice) => void }) {
  const d = useData()
  const desktop = useIsDesktop()
  const isNew = !d.invoices.some((i) => i.id === draft.id)
  const [who, setWho] = useState(draft.studentId || (draft.name ? OTHER : ''))
  const [showPreview, setShowPreview] = useState(false)
  const [preview, setPreview] = useState<string[]>([])
  const [logoTick, setLogoTick] = useState(0)
  useEffect(() => { logoLoaded.then(() => setLogoTick((t) => t + 1)) }, [])
  useEffect(() => { const t = setTimeout(() => setPreview(pages(d, draft)), 150); return () => clearTimeout(t) }, [d, draft, logoTick])

  const set = (p: Partial<Invoice>) => setDraft((i) => ({ ...i, ...p }))
  const setItem = (n: number, p: Partial<InvItem>) => setDraft((i) => ({ ...i, items: i.items.map((it, j) => (j === n ? { ...it, ...p } : it)) }))
  const t = invTotals(draft)
  const dupNo = d.invoices.some((i) => i.id !== draft.id && i.no.trim() === draft.no.trim())
  const problem = !draft.name.trim() ? 'Choose who the invoice is for' : draft.items.length === 0 ? 'Add at least one item' : draft.items.some((it) => !it.catId) ? 'Choose a category for every item'
    : t.total <= 0 ? 'The total must be more than ₹0' : !draft.no.trim() ? 'Enter an invoice number' : dupNo ? 'This invoice number is already used' : ''

  const pickWho = (v: string) => {
    setWho(v)
    if (v === OTHER) { set({ studentId: '' }); return }
    const s = d.students.find((x) => x.id === v)
    if (s) set({ studentId: s.id, name: s.name, phone: s.phone || s.parentPhone })
  }
  const save = () => {
    const m = /-(\d+)$/.exec(draft.no.trim())
    const used = isNew && m && draft.no.trim().startsWith((d.invCfg.prefix || 'INV') + '-') ? Number(m[1]) : undefined
    const inv = { ...draft, no: draft.no.trim(), name: draft.name.trim(), paid: Math.min(Number(draft.paid) || 0, t.total), paidOn: Number(draft.paid) > 0 ? draft.paidOn || draft.date : '' }
    actions.saveInvoice(inv, used)
    onSaved(inv)
  }
  const studentOpts = [...d.students.filter((s) => s.active || s.id === draft.studentId).sort((a, b) => a.name.localeCompare(b.name)).map((s) => ({ value: s.id, label: s.name, sub: s.phone || s.parentPhone })), { value: OTHER, label: 'Someone else…', sub: 'type a name' }]
  const monthOpts = [-2, -1, 0, 1, 2].map((n) => addMonths(thisMonth(), n)).concat(draft.period).filter((m, i, a) => a.indexOf(m) === i).sort().map((m) => ({ value: m, label: monthName(m) }))
  const catOpts = d.invCfg.categories.map((c) => ({ value: c.id, label: c.name, sub: rupees(c.amount) }))

  return (
    <div className="pb-10">
      <Header title={isNew ? 'New invoice' : `Edit ${draft.no}`} hint="Choose the student, add the items, and press Save. The PDF on the right updates as you type." />
      <div className="px-5 md:grid md:grid-cols-[minmax(0,1fr)_340px] md:gap-8 md:items-start">
        <div>
          <div className="grid gap-x-3 sm:grid-cols-2">
            <Field label="Student"><Select label="Student" value={who} onChange={pickWho} options={studentOpts} placeholder="Choose student" /></Field>
            <Field label="Fee for"><Select label="Fee for month" value={draft.period} onChange={(v) => set({ period: v })} options={monthOpts} /></Field>
            {who === OTHER && <Field label="Name"><input className={inputCls} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Name on the invoice" /></Field>}
            <Field label="WhatsApp / phone"><input className={inputCls} inputMode="tel" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="10-digit number" /></Field>
            <Field label="Invoice number"><input className={inputCls} value={draft.no} onChange={(e) => set({ no: e.target.value })} /></Field>
            <Field label="Invoice date"><input type="date" className={inputCls} value={draft.date} onChange={(e) => set({ date: e.target.value || todayKey() })} /></Field>
          </div>

          <p className="text-[17px] font-semibold mb-2 mt-2">Items</p>
          <div className="hidden lg:grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_70px_100px_90px_44px] gap-2 px-3 mb-1 text-[12px] font-semibold uppercase tracking-wide text-ink/45">
            <span>Category</span><span>Note (optional)</span><span>Qty</span><span>Rate ₹</span><span className="text-right">Amount</span><span />
          </div>
          <ol className="space-y-2">
            {draft.items.map((it, n) => (
              <li key={n} className="rounded-2xl bg-mist/60 p-3 grid gap-2 grid-cols-[minmax(0,1fr)_44px] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_70px_100px_90px_44px] items-center">
                <div className="min-w-0"><Select label={`Item ${n + 1} category`} value={it.catId} onChange={(v) => setItem(n, { catId: v, rate: d.invCfg.categories.find((c) => c.id === v)?.amount ?? it.rate })} options={catOpts} placeholder="Choose category" /></div>
                <button onClick={() => setDraft((i) => ({ ...i, items: i.items.filter((_, j) => j !== n) }))} aria-label={`Remove item ${n + 1}`} className="w-11 h-11 rounded-full bg-white text-red-600 grid place-items-center lg:order-last"><span className="w-5 h-5">{Icon.close}</span></button>
                <input aria-label={`Item ${n + 1} note`} className={`${inputCls} col-span-2 lg:col-span-1`} value={it.desc} onChange={(e) => setItem(n, { desc: e.target.value })} placeholder="e.g. December" />
                <div className="grid grid-cols-[70px_1fr_auto] lg:contents gap-2 col-span-2 items-center">
                  <input aria-label={`Item ${n + 1} quantity`} type="number" min={1} inputMode="numeric" className={inputCls} value={it.qty} onChange={(e) => setItem(n, { qty: Number(e.target.value) })} />
                  <input aria-label={`Item ${n + 1} rate`} type="number" min={0} inputMode="decimal" className={inputCls} value={it.rate} onChange={(e) => setItem(n, { rate: Number(e.target.value) })} />
                  <p className="font-bold text-right whitespace-nowrap">{rupees(lineTotal(it.qty, it.rate))}</p>
                </div>
              </li>
            ))}
          </ol>
          <button onClick={() => setDraft((i) => ({ ...i, items: [...i.items, { catId: '', desc: '', qty: 1, rate: 0 }] }))} className="mt-2 w-full h-12 rounded-2xl border-2 border-dashed border-ink/25 hover:bg-mist font-semibold">+ Add item</button>

          <div className="grid gap-x-3 sm:grid-cols-2 mt-5">
            <Field label="Discount (₹)"><input type="number" min={0} inputMode="decimal" className={inputCls} value={draft.discount} onChange={(e) => set({ discount: Number(e.target.value) })} /></Field>
            <Field label="Amount paid (₹)">
              <div className="flex gap-2"><input type="number" min={0} inputMode="decimal" className={inputCls} value={draft.paid} onChange={(e) => set({ paid: Number(e.target.value) })} />
                <button onClick={() => set({ paid: t.total, paidOn: draft.paidOn || todayKey() })} className="shrink-0 h-12 px-4 rounded-2xl bg-lime font-semibold text-[14px]">Full</button></div>
            </Field>
            <Field label="Payment mode"><Select label="Payment mode" value={draft.payMode} onChange={(v) => set({ payMode: v as PayMode })} options={PAY.map((p) => ({ value: p, label: p }))} placeholder="Not paid yet" /></Field>
            <Field label="Paid on"><input type="date" className={inputCls} value={draft.paidOn} onChange={(e) => set({ paidOn: e.target.value })} /></Field>
          </div>
          <Field label="Note on the invoice (optional)"><textarea className={`${inputCls} h-20 py-3`} value={draft.note} onChange={(e) => set({ note: e.target.value })} /></Field>
        </div>

        <div className="mt-2 md:mt-0 md:sticky md:top-4">
          <div className="rounded-2xl bg-mist p-4 mb-3 text-[14px] space-y-1">
            <div className="flex justify-between"><span>Subtotal</span><span>{rupees(t.sub)}</span></div>
            {Number(draft.discount) > 0 && <div className="flex justify-between"><span>Discount</span><span>– {rupees(Number(draft.discount))}</span></div>}
            <div className="flex justify-between font-bold text-[16px]"><span>Total</span><span>{rupees(t.total)}</span></div>
            <div className="flex justify-between"><span>Paid</span><span>{rupees(t.paid)}</span></div>
            <div className="flex justify-between font-bold"><span>Balance due</span><span>{rupees(t.due)}</span></div>
          </div>
          <div className="grid gap-2 mb-3">
            <Btn disabled={!!problem} onClick={save}>{isNew ? 'Save invoice' : 'Save changes'}</Btn>
            {problem && <p className="text-[13px] text-badtext text-center">{problem}</p>}
            <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>
          </div>
          <div className="rounded-[26px] bg-lav-soft p-4">
            <button className="w-full flex items-center justify-between md:cursor-default" onClick={() => setShowPreview((v) => !v)}>
              <span className="font-semibold">Invoice PDF</span><span className="text-sm text-ink/60 md:hidden">{showPreview ? 'Hide' : 'Show'}</span>
            </button>
            {(desktop || showPreview) && preview[0] && <img src={preview[0]} alt="Invoice preview" className="mt-3 w-full rounded-xl shadow" />}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------ after saving / opening */

function Saved({ inv, onBack, onEdit, onDuplicate }: { inv: Invoice; onBack: () => void; onEdit: () => void; onDuplicate: () => void }) {
  const d = useData()
  const t = invTotals(inv), st = invStatus(inv)
  const [img, setImg] = useState('')
  useEffect(() => { logoLoaded.then(() => setImg(pages(d, inv)[0])) }, [d, inv])
  const markPaid = () => actions.saveInvoice({ ...inv, paid: t.total, paidOn: inv.paidOn || todayKey(), payMode: inv.payMode || 'Cash' })

  return (
    <div className="pb-10">
      <Header title={`Invoice ${inv.no}`} hint={`${inv.name} · ${monthName(inv.period)} · ${rupees(t.total)}`} />
      <div className="px-5 md:grid md:grid-cols-[minmax(0,1fr)_380px] md:gap-8 md:items-start max-w-5xl">
        <div className="space-y-4">
          <div className="rounded-3xl border border-ink/10 p-4 flex items-center justify-between gap-3">
            <div><p className="text-[13px] text-ink/55">Status</p><p className="text-[18px] font-bold">{st}{t.due ? ` · ${rupees(t.due)} due` : ''}</p></div>
            {st !== 'Paid' && <Btn full={false} variant="lime" onClick={markPaid}>Mark fully paid</Btn>}
          </div>
          <div className="rounded-3xl border border-ink/10 p-4">
            <p className="font-semibold mb-3">Send the invoice</p>
            <SendPdf file={() => fileOf(d, inv)} phone={inv.phone} name={inv.name} message={message(d, inv)} />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Btn variant="ghost" onClick={onEdit}>Edit</Btn>
            <Btn variant="ghost" onClick={onDuplicate}>Copy for next month</Btn>
            <Btn variant="danger" onClick={() => confirmDo(`Delete invoice ${inv.no}? This cannot be undone.`, () => { actions.deleteInvoice(inv.id); onBack() })}>Delete</Btn>
          </div>
          <Btn variant="ghost" onClick={onBack}>← All invoices</Btn>
        </div>
        <div className="mt-6 md:mt-0">{img && <img src={img} alt={`Invoice ${inv.no}`} className="w-full rounded-xl shadow-lg" />}</div>
      </div>
    </div>
  )
}
