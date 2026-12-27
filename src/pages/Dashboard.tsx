import { useState } from 'react'
import { useData } from '../store'
import type { Invoice } from '../types'
import { Btn, Empty, Header, Icon, SearchBar } from '../components/ui'
import { addMonths, invStatus, invTotals, monthName, rupees, thisMonth, type InvStatus } from '../records'
import { formatWaPhone, waPersonUrl } from '../sheet'
import { isNative } from '../native'
import { fmtDate, todayKey } from '../util'

const TONE: Record<InvStatus, string> = { Paid: 'bg-good text-goodtext', 'Part paid': 'bg-warn text-warntext', Unpaid: 'bg-bad text-badtext' }
type Filter = '' | 'Pending' | InvStatus

const totalsOf = (list: Invoice[]) => list.reduce((t, i) => {
  const x = invTotals(i)
  return { billed: t.billed + x.total, paid: t.paid + x.paid, due: t.due + x.due }
}, { billed: 0, paid: 0, due: 0 })

const newestFirst = (a: Invoice, b: Invoice) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no)

/** Spreadsheet file of every bill. A leading quote stops a typed name being read as a formula. */
function downloadCsv(list: Invoice[], catName: (id: string) => string) {
  const cell = (v: string | number) => {
    const s = String(v)
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
  }
  const head = ['Invoice', 'Date', 'Fee month', 'Name', 'Phone', 'Items', 'Total', 'Paid', 'Pending', 'Status', 'Payment mode', 'Paid on']
  const rows = [...list].sort(newestFirst).map((i) => {
    const t = invTotals(i)
    return [i.no, i.date, monthName(i.period), i.name, i.phone, i.items.map((x) => catName(x.catId)).join(' + '), t.total, t.paid, t.due, invStatus(i), i.payMode, i.paidOn]
  })
  const text = '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url; a.download = `bills-${todayKey()}.csv`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export default function Dashboard({ onOpenInvoice, onInvoices }: { onOpenInvoice: (id: string) => void; onInvoices: () => void }) {
  const d = useData()
  const [month, setMonth] = useState(thisMonth())
  const [filter, setFilter] = useState<Filter>('')
  const [q, setQ] = useState('')

  const catName = (id: string) => d.invCfg.categories.find((c) => c.id === id)?.name ?? ''
  const inMonth = d.invoices.filter((i) => i.period === month)
  const sum = totalsOf(inMonth)
  const percent = sum.billed > 0 ? Math.round((sum.paid / sum.billed) * 100) : 0
  const count = (s: InvStatus) => inMonth.filter((i) => invStatus(i) === s).length
  const otherDue = totalsOf(d.invoices.filter((i) => i.period !== month)).due
  const overall = totalsOf(d.invoices)

  const needle = q.trim().toLowerCase()
  // A search looks through every stored bill; otherwise the list follows the chosen month.
  const list = (needle ? d.invoices : inMonth)
    .filter((i) => !filter || (filter === 'Pending' ? invTotals(i).due > 0 : invStatus(i) === filter))
    .filter((i) => !needle || (i.name + ' ' + i.no + ' ' + i.phone).toLowerCase().includes(needle))
    .sort(newestFirst)

  const months = [...new Set(d.invoices.map((i) => i.period))].sort().reverse()
  const trend = [-5, -4, -3, -2, -1, 0].map((n) => {
    const m = addMonths(month, n)
    return { m, ...totalsOf(d.invoices.filter((i) => i.period === m)) }
  })
  const top = Math.max(1, ...trend.map((t) => t.billed))

  const byMode = Object.entries(inMonth.reduce<Record<string, number>>((all, i) => {
    const paid = invTotals(i).paid
    if (paid > 0) all[i.payMode || 'Not noted'] = (all[i.payMode || 'Not noted'] ?? 0) + paid
    return all
  }, {})).sort((a, b) => b[1] - a[1])

  const reminder = (i: Invoice) =>
    `*${d.tuitionName}*\nDear ${i.name}, the fee of ${rupees(invTotals(i).due)} for ${monthName(i.period)} (invoice ${i.no}) is pending. Kindly pay at your convenience. Thank you.`

  const pickMonth = (m: string) => { setMonth(m); setQ(''); setFilter('') }

  return (
    <div className="pb-10">
      <Header title="Dashboard" hint="This month's bills, what is collected and what is still pending." />
      <div className="px-5 max-w-5xl space-y-5">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-mist p-2 max-w-xl">
          <button aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))} className="w-10 h-10 shrink-0 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.left}</span></button>
          <p className="font-semibold text-[17px] text-center">{monthName(month)}</p>
          <button aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} className="w-10 h-10 shrink-0 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.right}</span></button>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section aria-label="Month summary" className="rounded-3xl bg-ink text-white p-5">
            <p className="text-[13px] text-white/70">Collected</p>
            <p className="text-[34px] font-bold leading-tight">{rupees(sum.paid)}</p>
            <p className="text-[14px] text-white/70">of {rupees(sum.billed)} billed</p>
            <div className="mt-3 h-3 rounded-full bg-white/15 overflow-hidden" role="progressbar" aria-label="Share collected" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-lime" style={{ width: `${percent}%` }} />
            </div>
            <p className="mt-2 text-[14px] font-semibold">{percent}% collected · {rupees(sum.due)} pending</p>
          </section>

          <div className="grid grid-cols-3 gap-2 text-center">
            {(['Paid', 'Part paid', 'Unpaid'] as InvStatus[]).map((s) => (
              <button key={s} aria-pressed={filter === s} onClick={() => setFilter(filter === s ? '' : s)}
                className={`rounded-2xl py-4 ${TONE[s]} ${filter === s ? 'ring-2 ring-ink' : ''}`}>
                <span className="block text-[28px] font-bold leading-none">{count(s)}</span>
                <span className="block text-[13px] font-semibold mt-1">{s}</span>
              </button>
            ))}
          </div>
        </div>

        {otherDue > 0 && (
          <p className="rounded-2xl bg-warn text-warntext px-4 py-3 text-[14px] font-medium">
            {rupees(otherDue)} is also pending from other months. See <b>All months</b> below.
          </p>
        )}

        <section aria-label="Bills">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[19px] font-semibold">{needle ? 'Search results' : 'Bills'} <span className="text-ink/45">({list.length})</span></h2>
            <Btn full={false} variant="lime" onClick={onInvoices}>+ New invoice</Btn>
          </div>
          <div className="max-w-xl mb-3"><SearchBar value={q} onChange={setQ} placeholder="Search all bills" /></div>
          <div className="flex flex-wrap gap-2 mb-3">
            {([['', 'All'], ['Pending', 'Pending'], ['Paid', 'Paid']] as [Filter, string][]).map(([v, label]) => (
              <button key={label} aria-pressed={filter === v} onClick={() => setFilter(v)}
                className={`h-10 px-5 rounded-full text-[14px] font-semibold ${filter === v ? 'bg-ink text-white' : 'bg-mist'}`}>{label}</button>
            ))}
          </div>
          <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {list.map((i) => {
              const t = invTotals(i), st = invStatus(i)
              return (
                <li key={i.id} className="min-w-0 rounded-2xl border-2 border-ink/10 bg-white">
                  <button onClick={() => onOpenInvoice(i.id)} className="w-full text-left p-4 flex items-start gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold truncate">{i.name || '—'}</span>
                      <span className="block text-[13px] text-ink/60 truncate">{i.no} · {fmtDate(i.date, { day: 'numeric', month: 'short' })}{needle ? ` · ${monthName(i.period, true)}` : ''}</span>
                      <span className="block text-[13px] text-ink/60 truncate">{i.items.map((x) => catName(x.catId)).filter(Boolean).join(', ')}</span>
                    </span>
                    <span className="text-right shrink-0">
                      <span className="block font-bold">{rupees(t.total)}</span>
                      <span className={`inline-block mt-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${TONE[st]}`}>{st}</span>
                    </span>
                  </button>
                  {t.due > 0 && (
                    <div className="flex items-center justify-between gap-2 border-t border-ink/10 px-4 py-2">
                      <span className="text-[14px] font-semibold text-badtext">{rupees(t.due)} due</span>
                      {formatWaPhone(i.phone) && (
                        <a href={waPersonUrl(i.phone, reminder(i))} target="_blank" rel="noreferrer"
                          className="h-9 px-4 rounded-full bg-good text-goodtext text-[13px] font-semibold grid place-items-center">Remind on WhatsApp</a>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          {list.length === 0 && <Empty title={needle || filter ? 'No match' : 'No bills yet'} hint={needle || filter ? 'Try another search or filter.' : `No bills for ${monthName(month)}.`} />}
        </section>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 items-start">
          <section aria-label="Last six months" className="rounded-3xl border border-ink/10 p-4">
            <h2 className="font-semibold mb-1">Last 6 months</h2>
            <p className="text-[12px] text-ink/55 mb-3"><span className="inline-block w-2.5 h-2.5 rounded-full bg-ink mr-1" />Collected<span className="inline-block w-2.5 h-2.5 rounded-full bg-ink/20 ml-3 mr-1" />Pending</p>
            <div className="flex items-end gap-2 h-40">
              {trend.map((t) => (
                <button key={t.m} onClick={() => pickMonth(t.m)} title={`${monthName(t.m)}: ${rupees(t.paid)} collected, ${rupees(t.due)} pending`}
                  aria-label={`${monthName(t.m)}: ${rupees(t.paid)} collected, ${rupees(t.due)} pending`} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1">
                  <span className="w-full max-w-10 flex flex-col justify-end flex-1">
                    <span className="block w-full bg-ink/20 rounded-t-md" style={{ height: `${(t.due / top) * 100}%` }} />
                    <span className={`block w-full bg-ink ${t.due ? '' : 'rounded-t-md'}`} style={{ height: `${(t.paid / top) * 100}%` }} />
                  </span>
                  <span className={`text-[11px] ${t.m === month ? 'font-bold' : 'text-ink/55'}`}>{monthName(t.m, true).split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </section>

          <section aria-label="How it was paid" className="rounded-3xl border border-ink/10 p-4">
            <h2 className="font-semibold mb-3">How it was paid</h2>
            {byMode.length === 0 && <p className="text-[14px] text-ink/55">No payments yet for {monthName(month)}.</p>}
            <ul className="space-y-2">
              {byMode.map(([mode, amount]) => (
                <li key={mode} className="flex justify-between gap-3 rounded-xl bg-mist px-3 py-2.5 text-[14.5px]"><span>{mode}</span><b>{rupees(amount)}</b></li>
              ))}
            </ul>
          </section>
        </div>

        <section aria-label="All months" className="rounded-3xl border border-ink/10 p-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="font-semibold">All months</h2>
            {!isNative && d.invoices.length > 0 && <Btn full={false} variant="ghost" onClick={() => downloadCsv(d.invoices, catName)}>Download all bills</Btn>}
          </div>
          <p className="text-[13px] text-ink/55 mb-3">{d.invoices.length} bills stored · {rupees(overall.paid)} collected · {rupees(overall.due)} pending</p>
          <ul className="divide-y divide-ink/10">
            {months.map((m) => {
              const rows = d.invoices.filter((i) => i.period === m), t = totalsOf(rows)
              return (
                <li key={m}>
                  <button onClick={() => { pickMonth(m); document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' }) }} className="w-full py-3 flex items-center justify-between gap-3 text-left">
                    <span className="min-w-0">
                      <span className={`block ${m === month ? 'font-bold' : 'font-semibold'}`}>{monthName(m)}</span>
                      <span className="block text-[13px] text-ink/55">{rows.length} bill{rows.length === 1 ? '' : 's'}</span>
                    </span>
                    <span className="text-right shrink-0">
                      <span className="block font-semibold">{rupees(t.paid)}</span>
                      <span className={`block text-[13px] ${t.due ? 'text-badtext' : 'text-goodtext'}`}>{t.due ? `${rupees(t.due)} pending` : 'All paid'}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          {months.length === 0 && <p className="text-[14px] text-ink/55">Bills you save in Invoices will be kept here.</p>}
        </section>
      </div>
    </div>
  )
}
