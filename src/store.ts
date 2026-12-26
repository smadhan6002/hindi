import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { getPasskey } from './admin/access'
import type { AttCell, Data, Invoice, InvoiceCfg, Level, Mark, Mode, MonthAtt, RType, Reminder, Session, Slot, Student } from './types'
import { defaultInvCfg, emptyMonth, invBucket, mergeInvCfg } from './records'
import { uid } from './util'
import { defaultPdf, mergePdf, type PdfSettings } from './pdfSettings'

/*
 * Data layer.
 *  - Screens read with useData() and write with the actions below.
 *  - Every change is applied instantly on screen, cached on this device, and queued
 *    to Supabase. If the internet drops the queue is kept and retried.
 */

const CACHE_KEY = 'dasagriva.v1'
const QUEUE_KEY = 'dasagriva.queue'

type Table = 'levels' | 'students' | 'slots' | 'sessions' | 'reminder_types' | 'reminders' | 'settings'
type Op =
  | { kind: 'upsert'; table: Table; rows: { id: string; data: unknown }[] }
  | { kind: 'delete'; table: Table; ids: string[] }

const PRACHAR = [
  'Parichaya', 'Prathmic', 'Madhyama', 'Rashtrabhasha', 'Praveshika',
  'Visharad Poorvardh', 'Visharad Uttarardh', 'Praveen Poorvardh', 'Praveen Uttarardh',
]

const upgradeInstituteName = (name?: string) =>
  !name || name.trim() === 'Dasagriva Hindi Tuition' ? 'Dasagriva Hindi Institute' : name

function seed(): Data {
  const levels: Level[] = [
    ...PRACHAR.map((name) => ({ id: uid(), name, group: 'Hindi Prachar Sabha' })),
    { id: uid(), name: 'Spoken Hindi – Beginner', group: 'Spoken Hindi' },
    { id: uid(), name: 'Spoken Hindi – Intermediate', group: 'Spoken Hindi' },
    { id: uid(), name: 'School: Class 1–5', group: 'School' },
    { id: uid(), name: 'School: Class 6–8', group: 'School' },
    { id: uid(), name: 'School: Class 9–10', group: 'School' },
    { id: uid(), name: 'School: Class 11–12', group: 'School' },
  ]
  const slots: Slot[] = [
    { id: uid(), label: 'Evening 1', start: '17:00', end: '18:00' },
    { id: uid(), label: 'Evening 2', start: '18:00', end: '19:00' },
    { id: uid(), label: 'Evening 3', start: '19:00', end: '20:00' },
  ]
  const rtypes: RType[] = [
    { id: uid(), name: 'Exam', color: '#a79fd6' },
    { id: uid(), name: 'Fee due', color: '#e0a35c' },
    { id: uid(), name: 'Holiday', color: '#7fb77e' },
    { id: uid(), name: 'Other', color: '#6b7280' },
  ]
  return { tuitionName: 'Dasagriva Hindi Institute', levels, students: [], slots, sessions: [], rtypes, reminders: [], pdf: defaultPdf, sent: {}, site: null, att: {}, invCfg: defaultInvCfg, invoices: [] }
}

function load(): Data {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Data>
      return { ...seed(), ...parsed, tuitionName: upgradeInstituteName(parsed.tuitionName), pdf: mergePdf(parsed.pdf), invCfg: mergeInvCfg(parsed.invCfg), att: parsed.att ?? {}, invoices: parsed.invoices ?? [] }
    }
  } catch { /* ignore */ }
  return seed()
}

let data: Data = load()
const subs = new Set<() => void>()
const emit = () => subs.forEach((s) => s())

export function useData(): Data {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb) } }, () => data)
}

function cache() {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)) } catch { /* ignore */ }
}
function commit(next: Data) {
  data = next
  cache()
  emit()
}

/* ---------------- sync status + write queue ---------------- */

export type SyncState = { state: 'idle' | 'saving' | 'error'; pending: number; message: string }
let sync: SyncState = { state: 'idle', pending: 0, message: '' }
const syncSubs = new Set<() => void>()
function setSync(patch: Partial<SyncState>) {
  sync = { ...sync, ...patch, pending: queue.length }
  syncSubs.forEach((s) => s())
}
export function useSync(): SyncState {
  return useSyncExternalStore((cb) => { syncSubs.add(cb); return () => { syncSubs.delete(cb) } }, () => sync)
}

function loadQueue(): Op[] {
  try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]') } catch { return [] }
}
let queue: Op[] = loadQueue()
const saveQueue = () => { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(queue)) } catch { /* ignore */ } }
let flushing = false

function enqueue(op: Op) {
  // collapse repeated edits to the same row so a burst of taps is one write
  if (op.kind === 'upsert') {
    const ids = new Set(op.rows.map((r) => r.id))
    queue = queue.filter((q, i) => !(q.kind === 'upsert' && q.table === op.table && !(flushing && i === 0) && q.rows.every((r) => ids.has(r.id))))
  }
  queue.push(op)
  saveQueue()
  setSync({})
  void flush()
}

async function run(op: Op): Promise<string | null> {
  const p = getPasskey()
  const { error } = op.kind === 'upsert'
    ? await supabase.rpc('app_upsert', { p, tbl: op.table, rows: op.rows })
    : await supabase.rpc('app_delete', { p, tbl: op.table, ids: op.ids })
  if (!error) return null
  return /wrong_passkey/.test(error.message) ? 'The passkey was changed. Lock the app and enter the new passkey.' : error.message
}

export async function flush(): Promise<string | null> {
  if (flushing || queue.length === 0) return null
  flushing = true
  setSync({ state: 'saving', message: '' })
  while (queue.length) {
    let err: string | null
    try { err = await run(queue[0]) } catch (e) { err = e instanceof Error ? e.message : 'Network error' }
    if (err) {
      flushing = false
      setSync({ state: 'error', message: err })
      return err
    }
    queue.shift()
    saveQueue()
  }
  flushing = false
  setSync({ state: 'idle', message: '' })
  return null
}

window.addEventListener('online', () => { void flush() })

/* ---------------- loading from Supabase ---------------- */

const TABLES = {
  levels: 'levels', students: 'students', slots: 'slots', sessions: 'sessions', rtypes: 'reminder_types', reminders: 'reminders',
} as const

function everythingAsOps(d: Data): Op[] {
  const ops: Op[] = (Object.keys(TABLES) as (keyof typeof TABLES)[])
    .filter((k) => (d[k] as { id: string }[]).length > 0)
    .map((k) => ({ kind: 'upsert', table: TABLES[k], rows: (d[k] as { id: string }[]).map((r) => ({ id: r.id, data: r })) }))
  ops.push({ kind: 'upsert', table: 'settings', rows: [{ id: 'main', data: { tuitionName: d.tuitionName } }] })
  return ops
}

/** Call after the teacher signs in. Pulls the latest data from Supabase. */
export async function initFromRemote(): Promise<{ ok: boolean; message?: string }> {
  await flush()
  if (queue.length > 0) return { ok: false, message: sync.message || 'Some changes are not saved yet.' }
  try {
    const { data: remote, error } = await supabase.rpc('app_load', { p: getPasskey() })
    if (error) return { ok: false, message: error.message }
    const keys = Object.keys(TABLES) as (keyof typeof TABLES)[]
    const next: Data = { ...data }
    keys.forEach((k) => { (next as unknown as Record<string, unknown>)[k] = remote[TABLES[k]] ?? [] })
    const total = keys.reduce((n, k) => n + (next[k] as unknown[]).length, 0)
    if (total === 0 && !remote.settings) {
      // brand-new database: save the starting levels, time slots and colours
      everythingAsOps(data).forEach(enqueue)
      return { ok: true }
    }
    const extra = (remote.extra ?? {}) as { site?: unknown; pdf?: Partial<PdfSettings>; sent?: Record<string, string> }
    next.pdf = mergePdf(extra.pdf)
    next.site = extra.site ?? null
    next.sent = extra.sent && typeof extra.sent === 'object' ? extra.sent : {}
    const rows = extra as Record<string, unknown>
    next.att = {}
    next.invoices = []
    Object.keys(rows).forEach((k) => {
      if (/^att-\d{4}-\d{2}$/.test(k) && rows[k] && typeof rows[k] === 'object') next.att[k.slice(4)] = { ...emptyMonth(), ...(rows[k] as MonthAtt) }
      if (/^inv-\d{4}-\d{2}$/.test(k) && Array.isArray(rows[k])) next.invoices.push(...(rows[k] as Invoice[]))
    })
    next.invCfg = mergeInvCfg(rows.invcfg as Partial<InvoiceCfg> | undefined)
    next.tuitionName = upgradeInstituteName((remote.settings as { tuitionName?: string } | null)?.tuitionName ?? data.tuitionName)
    commit(next)
    return { ok: true }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Network error' }
  }
}

/** Forget everything held on this device (used on sign out). */
export function resetLocal() {
  queue = []
  try { localStorage.removeItem(CACHE_KEY); localStorage.removeItem(QUEUE_KEY) } catch { /* ignore */ }
  data = seed()
  emit()
  setSync({ state: 'idle', message: '' })
}

/* ---------------- actions ---------------- */

type ListKey = keyof typeof TABLES
const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]

function putOne<K extends ListKey>(key: K, item: Data[K][number]) {
  commit({ ...data, [key]: upsert(data[key] as { id: string }[], item as { id: string }) })
  enqueue({ kind: 'upsert', table: TABLES[key], rows: [{ id: (item as { id: string }).id, data: item }] })
}
function removeOne(key: ListKey, id: string) {
  commit({ ...data, [key]: (data[key] as { id: string }[]).filter((x) => x.id !== id) })
  enqueue({ kind: 'delete', table: TABLES[key], ids: [id] })
}
function patchSession(id: string, fn: (s: Session) => Session) {
  const cur = data.sessions.find((s) => s.id === id)
  if (!cur) return
  const next = fn(cur)
  commit({ ...data, sessions: data.sessions.map((s) => (s.id === id ? next : s)) })
  enqueue({ kind: 'upsert', table: 'sessions', rows: [{ id, data: next }] })
}

function putMonth(m: string, ma: MonthAtt) {
  commit({ ...data, att: { ...data.att, [m]: ma } })
  enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: `att-${m}`, data: ma }] })
}
/** Write the whole invoice list of each touched month (one settings row per month). */
function putBuckets(all: Invoice[], months: string[]) {
  const rows = [...new Set(months)].map((m) => ({ id: `inv-${m}`, data: all.filter((i) => invBucket(i) === m) }))
  enqueue({ kind: 'upsert', table: 'settings', rows })
}

export const actions = {
  savePdf: (pdf: PdfSettings) => {
    commit({ ...data, pdf })
    enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: 'pdf', data: pdf }] })
  },
  /** Remember what was in the class details PDF when it was sent for a date (keeps the last 120 dates). */
  markPdfSent: (date: string, sig: string) => {
    const sent = Object.fromEntries(Object.entries({ ...data.sent, [date]: sig }).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 120))
    commit({ ...data, sent })
    enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: 'sent', data: sent }] })
  },
  saveSite: (site: unknown) => {
    commit({ ...data, site })
    enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: 'site', data: site }] })
  },

  setTuitionName: (tuitionName: string) => {
    commit({ ...data, tuitionName })
    enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: 'main', data: { tuitionName } }] })
  },

  saveStudent: (s: Student) => putOne('students', s),
  /** Saves or updates a student directly in Supabase and only updates local cache on success. */
  saveStudentRemote: async (s: Student): Promise<{ ok: boolean; error?: string }> => {
    const flushErr = await flush()
    if (flushErr) return { ok: false, error: flushErr }
    setSync({ state: 'saving', message: '' })
    try {
      const { error } = await supabase.rpc('app_upsert', { p: getPasskey(), tbl: 'students', rows: [{ id: s.id, data: s }] })
      if (error) {
        const msg = /wrong_passkey/.test(error.message) ? 'The passkey was changed. Lock the app and enter the new passkey.' : error.message
        setSync({ state: 'error', message: msg })
        return { ok: false, error: msg }
      }
      commit({ ...data, students: upsert(data.students, s) })
      setSync({ state: 'idle', message: '' })
      return { ok: true }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Network error'
      setSync({ state: 'error', message: msg })
      return { ok: false, error: msg }
    }
  },
  deleteStudent: (id: string) => {
    const touched = data.sessions.filter((x) => x.studentIds.includes(id)).map((x) => ({ ...x, studentIds: x.studentIds.filter((i) => i !== id) }))
    const gone = data.reminders.filter((r) => r.studentId === id).map((r) => r.id)
    commit({
      ...data,
      students: data.students.filter((s) => s.id !== id),
      sessions: data.sessions.map((x) => touched.find((t) => t.id === x.id) ?? x),
      reminders: data.reminders.filter((r) => r.studentId !== id),
    })
    enqueue({ kind: 'delete', table: 'students', ids: [id] })
    if (touched.length) enqueue({ kind: 'upsert', table: 'sessions', rows: touched.map((t) => ({ id: t.id, data: t })) })
    if (gone.length) enqueue({ kind: 'delete', table: 'reminders', ids: gone })
  },
  /** Deletes a single student in Supabase (plus unlinks from sessions/reminders) and updates local state on success. */
  deleteStudentRemote: async (id: string): Promise<{ ok: boolean; error?: string }> => {
    const flushErr = await flush()
    if (flushErr) return { ok: false, error: flushErr }
    const touched = data.sessions.filter((x) => x.studentIds.includes(id)).map((x) => ({ ...x, studentIds: x.studentIds.filter((i) => i !== id) }))
    const gone = data.reminders.filter((r) => r.studentId === id).map((r) => r.id)
    setSync({ state: 'saving', message: '' })
    try {
      const p = getPasskey()
      const { error: delErr } = await supabase.rpc('app_delete', { p, tbl: 'students', ids: [id] })
      if (delErr) {
        const msg = /wrong_passkey/.test(delErr.message) ? 'The passkey was changed. Lock the app and enter the new passkey.' : delErr.message
        setSync({ state: 'error', message: msg })
        return { ok: false, error: msg }
      }
      if (touched.length) {
        const { error: sesErr } = await supabase.rpc('app_upsert', { p, tbl: 'sessions', rows: touched.map((t) => ({ id: t.id, data: t })) })
        if (sesErr) { setSync({ state: 'error', message: sesErr.message }); return { ok: false, error: sesErr.message } }
      }
      if (gone.length) {
        const { error: remErr } = await supabase.rpc('app_delete', { p, tbl: 'reminders', ids: gone })
        if (remErr) { setSync({ state: 'error', message: remErr.message }); return { ok: false, error: remErr.message } }
      }
      commit({
        ...data,
        students: data.students.filter((s) => s.id !== id),
        sessions: data.sessions.map((x) => touched.find((t) => t.id === x.id) ?? x),
        reminders: data.reminders.filter((r) => r.studentId !== id),
      })
      setSync({ state: 'idle', message: '' })
      return { ok: true }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Network error'
      setSync({ state: 'error', message: msg })
      return { ok: false, error: msg }
    }
  },

  saveLevel: (l: Level) => putOne('levels', l),
  deleteLevel: (id: string) => removeOne('levels', id),
  saveSlot: (s: Slot) => putOne('slots', s),
  deleteSlot: (id: string) => removeOne('slots', id),
  saveType: (t: RType) => putOne('rtypes', t),
  deleteType: (id: string) => removeOne('rtypes', id),

  saveSession: (s: Session) => putOne('sessions', s),
  deleteSession: (id: string) => removeOne('sessions', id),
  mark: (sessionId: string, studentId: string, m: Mark) =>
    patchSession(sessionId, (s) => ({ ...s, marks: { ...s.marks, [studentId]: m } })),
  markAll: (sessionId: string, m: Mark) =>
    patchSession(sessionId, (s) => ({ ...s, marks: Object.fromEntries(s.studentIds.map((i) => [i, m])) })),
  note: (sessionId: string, studentId: string, text: string) =>
    patchSession(sessionId, (s) => ({ ...s, notes: { ...s.notes, [studentId]: text } })),

  /* ----- monthly attendance register (settings row att-YYYY-MM) ----- */
  saveRoster: (m: string, roster: string[], modes: Record<string, Mode>) => putMonth(m, { ...(data.att[m] ?? emptyMonth()), roster, modes }),
  /** Change one student's mark/mode on a date. A blank status removes the mark. */
  setCell: (m: string, date: string, id: string, patch: AttCell) => {
    const ma = data.att[m] ?? emptyMonth()
    const day = { ...(ma.days[date] ?? {}) }
    const c = { ...(day[id] ?? {}), ...patch }
    if (!c.s && !c.m) delete day[id]; else day[id] = c
    putMonth(m, { ...ma, days: { ...ma.days, [date]: day } })
  },
  /** Set many students on one date at once (e.g. everyone present, no class today, clear). */
  setDay: (m: string, date: string, cells: Record<string, AttCell | null>) => {
    const ma = data.att[m] ?? emptyMonth()
    const day = { ...(ma.days[date] ?? {}) }
    Object.entries(cells).forEach(([id, c]) => { if (c) day[id] = { ...(day[id] ?? {}), ...c }; else delete day[id] })
    putMonth(m, { ...ma, days: { ...ma.days, [date]: day } })
  },

  /* ----- invoices (settings rows invcfg and inv-YYYY-MM) ----- */
  saveInvCfg: (cfg: InvoiceCfg) => {
    commit({ ...data, invCfg: cfg })
    enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: 'invcfg', data: cfg }] })
  },
  /** Save an invoice. `usedNumber` moves the next invoice number on when a new number was taken. */
  saveInvoice: (inv: Invoice, usedNumber?: number) => {
    const old = data.invoices.find((x) => x.id === inv.id)
    const invoices = old ? data.invoices.map((x) => (x.id === inv.id ? inv : x)) : [...data.invoices, inv]
    const cfg = usedNumber && usedNumber >= data.invCfg.next ? { ...data.invCfg, next: usedNumber + 1 } : data.invCfg
    commit({ ...data, invoices, invCfg: cfg })
    putBuckets(invoices, [invBucket(inv), ...(old ? [invBucket(old)] : [])])
    if (cfg !== data.invCfg || usedNumber) enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: 'invcfg', data: cfg }] })
  },
  saveInvoices: (list: Invoice[], nextNumber: number) => {
    const invoices = [...data.invoices, ...list]
    const cfg = { ...data.invCfg, next: Math.max(data.invCfg.next, nextNumber) }
    commit({ ...data, invoices, invCfg: cfg })
    putBuckets(invoices, list.map(invBucket))
    enqueue({ kind: 'upsert', table: 'settings', rows: [{ id: 'invcfg', data: cfg }] })
  },
  deleteInvoice: (id: string) => {
    const old = data.invoices.find((x) => x.id === id)
    if (!old) return
    const invoices = data.invoices.filter((x) => x.id !== id)
    commit({ ...data, invoices })
    putBuckets(invoices, [invBucket(old)])
  },

  saveReminder: (r: Reminder) => putOne('reminders', r),
  deleteReminder: (id: string) => removeOne('reminders', id),

}

export const levelName = (d: Data, id: string) => d.levels.find((l) => l.id === id)?.name ?? '—'
