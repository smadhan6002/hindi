import { useMemo, useState } from 'react'
import { actions, levelName, useData } from '../store'
import type { Reminder } from '../types'
import { AddBtn, Btn, Empty, Field, Header, Icon, Select, Sheet, confirmDo, inputCls } from '../components/ui'
import { dateKey, daysUntil, fmtDate, fmtRange, fmtTime, monthLabel, todayKey, uid } from '../util'

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function Calendar() {
  const d = useData()
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [sel, setSel] = useState(todayKey())
  const [edit, setEdit] = useState<Reminder | null>(null)
  const today = todayKey()

  const cells = useMemo(() => {
    const first = new Date(ym.y, ym.m, 1).getDay()
    const n = new Date(ym.y, ym.m + 1, 0).getDate()
    return [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => dateKey(new Date(ym.y, ym.m, i + 1)))] as (string | null)[]
  }, [ym])

  const color = (typeId: string) => d.rtypes.find((t) => t.id === typeId)?.color ?? '#6b7280'
  const typeName = (typeId: string) => d.rtypes.find((t) => t.id === typeId)?.name ?? 'Other'
  const dots = (k: string) => {
    const cs = [...new Set(d.reminders.filter((r) => r.date === k).map((r) => color(r.typeId)))].slice(0, 3)
    return { cs, cls: d.sessions.some((s) => s.date === k) }
  }
  const dayReminders = d.reminders.filter((r) => r.date === sel).sort((a, b) => a.time.localeCompare(b.time))
  const daySessions = d.sessions.filter((s) => s.date === sel).sort((a, b) => a.start.localeCompare(b.start))
  const examIds = d.rtypes.filter((t) => t.name.toLowerCase().includes('exam')).map((t) => t.id)
  const upcoming = d.reminders.filter((r) => examIds.includes(r.typeId) && r.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)
  const shift = (n: number) => { const x = new Date(ym.y, ym.m + n, 1); setYm({ y: x.getFullYear(), m: x.getMonth() }) }
  const newReminder = (): Reminder => ({ id: uid(), date: sel, time: '09:00', title: '', typeId: d.rtypes[0]?.id ?? '', studentId: '', notify: 'none' })

  return (
    <div>
      <Header title="Calendar" hint="See classes and exams by date. Pick a day to add a reminder." />
      <AddBtn label="Add reminder" onClick={() => setEdit(newReminder())} />
      <div className="px-5">
        {upcoming.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 md:mx-0 md:px-0 md:flex-wrap md:overflow-visible mb-4">
            {upcoming.map((r) => {
              const st = d.students.find((s) => s.id === r.studentId)
              const n = daysUntil(r.date)
              return (
                <button key={r.id} onClick={() => { setSel(r.date); const x = new Date(r.date); setYm({ y: x.getFullYear(), m: x.getMonth() }) }}
                  className="shrink-0 bg-lav rounded-3xl text-white px-4 py-3 text-left min-w-[170px]">
                  <p className="text-[11px] opacity-80">{n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`}</p>
                  <p className="font-semibold leading-tight">{r.title}</p>
                  {st && <p className="text-[12px] opacity-80 mt-0.5">{st.name}</p>}
                </button>
              )
            })}
          </div>
        )}

        <div className="md:grid md:grid-cols-[minmax(0,1fr)_340px] md:gap-8 md:items-start">
        <div>
        <div className="flex items-center justify-between mb-3">
          <button aria-label="Previous month" onClick={() => shift(-1)} className="w-10 h-10 rounded-full bg-mist grid place-items-center"><span className="w-4 h-4">{Icon.left}</span></button>
          <p className="font-semibold text-[17px]">{monthLabel(ym.y, ym.m)}</p>
          <button aria-label="Next month" onClick={() => shift(1)} className="w-10 h-10 rounded-full bg-mist grid place-items-center"><span className="w-4 h-4">{Icon.right}</span></button>
        </div>
        <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center">
          {DOW.map((x, i) => <span key={i} className="text-[11px] font-semibold text-ink/40 pb-1">{x}</span>)}
          {cells.map((k, i) => {
            if (!k) return <span key={i} />
            const { cs, cls } = dots(k)
            const isSel = k === sel
            return (
              <button key={k} onClick={() => setSel(k)} aria-label={fmtDate(k)}
                className={`h-[52px] md:h-[68px] rounded-2xl flex flex-col items-center justify-center gap-1 ${isSel ? 'bg-ink text-white' : k === today ? 'bg-lime' : 'bg-mist hover:bg-mist/70'}`}>
                <span className="text-[14px] font-semibold leading-none">{Number(k.slice(8))}</span>
                <span className="flex gap-[3px] h-1.5">
                  {cs.map((c, j) => <span key={j} className="w-1.5 h-1.5 rounded-full" style={{ background: c, outline: isSel ? '1px solid #fff' : undefined }} />)}
                  {cls && <span className={`w-1.5 h-1.5 rounded-sm ${isSel ? 'bg-white' : 'bg-ink'}`} />}
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-ink/45 mt-2">● coloured dots = reminders · ▪ = class planned</p>
        </div>

        <div className="mt-5 md:mt-0 md:sticky md:top-4 md:rounded-[26px] md:bg-mist/50 md:p-5">
          <div className="flex items-center justify-between mb-2">
            <p className="font-semibold">{fmtDate(sel)}</p>
          </div>
          {daySessions.length === 0 && dayReminders.length === 0 && <Empty title="Nothing on this day" hint="Add a reminder for this day." />}
          <div className="space-y-2">
            {daySessions.map((s) => (
              <div key={s.id} className="w-full text-left bg-ink text-white rounded-2xl px-4 py-3">
                <span className="block font-semibold">{s.title || 'Class'}</span><span className="text-[12px] opacity-70">{fmtRange(s.start, s.end)} · {s.studentIds.length} students</span>
              </div>
            ))}
            {dayReminders.map((r) => {
              const st = d.students.find((s) => s.id === r.studentId)
              return (
                <button key={r.id} onClick={() => setEdit(r)} className="w-full text-left bg-mist rounded-2xl px-4 py-3 flex items-center gap-3">
                  <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ background: color(r.typeId) }} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold truncate">{r.title}</span>
                    <span className="block text-[12px] text-ink/60 truncate">{typeName(r.typeId)} · {fmtTime(r.time)}{st && ` · ${st.name} (${levelName(d, st.levelId)})`}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
        </div>
      </div>
      {edit && <ReminderSheet r={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function ReminderSheet({ r, onClose }: { r: Reminder; onClose: () => void }) {
  const d = useData()
  const [draft, setDraft] = useState(r)
  const exists = d.reminders.some((x) => x.id === r.id)
  const set = (p: Partial<Reminder>) => setDraft({ ...draft, ...p })
  const save = () => {
    actions.saveReminder({ ...draft, title: draft.title.trim() })
    onClose()
  }
  return (
    <Sheet open title={exists ? 'Edit reminder' : 'New reminder'} onClose={onClose}>
      <Field label="Title"><input className={inputCls} value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Madhyama exam" autoFocus /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date"><input type="date" className={inputCls} value={draft.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label="Time"><input type="time" className={inputCls} value={draft.time} onChange={(e) => set({ time: e.target.value })} /></Field>
      </div>
      <Field label="Type (sets dot colour)">
        <div className="flex flex-wrap gap-2">
          {d.rtypes.map((t) => (
            <button key={t.id} onClick={() => set({ typeId: t.id })}
              className={`h-10 px-4 rounded-full text-[13px] font-semibold flex items-center gap-2 ${draft.typeId === t.id ? 'bg-ink text-white' : 'bg-mist'}`}>
              <span className="w-3 h-3 rounded-full" style={{ background: t.color }} />{t.name}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Student (optional)">
        <Select label="Student" value={draft.studentId} onChange={(v) => set({ studentId: v })} placeholder="— None —"
          options={[{ value: '', label: '— None —' }, ...[...d.students].sort((a, b) => a.name.localeCompare(b.name)).map((s) => ({ value: s.id, label: s.name, sub: levelName(d, s.levelId) }))]} />
      </Field>
      <div className="space-y-2">
        <Btn disabled={!draft.title.trim() || !draft.date || !draft.typeId} onClick={save}>Save reminder</Btn>
        {exists && <Btn variant="danger" onClick={() => confirmDo('Delete this reminder?', () => { actions.deleteReminder(r.id); onClose() })}>Delete</Btn>}
      </div>
    </Sheet>
  )
}
