import { useEffect, useMemo, useRef, useState } from 'react'
import { actions, levelName, useData } from '../store'
import type { AttStatus, Mode } from '../types'
import { Btn, Empty, Header, Icon, SearchBar, Select, Sheet } from '../components/ui'
import { RosterEditor } from './Roster'
import SendPdf from '../components/SendPdf'
import {
  addMonths, cellOf, dayTotals, daysOfMonth, hasRoster, isAutoNoClass, monthAtt, monthName, monthOf, recordedMonths, studentTotals, thisMonth, weekday,
} from '../records'
import { renderRegister } from '../docs'
import { makePdf } from '../sheet'
import { fmtDate, todayKey } from '../util'

type View = 'mark' | 'record' | 'student'
const MODE_OPTS = [{ value: 'off', label: 'Offline' }, { value: 'on', label: 'Online' }]
const STATUS: { s: AttStatus; label: string; on: string }[] = [
  { s: 'P', label: 'Present', on: 'bg-goodtext text-white' },
  { s: 'A', label: 'Absent', on: 'bg-badtext text-white' },
  { s: 'N', label: 'No class', on: 'bg-ink/70 text-white' },
]
const CELL: Record<string, string> = { P: 'bg-[#dcf5e3] text-[#15803d]', O: 'bg-[#dbe8ff] text-[#1d4ed8]', A: 'bg-[#fde2e1] text-[#b42318]', N: 'bg-[#eceef2] text-[#7a8394]' }

export default function Attendance() {
  const d = useData()
  const today = todayKey()
  const [month, setMonth] = useState(thisMonth())
  const [view, setView] = useState<View>('mark')
  const [date, setDate] = useState(today)
  const [studentId, setStudentId] = useState('')
  const [editList, setEditList] = useState(false)

  const days = daysOfMonth(month)
  const goMonth = (m: string) => { setMonth(m); setDate(m === thisMonth() ? today : `${m}-01`) }
  const ready = hasRoster(d, month)

  return (
    <div className="pb-10">
      <Header title="Attendance" hint="Every month has its own list. Mark each day as Offline or Online and Present, Absent or No class." />
      <div className="px-5">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-mist p-2 max-w-xl">
          <button aria-label="Previous month" onClick={() => goMonth(addMonths(month, -1))} className="w-10 h-10 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.left}</span></button>
          <button onClick={() => goMonth(thisMonth())} className="font-semibold text-[17px]">{monthName(month)}</button>
          <button aria-label="Next month" onClick={() => goMonth(addMonths(month, 1))} className="w-10 h-10 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.right}</span></button>
        </div>

        {!ready ? (
          <div className="mt-5 max-w-3xl rounded-[28px] border-2 border-lav/40 bg-lav-soft/40 p-5">
            <p className="text-[20px] font-semibold tracking-tight">Who is attending in {monthName(month)}?</p>
            <p className="text-[14px] text-ink/65 mt-1 mb-4">New month! Tick the students for this month and choose how each one usually attends. Then you can mark attendance every day.</p>
            {d.students.length === 0
              ? <Empty title="No students yet" hint="Choose Students in the menu to add them first." />
              : <RosterEditor month={month} compact />}
          </div>
        ) : (
          <>
            <div role="tablist" className="mt-4 inline-flex rounded-full bg-mist p-1 gap-1 max-w-full overflow-x-auto">
              {([['mark', 'Mark attendance'], ['record', 'Monthly record'], ['student', 'Student record']] as [View, string][]).map(([v, l]) => (
                <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)}
                  className={`h-10 px-4 rounded-full text-[14px] font-semibold whitespace-nowrap ${view === v ? 'bg-ink text-white' : 'text-ink/70 hover:bg-white'}`}>{l}</button>
              ))}
            </div>
            <div className="mt-4">
              {view === 'mark' && <MarkDay month={month} days={days} date={monthOf(date) === month ? date : days[0]} setDate={setDate} onEditList={() => setEditList(true)} />}
              {view === 'record' && <MonthRecord month={month} days={days} onDay={(k) => { setDate(k); setView('mark') }} onStudent={(id) => { setStudentId(id); setView('student') }} onEditList={() => setEditList(true)} />}
              {view === 'student' && <StudentRecord studentId={studentId} setStudentId={setStudentId} />}
            </div>
          </>
        )}
      </div>

      <Sheet open={editList} onClose={() => setEditList(false)} title={`${monthName(month)} list`} full>
        <RosterEditor key={month + String(editList)} month={month} compact onSaved={() => setTimeout(() => setEditList(false), 600)} />
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------ mark one day */

function MarkDay({ month, days, date, setDate, onEditList }: { month: string; days: string[]; date: string; setDate: (k: string) => void; onEditList: () => void }) {
  const d = useData()
  const ma = monthAtt(d, month)
  const [q, setQ] = useState('')
  const strip = useRef<HTMLDivElement>(null)
  const today = todayKey()
  useEffect(() => { strip.current?.querySelector<HTMLElement>(`[data-day="${date}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [date])

  const students = ma.roster.map((id) => d.students.find((s) => s.id === id)).filter((s) => !!s).sort((a, b) => a!.name.localeCompare(b!.name)) as NonNullable<ReturnType<typeof d.students.find>>[]
  const shown = students.filter((s) => (s.name + ' ' + levelName(d, s.levelId)).toLowerCase().includes(q.toLowerCase()))
  const t = dayTotals(ma, date)
  const set = (id: string, patch: { s?: AttStatus | ''; m?: Mode }) => {
    const c = cellOf(ma, date, id)
    actions.setCell(month, date, id, { s: (patch.s ?? c.s) || undefined, m: patch.m ?? c.m })
  }
  const all = (s: AttStatus | null) => actions.setDay(month, date, Object.fromEntries(ma.roster.map((id) => [id, s ? { s, m: cellOf(ma, date, id).m } : null])))

  return (
    <div className="max-w-4xl">
      <div ref={strip} className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
        {days.map((k) => {
          const dt = dayTotals(ma, k)
          const marked = ma.roster.length - dt.none
          const dot = marked === 0 ? '' : dt.N === ma.roster.length ? 'bg-ink/40' : marked === ma.roster.length ? 'bg-goodtext' : 'bg-warntext'
          const sel = k === date
          return (
            <button key={k} data-day={k} onClick={() => setDate(k)}
              className={`snap-center shrink-0 w-[52px] rounded-2xl py-2 flex flex-col items-center gap-0.5 ${sel ? 'bg-ink text-white' : k === today ? 'bg-lime' : 'bg-mist hover:bg-mist/70'}`}>
              <span className="text-[10px] opacity-70">{weekday(k)}</span>
              <span className="text-[15px] font-semibold">{Number(k.slice(8))}</span>
              <span className={`w-1.5 h-1.5 rounded-full ${dot || 'bg-transparent'}`} />
            </button>
          )
        })}
      </div>

      <div className="mt-3 rounded-[28px] border border-ink/10 bg-white p-4 md:p-6 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">{fmtDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <p className="text-[13px] text-ink/60">{students.length} student{students.length === 1 ? '' : 's'} on the {monthName(month)} list</p>
          </div>
          {date !== today && monthOf(today) === month && <button onClick={() => setDate(today)} className="text-sm font-semibold underline underline-offset-4">Go to today</button>}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4 text-center">
          <div className="bg-good text-goodtext rounded-2xl py-2.5"><p className="text-2xl font-bold">{t.P}</p><p className="text-[12px] font-medium">Present · {t.off} off / {t.on} on</p></div>
          <div className="bg-bad text-badtext rounded-2xl py-2.5"><p className="text-2xl font-bold">{t.A}</p><p className="text-[12px] font-medium">Absent</p></div>
          <div className="bg-mist text-ink/70 rounded-2xl py-2.5"><p className="text-2xl font-bold">{t.N}</p><p className="text-[12px] font-medium">No class</p></div>
          <div className="bg-warn text-warntext rounded-2xl py-2.5"><p className="text-2xl font-bold">{t.none}</p><p className="text-[12px] font-medium">Not marked</p></div>
        </div>

        {isAutoNoClass(ma, date) && (
          <p className="mb-4 rounded-2xl bg-mist px-4 py-3 text-[14px] text-ink/75">Nothing was marked on this day, so it counts as <b>No class</b> for everyone. If there was a class, mark the students below.</p>
        )}
        <div className="flex flex-wrap gap-2 mb-4">
          <Btn full={false} variant="lime" onClick={() => all('P')}>Everyone present</Btn>
          <Btn full={false} variant="ghost" onClick={() => all('N')}>No class today</Btn>
          <Btn full={false} variant="ghost" onClick={() => all(null)}>Clear day</Btn>
        </div>
        {students.length > 6 && <div className="mb-3"><SearchBar value={q} onChange={setQ} placeholder="Search student" /></div>}

        <div className="hidden md:grid grid-cols-[minmax(0,1fr)_150px_300px] gap-3 px-3 mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink/45">
          <span>Student</span><span>Mode</span><span>Status</span>
        </div>
        <div className="grid gap-2">
          {shown.map((s) => {
            const c = cellOf(ma, date, s.id)
            return (
              <div key={s.id} className={`rounded-2xl p-3 grid gap-2 md:grid-cols-[minmax(0,1fr)_150px_300px] md:items-center ${c.s === 'P' ? 'bg-good/50' : c.s === 'A' ? 'bg-bad/40' : 'bg-mist'}`}>
                <div className="min-w-0"><p className="font-semibold truncate">{s.name}</p><p className="text-[12.5px] text-ink/55 truncate">{levelName(d, s.levelId)}</p></div>
                <div className="grid grid-cols-[120px_1fr] md:block gap-2 items-center">
                  <Select label={`${s.name} mode`} value={c.m} onChange={(v) => set(s.id, { m: v as Mode })} options={MODE_OPTS} />
                  <div className="md:hidden" />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {STATUS.map((o) => (
                    <button key={o.s} onClick={() => set(s.id, { s: c.s === o.s && !c.auto ? '' : o.s })} aria-pressed={c.s === o.s} title={c.auto && o.s === 'N' ? 'No class (nothing was marked this day)' : o.label}
                      className={`h-11 rounded-full text-[13.5px] font-semibold ${c.s === o.s ? (c.auto ? 'bg-ink/15 text-ink/70' : o.on) : 'bg-white text-ink/70 border border-ink/10 hover:bg-white/70'}`}>{o.label}</button>
                  ))}
                </div>
              </div>
            )
          })}
          {shown.length === 0 && <Empty title="No match" hint="Try another search." />}
        </div>
        <p className="text-[13px] text-ink/55 mt-3">Tap to mark, tap again to undo. Everything saves by itself. "No class" days don't count as absent.</p>
        <div className="mt-3"><Btn variant="ghost" full={false} onClick={onEditList}>Change {monthName(month)} list</Btn></div>
      </div>
    </div>
  )
}

/* ------------------------------------------------ month grid */

function MonthRecord({ month, days, onDay, onStudent, onEditList }: {
  month: string; days: string[]; onDay: (k: string) => void; onStudent: (id: string) => void; onEditList: () => void
}) {
  const d = useData()
  const ma = monthAtt(d, month)
  const [send, setSend] = useState(false)
  const students = ma.roster.map((id) => d.students.find((s) => s.id === id)).filter((s) => !!s).sort((a, b) => a!.name.localeCompare(b!.name)) as NonNullable<ReturnType<typeof d.students.find>>[]
  const rows = students.map((s) => {
    const cells: Record<string, { s: AttStatus | ''; m: Mode }> = {}
    days.forEach((k) => { cells[k] = cellOf(ma, k, s.id) })
    return { s, cells, totals: studentTotals(ma, s.id, month) }
  })
  const file = () => makePdf(renderRegister({
    tuition: d.tuitionName, month, color: d.pdf.color,
    rows: rows.map((r) => ({ name: r.s.name, level: levelName(d, r.s.levelId), cells: r.cells, totals: r.totals })),
  }), `attendance-${month}`, true)
  const letter = (c: { s: AttStatus | ''; m: Mode }) => (!c.s ? '' : c.s === 'P' ? (c.m === 'on' ? 'O' : 'P') : c.s === 'N' ? 'N' : 'A')

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Btn full={false} onClick={() => setSend(true)}>Send / download register PDF</Btn>
        <Btn full={false} variant="ghost" onClick={onEditList}>Change list</Btn>
      </div>
      <div className="flex flex-wrap gap-3 text-[12.5px] text-ink/70 mb-3">
        {[['P', 'Present (offline)'], ['O', 'Present (online)'], ['A', 'Absent'], ['N', 'No class']].map(([k, l]) => (
          <span key={k} className="inline-flex items-center gap-1.5"><span className={`w-6 h-6 rounded-md grid place-items-center font-bold text-[11px] ${CELL[k]}`}>{k === 'N' ? '–' : k}</span>{l}</span>
        ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white">
        <table className="text-[12.5px] border-collapse min-w-full">
          <thead>
            <tr className="bg-mist">
              <th className="sticky left-0 z-10 bg-mist text-left px-3 py-2 font-semibold min-w-[150px]">Student</th>
              {['Present', 'Absent', 'No class', 'Online', 'Offline', '%'].map((h) => <th key={h} className="px-2 py-2 font-semibold text-center whitespace-nowrap bg-lav-soft/60">{h}</th>)}
              {days.map((k) => (
                <th key={k} className="px-0.5 py-1 font-semibold text-center min-w-[28px]">
                  <button onClick={() => onDay(k)} className="w-full hover:underline" title={`Mark ${fmtDate(k)}`}>
                    <span className="block text-[12px]">{Number(k.slice(8))}</span><span className="block text-[9.5px] text-ink/50 font-medium">{weekday(k).slice(0, 2)}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.s.id} className="border-t border-ink/5">
                <td className="sticky left-0 z-10 bg-white px-3 py-1.5">
                  <button onClick={() => onStudent(r.s.id)} className="text-left font-semibold hover:underline truncate max-w-[160px] block">{r.s.name}</button>
                </td>
                <td className="px-2 text-center bg-lav-soft/30 font-semibold text-goodtext">{r.totals.P}</td>
                <td className="px-2 text-center bg-lav-soft/30 font-semibold text-badtext">{r.totals.A}</td>
                <td className="px-2 text-center bg-lav-soft/30">{r.totals.N}</td>
                <td className="px-2 text-center bg-lav-soft/30">{r.totals.on}</td>
                <td className="px-2 text-center bg-lav-soft/30">{r.totals.off}</td>
                <td className="px-2 text-center bg-lav-soft/30 font-bold">{r.totals.P + r.totals.A ? `${r.totals.pct}%` : '—'}</td>
                {days.map((k) => {
                  const l = letter(r.cells[k])
                  return <td key={k} className="p-0.5 text-center">{l && <span className={`mx-auto w-6 h-6 rounded-md grid place-items-center font-bold text-[11px] ${CELL[l]}`}>{l === 'N' ? '–' : l}</span>}</td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[13px] text-ink/55 mt-2">Tap a date to mark that day. Tap a name to see that student's full record.</p>

      <Sheet open={send} onClose={() => setSend(false)} title={`Register · ${monthName(month)}`}>
        <SendPdf file={file} message={`*${d.tuitionName}* — Attendance register for ${monthName(month)}. Please find the PDF attached.`} />
      </Sheet>
    </div>
  )
}

/* ------------------------------------------------ one student's history */

function StudentRecord({ studentId, setStudentId }: { studentId: string; setStudentId: (id: string) => void }) {
  const d = useData()
  const months = recordedMonths(d)
  const ids = [...new Set(months.flatMap((m) => d.att[m].roster))]
  const opts = ids.map((id) => d.students.find((s) => s.id === id)).filter((s) => !!s)
    .sort((a, b) => a!.name.localeCompare(b!.name)).map((s) => ({ value: s!.id, label: s!.name, sub: levelName(d, s!.levelId) }))
  const id = studentId && ids.includes(studentId) ? studentId : ''
  const [open, setOpen] = useState<string>('')
  const mine = months.filter((m) => d.att[m].roster.includes(id))
  const sum = useMemo(() => mine.reduce((t, m) => {
    const x = studentTotals(d.att[m], id, m)
    return { P: t.P + x.P, A: t.A + x.A, N: t.N + x.N, on: t.on + x.on, off: t.off + x.off }
  }, { P: 0, A: 0, N: 0, on: 0, off: 0 }), [mine, d.att, id])
  const pct = sum.P + sum.A ? Math.round((sum.P / (sum.P + sum.A)) * 100) : 0

  return (
    <div className="max-w-3xl">
      <div className="max-w-sm"><Select label="Student" value={id} onChange={(v) => { setStudentId(v); setOpen('') }} options={opts} placeholder="Choose a student" /></div>
      {!id ? <Empty title="Choose a student" hint="See their attendance for every month." /> : (
        <>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 my-4 text-center">
            {[['Present', sum.P, 'bg-good text-goodtext'], ['Absent', sum.A, 'bg-bad text-badtext'], ['No class', sum.N, 'bg-mist'], ['Online', sum.on, 'bg-[#dbe8ff] text-[#1d4ed8]'], ['Offline', sum.off, 'bg-lime-soft'], ['Attendance', `${pct}%`, 'bg-ink text-white']].map(([l, n, c]) => (
              <div key={l as string} className={`${c} rounded-2xl py-2.5`}><p className="text-xl font-bold">{n}</p><p className="text-[12px] font-medium">{l}</p></div>
            ))}
          </div>
          <div className="space-y-2">
            {mine.map((m) => {
              const ma = d.att[m], t = studentTotals(ma, id, m)
              const isOpen = open === m
              return (
                <div key={m} className="rounded-2xl border border-ink/10 bg-white">
                  <button onClick={() => setOpen(isOpen ? '' : m)} className="w-full flex items-center justify-between gap-3 p-4 text-left" aria-expanded={isOpen}>
                    <span><span className="block font-semibold">{monthName(m)}</span><span className="block text-[13px] text-ink/60">{t.P} present · {t.A} absent · {t.N} no class · {t.on} online</span></span>
                    <span className="font-bold text-[18px]">{t.P + t.A ? `${t.pct}%` : '—'}</span>
                  </button>
                  {isOpen && (
                    <ul className="px-4 pb-4 grid gap-1.5">
                      {daysOfMonth(m).map((k) => ({ k, c: cellOf(ma, k, id) })).filter((x) => x.c.s).map(({ k, c }) => (
                        <li key={k} className="flex items-center justify-between rounded-xl bg-mist px-3 py-2 text-[14px]">
                          <span>{fmtDate(k)}</span>
                          <span className="font-semibold">{c.s === 'P' ? `Present · ${c.m === 'on' ? 'Online' : 'Offline'}` : c.s === 'A' ? 'Absent' : 'No class'}</span>
                        </li>
                      ))}
                      {Object.values(ma.days).every((day) => !day[id]?.s) && <li className="text-[13px] text-ink/55">Nothing marked yet this month.</li>}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
