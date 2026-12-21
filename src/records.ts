import type { AttStatus, Data, Invoice, InvoiceCfg, Mode, MonthAtt } from './types'
import { addDays, dateKey, parseKey, todayKey } from './util'

/* ---------------- months ---------------- */

export const monthOf = (date: string) => date.slice(0, 7)                    // '2026-12-01' → '2026-12'
export const thisMonth = () => dateKey(new Date()).slice(0, 7)
export const addMonths = (m: string, n: number) => {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(y, mo - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
export const monthName = (m: string, short = false) => {
  const [y, mo] = m.split('-').map(Number)
  return new Date(y, mo - 1, 1).toLocaleDateString('en-IN', short ? { month: 'short', year: 'numeric' } : { month: 'long', year: 'numeric' })
}
/** Every date key of a month. */
export const daysOfMonth = (m: string): string[] => {
  const out: string[] = []
  let k = `${m}-01`
  while (monthOf(k) === m) { out.push(k); k = addDays(k, 1) }
  return out
}
export const weekday = (k: string) => parseKey(k).toLocaleDateString('en-IN', { weekday: 'short' })

/* ---------------- attendance ---------------- */

export const emptyMonth = (): MonthAtt => ({ roster: [], modes: {}, days: {} })
export const monthAtt = (d: Data, m: string): MonthAtt => d.att[m] ?? emptyMonth()
export const hasRoster = (d: Data, m: string) => (d.att[m]?.roster.length ?? 0) > 0

/** The student's usual mode this month (set on the monthly list), offline when not set. */
export const usualMode = (ma: MonthAtt, id: string): Mode => ma.modes[id] ?? 'off'
/** True when at least one student on the list has a mark on this date. */
export const dayHasMarks = (ma: MonthAtt, date: string) => ma.roster.some((id) => !!ma.days[date]?.[id]?.s)
/** A past day where nobody was marked counts as "No class" for everyone. Today and future days stay open. */
export const isAutoNoClass = (ma: MonthAtt, date: string) => date < todayKey() && !dayHasMarks(ma, date)
/** What is recorded for a student on a date (mode falls back to their usual mode; `auto` = counted as No class because nothing was marked). */
export const cellOf = (ma: MonthAtt, date: string, id: string): { s: AttStatus | ''; m: Mode; auto: boolean } => {
  const c = ma.days[date]?.[id]
  const m = c?.m ?? usualMode(ma, id)
  if (c?.s) return { s: c.s, m, auto: false }
  if (isAutoNoClass(ma, date)) return { s: 'N', m, auto: true }
  return { s: '', m, auto: false }
}

export interface AttTotals { P: number; A: number; N: number; on: number; off: number; marked: number; pct: number }
/** Totals for one student over a month. % = present ÷ (present + absent); "no class" days don't count against them. */
export function studentTotals(ma: MonthAtt, id: string, month: string): AttTotals {
  const t = { P: 0, A: 0, N: 0, on: 0, off: 0, marked: 0, pct: 0 }
  daysOfMonth(month).forEach((k) => {
    const c = cellOf(ma, k, id)
    if (!c.s) return
    t[c.s]++; t.marked++
    if (c.s === 'P') { if (c.m === 'on') t.on++; else t.off++ }
  })
  t.pct = t.P + t.A ? Math.round((t.P / (t.P + t.A)) * 100) : 0
  return t
}
/** Totals for one day across the month's list. */
export function dayTotals(ma: MonthAtt, date: string) {
  const t = { P: 0, A: 0, N: 0, on: 0, off: 0, none: 0 }
  ma.roster.forEach((id) => {
    const c = cellOf(ma, date, id)
    if (!c.s) { t.none++; return }
    t[c.s]++
    if (c.s === 'P') t[c.m]++
  })
  return t
}
/** Months that have a register, newest first. */
export const recordedMonths = (d: Data) => Object.keys(d.att).filter((m) => d.att[m].roster.length).sort().reverse()

/* ---------------- invoices ---------------- */

export const defaultInvCfg: InvoiceCfg = {
  prefix: 'DHI', next: 1,
  categories: [
    { id: 'monthly', name: 'Monthly tuition fee', amount: 1000 },
    { id: 'admission', name: 'Admission fee', amount: 500 },
    { id: 'exam', name: 'Exam fee', amount: 300 },
    { id: 'books', name: 'Books & study material', amount: 250 },
    { id: 'online', name: 'Online class fee', amount: 800 },
  ],
  address: '3A, Kathbada 2nd Lane, Basin Bridge Road, Old Washermanpet, Chennai 600021',
  phone: '9003299122', email: '', upi: '', bank: '',
  terms: 'Please pay the fee before the 10th of every month. Thank you!',
}
export const mergeInvCfg = (c?: Partial<InvoiceCfg> | null): InvoiceCfg => ({ ...defaultInvCfg, ...(c && typeof c === 'object' ? c : {}) })

export const invNo = (cfg: InvoiceCfg, n: number) => `${cfg.prefix || 'INV'}-${String(n).padStart(4, '0')}`
export const lineTotal = (q: number, r: number) => Math.round((Number(q) || 0) * (Number(r) || 0) * 100) / 100
export function invTotals(inv: Invoice) {
  const sub = inv.items.reduce((n, i) => n + lineTotal(i.qty, i.rate), 0)
  const total = Math.max(0, sub - (Number(inv.discount) || 0))
  const paid = Math.min(Number(inv.paid) || 0, total)
  return { sub, total, paid, due: Math.max(0, total - paid) }
}
export type InvStatus = 'Paid' | 'Part paid' | 'Unpaid'
export function invStatus(inv: Invoice): InvStatus {
  const t = invTotals(inv)
  if (t.total > 0 && t.due === 0) return 'Paid'
  return t.paid > 0 ? 'Part paid' : 'Unpaid'
}
export const rupees = (n: number) => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })
/** Bucket key the invoice is saved under (settings row `inv-YYYY-MM`, by invoice date). */
export const invBucket = (inv: Pick<Invoice, 'date'>) => monthOf(inv.date)
