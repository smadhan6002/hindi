import { useEffect, useMemo, useState } from 'react'
import { actions, levelName, useData } from '../store'
import type { Data, Mark, Session } from '../types'
import { Btn, Empty, Field, Header, Icon, Select, confirmDo, inputCls, useIsDesktop } from '../components/ui'
import { fmtDate, fmtRange, todayKey, uid } from '../util'
import DayPdf from '../components/DayPdf'
import { dayPages, dayRows, sentState, upcomingDates } from '../dayPdf'
import { logoLoaded } from '../sheet'

const CUSTOM = '__custom'

/** One line being edited: a student with their own time and category. */
interface Row { key: string; sessionId?: string; studentId: string; slotId: string; start: string; end: string; levelId: string; mark: Mark }

const slotOf = (d: Data, start: string, end: string) => d.slots.find((s) => s.start === start && s.end === end)?.id ?? CUSTOM

function blankRow(d: Data, prev?: Row): Row {
  const slot = d.slots[0]
  return {
    key: uid(), studentId: '', levelId: '', mark: '',
    slotId: prev?.slotId ?? slot?.id ?? CUSTOM,
    start: prev?.start ?? slot?.start ?? '17:00',
    end: prev?.end ?? slot?.end ?? '18:00',
  }
}

function loadRows(d: Data, date: string): Row[] {
  return dayRows(d, date).map((r) => ({
    key: uid(), sessionId: r.sessionId, studentId: r.studentId, levelId: r.levelId, mark: r.mark,
    start: r.start, end: r.end, slotId: slotOf(d, r.start, r.end),
  }))
}

/** What a list of rows means, ignoring the order they were typed in (to know if anything changed). */
const meaning = (rows: Row[]) =>
  JSON.stringify(rows.filter((r) => r.studentId).map((r) => [r.studentId, r.start, r.end, r.levelId]).sort())

function rowProblem(r: Row, rows: Row[]): string {
  if (!r.studentId) return 'Choose a student'
  if (!r.start || !r.end || r.end <= r.start) return 'End time must be after start time'
  if (rows.some((o) => o !== r && o.studentId === r.studentId && o.start === r.start && o.end === r.end)) return 'This student is already added at this time'
  return ''
}

/**
 * Plan the day: pick a date, then add each student with their own time and category.
 * Everything on that date goes into one class details PDF.
 */
export default function Sections({ initialDate, onDone, onEdit, onNew }: {
  initialDate: string; onDone: (date: string) => void; onEdit: (date: string) => void; onNew: () => void
}) {
  const d = useData()
  const desktop = useIsDesktop()
  const [date, setDate] = useState(initialDate)
  const [rows, setRows] = useState<Row[]>(() => { const r = loadRows(d, initialDate); return r.length ? r : [blankRow(d)] })
  const [savedDate, setSavedDate] = useState<string | null>(null)
  const [showPreview, setShowPreview] = useState(false)

  const savedRows = useMemo(() => loadRows(d, date), [d, date])
  const isExisting = savedRows.length > 0
  const dirty = meaning(rows) !== meaning(savedRows)
  const problems = rows.map((r) => rowProblem(r, rows))
  const firstProblem = problems.findIndex(Boolean)
  const canSave = dirty && firstProblem === -1 && (rows.length > 0 || isExisting)

  // live preview of the whole day's PDF
  const [pages, setPages] = useState<string[]>([])
  const [logoTick, setLogoTick] = useState(0)
  useEffect(() => { logoLoaded.then(() => setLogoTick((t) => t + 1)) }, [])
  useEffect(() => {
    const t = setTimeout(() => setPages(dayPages(d, date, rows)), 150)
    return () => clearTimeout(t)
  }, [d, date, rows, logoTick])

  const changeDate = (k: string) => {
    if (!k || k === date) return
    const go = () => { const r = loadRows(d, k); setDate(k); setRows(r.length ? r : [blankRow(d)]) }
    if (dirty) confirmDo('You have changes that are not saved. Leave them and open another date?', go)
    else go()
  }

  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const setStudent = (i: number, id: string) => {
    const r = rows[i]
    const oldLevel = d.students.find((s) => s.id === r.studentId)?.levelId
    const newLevel = d.students.find((s) => s.id === id)?.levelId ?? ''
    // fill the category from the student's own level unless it was changed by hand
    update(i, { studentId: id, mark: id === r.studentId ? r.mark : '', levelId: !r.levelId || r.levelId === oldLevel ? newLevel : r.levelId })
  }
  const setSlot = (i: number, id: string) => {
    const s = d.slots.find((x) => x.id === id)
    update(i, s ? { slotId: id, start: s.start, end: s.end } : { slotId: id })
  }
  const addRow = () => setRows((rs) => [...rs, blankRow(d, rs[rs.length - 1])])
  const removeRow = (i: number) => {
    const r = rows[i]
    const drop = () => setRows((rs) => rs.filter((_, j) => j !== i))
    if (r.mark) confirmDo('This student already has attendance marked. Remove them from this day?', drop)
    else drop()
  }

  const save = () => {
    const used = new Set<string>()
    const old = (id?: string) => (id ? d.sessions.find((s) => s.id === id) : undefined)
    rows.forEach((r) => {
      // an older class with several students keeps its id for the first row only
      const id = r.sessionId && !used.has(r.sessionId) ? r.sessionId : uid()
      used.add(id)
      const o = old(r.sessionId)
      const note = o?.notes?.[r.studentId]
      const s: Session = {
        id, date, start: r.start, end: r.end, title: '', studentIds: [r.studentId], levelId: r.levelId,
        marks: r.mark ? { [r.studentId]: r.mark } : {}, notes: note ? { [r.studentId]: note } : {}, done: o?.done ?? false,
      }
      actions.saveSession(s)
    })
    d.sessions.filter((s) => s.date === date && !used.has(s.id)).forEach((s) => actions.deleteSession(s.id))
    setSavedDate(date)
  }

  const studentOpts = useMemo(() =>
    d.students.filter((s) => s.active || rows.some((r) => r.studentId === s.id))
      .slice().sort((a, b) => a.name.localeCompare(b.name))
      .map((s) => ({ value: s.id, label: s.name, sub: levelName(d, s.levelId) })), [d, rows])
  const timeOpts = [
    ...d.slots.map((s) => ({ value: s.id, label: s.label || fmtRange(s.start, s.end), sub: s.label ? fmtRange(s.start, s.end) : undefined })),
    { value: CUSTOM, label: 'Custom time…', sub: 'enter your own' },
  ]
  const catOpts = d.levels.map((l) => ({ value: l.id, label: l.name, group: l.group }))

  const today = todayKey()
  const queue = upcomingDates(d, today)
  const waiting = queue.filter((k) => sentState(d, k) !== 'sent').length
  const previewOn = desktop || showPreview
  const filled = rows.filter((r) => r.studentId).length

  if (savedDate) return (
    <div className="pb-10">
      <Header title="Day saved" hint={`The class details PDF for ${fmtDate(savedDate)} is ready. Send it on WhatsApp now, or come back and add more students later.`} />
      <div className="px-5 max-w-2xl space-y-4">
        <DayPdf date={savedDate} onEdit={onEdit} startOpen />
        <div className="grid gap-2 sm:grid-cols-2">
          <Btn onClick={onNew}>Plan another day</Btn>
          <Btn variant="ghost" onClick={() => onDone(savedDate)}>Done</Btn>
        </div>
      </div>
    </div>
  )

  return (
    <div className="pb-4">
      <Header title="Class details PDF" hint="For online classes: pick a date, add each student with their time and category, and send one PDF for the day. This does not mark attendance." />
      {waiting > 0 && (
        <a href="#pdf-queue" className="mx-5 mb-4 flex items-center justify-between gap-3 rounded-2xl bg-warn px-4 py-3 text-warntext font-semibold text-[14px] max-w-xl">
          <span>{waiting} class details PDF{waiting === 1 ? '' : 's'} not sent yet</span><span className="underline underline-offset-4">See below ↓</span>
        </a>
      )}
      <div className="px-5 md:grid md:grid-cols-[minmax(0,1fr)_340px] md:gap-8 md:items-start">
        <div>
          <p className="text-[17px] font-semibold mb-3"><span className="inline-grid place-items-center w-7 h-7 rounded-full bg-ink text-white text-sm mr-2">1</span>Which day?</p>
          <div className="max-w-xs">
            <Field label="Date"><input type="date" className={inputCls} value={date} onChange={(e) => changeDate(e.target.value)} /></Field>
          </div>
          {isExisting && <p className="text-[13.5px] text-ink/65 -mt-1 mb-4">This day already has {savedRows.length} student{savedRows.length === 1 ? '' : 's'}. Add more, or change or remove them below.</p>}

          <p className="text-[17px] font-semibold mb-3 mt-2"><span className="inline-grid place-items-center w-7 h-7 rounded-full bg-ink text-white text-sm mr-2">2</span>Who, what time, which category?</p>

          {d.students.length === 0 ? (
            <Empty title="No students yet" hint="Choose Students in the menu to add them first." />
          ) : (
            <>
              <div className="hidden lg:grid grid-cols-[28px_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_44px] gap-2 px-3 mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-ink/45">
                <span>No.</span><span>Student</span><span>Time</span><span>Category</span><span />
              </div>
              <ol className="space-y-2">
                {rows.map((r, i) => (
                  <li key={r.key} className={`rounded-2xl p-3 ${problems[i] && (r.studentId || i < rows.length - 1) ? 'bg-bad/40' : 'bg-mist/60'}`}>
                    <div className="grid gap-2 grid-cols-[28px_minmax(0,1fr)_44px] lg:grid-cols-[28px_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_44px] items-center">
                      <span className="text-[14px] font-bold text-ink/55 text-center lg:row-auto row-span-3">{i + 1}</span>
                      <div className="min-w-0"><Select label={`Student ${i + 1}`} value={r.studentId} onChange={(v) => setStudent(i, v)} options={studentOpts} placeholder="Choose student" /></div>
                      <button onClick={() => removeRow(i)} aria-label={`Remove row ${i + 1}`} className="w-11 h-11 rounded-full bg-white text-red-600 grid place-items-center lg:order-last"><span className="w-5 h-5">{Icon.close}</span></button>
                      <div className="min-w-0 col-start-2 lg:col-start-auto"><Select label={`Time ${i + 1}`} value={r.slotId} onChange={(v) => setSlot(i, v)} options={timeOpts} placeholder="Choose time" /></div>
                      <div className="min-w-0 col-start-2 lg:col-start-auto"><Select label={`Category ${i + 1}`} value={r.levelId} onChange={(v) => update(i, { levelId: v })} options={catOpts} placeholder="Choose category" /></div>
                    </div>
                    {r.slotId === CUSTOM && (
                      <div className="grid grid-cols-2 gap-2 mt-2 ml-[36px] max-w-sm">
                        <input type="time" aria-label={`Start time ${i + 1}`} className={inputCls} value={r.start} onChange={(e) => update(i, { start: e.target.value })} />
                        <input type="time" aria-label={`End time ${i + 1}`} className={inputCls} value={r.end} onChange={(e) => update(i, { end: e.target.value })} />
                      </div>
                    )}
                    {problems[i] && (r.studentId || i < rows.length - 1) && <p className="text-[13px] text-badtext font-medium mt-1.5 ml-[36px]">{problems[i]}</p>}
                  </li>
                ))}
              </ol>
              <button onClick={addRow} className="mt-3 w-full h-12 rounded-2xl border-2 border-dashed border-ink/25 hover:bg-mist font-semibold text-[15px]">+ Add student</button>
              <p className="text-[13px] text-ink/55 mt-2">The category fills in from the student's level. You can change it. A new row starts with the time of the row above.</p>
            </>
          )}
        </div>

        <div className="mt-6 md:mt-0 md:sticky md:top-4">
          <div className="mb-4 grid gap-2">
            <Btn disabled={!canSave} onClick={save}>{isExisting ? 'Save changes' : 'Save day'}</Btn>
            <p className="text-[13px] text-center" role="status">
              {!dirty ? <span className="text-ink/50">{isExisting ? 'No changes yet' : 'Add students to start'}</span>
                : firstProblem !== -1 ? <span className="text-badtext">Row {firstProblem + 1}: {problems[firstProblem]}</span>
                : <span className="text-warntext">Not saved yet · {filled} student{filled === 1 ? '' : 's'}</span>}
            </p>
            {dirty && isExisting && <Btn variant="ghost" onClick={() => setRows(savedRows.length ? savedRows : [blankRow(d)])}>Undo changes</Btn>}
          </div>
          <div className="rounded-[26px] bg-lav-soft p-4">
            <button className="w-full flex items-center justify-between md:cursor-default" onClick={() => setShowPreview((v) => !v)}>
              <span className="font-semibold text-left">PDF for {fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span className="text-sm text-ink/60">{pages.length} page{pages.length === 1 ? '' : 's'}<span className="md:hidden"> · {showPreview ? 'Hide' : 'Show'}</span></span>
            </button>
            {previewOn && (
              <div className="mt-3 space-y-3 md:max-h-[calc(100vh-330px)] md:overflow-y-auto">
                {pages.map((p, i) => <img key={i} src={p} alt={`Sheet page ${i + 1}`} className="w-full rounded-xl shadow" />)}
              </div>
            )}
            <p className="text-xs text-ink/55 mt-2">One PDF for the whole day, sorted by time. Press {isExisting ? 'Save changes' : 'Save day'}, then send it on WhatsApp.</p>
          </div>
        </div>
      </div>

      {queue.length > 0 && (
        <section id="pdf-queue" className="px-5 mt-10 scroll-mt-4">
          <h2 className="text-[20px] font-semibold tracking-tight">Class details PDFs</h2>
          <p className="text-[14px] text-ink/60 mt-0.5 mb-3">One PDF for each day. Tap a day to see its list, send it, or edit it.</p>
          <div className="grid gap-3 lg:grid-cols-2">
            {queue.map((k) => <DayPdf key={k} date={k} onEdit={onEdit} />)}
          </div>
        </section>
      )}
    </div>
  )
}
