import { useRef, useState } from 'react'
import { actions, levelName, useData } from '../store'
import { changePasskey, getPasskey } from '../admin/access'
import type { Level, RType, Slot, Student } from '../types'
import { AddBtn, Btn, Chip, Empty, Field, Header, Icon, RoundBtn, SearchBar, Select, Sheet, confirmDo, inputCls } from '../components/ui'
import { fmtRange, uid } from '../util'

/* ---------- Students ---------- */
function TrashBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} title={label}
      className="shrink-0 w-10 h-10 rounded-xl grid place-items-center text-badtext hover:bg-bad active:bg-bad transition-colors">
      <span className="w-5 h-5">{Icon.trash}</span>
    </button>
  )
}

const removeLevel = (students: number, l: Level) =>
  confirmDo(
    students > 0
      ? `Delete "${l.name}"? ${students} student${students === 1 ? ' uses' : 's use'} it and will have no level until you choose a new one.`
      : `Delete "${l.name}"?`,
    () => actions.deleteLevel(l.id),
  )

export function Students() {
  const d = useData()
  const [q, setQ] = useState('')
  const [lvl, setLvl] = useState('')
  const [edit, setEdit] = useState<Student | null>(null)
  const blank = (): Student => ({ id: uid(), name: '', phone: '', parentPhone: '', levelId: d.levels[0]?.id ?? '', active: true, notes: '' })

  const list = d.students
    .filter((s) => (!lvl || s.levelId === lvl) && (s.name + s.phone).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div>
      <Header title="Students" hint="Everyone who comes to your classes. Add, edit or call them here." />
      <AddBtn label="Add student" onClick={() => setEdit(blank())} />
      <div className="px-5 grid gap-3 md:grid-cols-[1fr_260px]">
        <SearchBar value={q} onChange={setQ} placeholder="Search name or phone" />
        <Select label="Level" value={lvl} onChange={setLvl}
          options={[{ value: '', label: 'All levels' }, ...d.levels.map((l) => ({ value: l.id, label: l.name, group: l.group }))]} />
      </div>
      <div className="px-5 mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3 md:gap-3">
        {list.length === 0 && <div className="md:col-span-2 xl:col-span-3"><Empty title="No students yet" hint="Use Add student to add your first one." /></div>}
        {list.map((s) => (
          <div key={s.id} className={`rounded-3xl p-4 flex items-center gap-3 ${s.active ? 'bg-mist' : 'bg-mist/50 opacity-60'}`}>
            <button className="flex-1 text-left" onClick={() => setEdit(s)}>
              <p className="font-semibold">{s.name}</p>
              <p className="text-[12.5px] text-ink/60">{levelName(d, s.levelId)}{s.phone && ` · ${s.phone}`}{!s.active && ' · inactive'}</p>
            </button>
            {s.phone && (
              <a href={`tel:${s.phone}`} aria-label={`Call ${s.name}`} className="w-10 h-10 rounded-full bg-white grid place-items-center">
                <span className="w-5 h-5">{Icon.phone}</span>
              </a>
            )}
          </div>
        ))}
      </div>
      <StudentSheet student={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

function StudentSheet({ student, onClose }: { student: Student | null; onClose: () => void }) {
  const d = useData()
  const [draft, setDraft] = useState<Student | null>(null)
  const [lastId, setLastId] = useState('')
  if (student && student.id !== lastId) { setLastId(student.id); setDraft(student) }
  if (!student && lastId) { setLastId(''); setDraft(null) }
  if (!student || !draft) return null
  const set = (p: Partial<Student>) => setDraft({ ...draft, ...p })
  const exists = d.students.some((s) => s.id === draft.id)
  const grouped = [...new Set(d.levels.map((l) => l.group))]
  return (
    <Sheet open title={exists ? 'Edit student' : 'New student'} onClose={onClose}>
      <Field label="Name"><input className={inputCls} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Student name" autoFocus /></Field>
      <Field label="Exam level">
        <Select label="Exam level" value={draft.levelId} onChange={(v) => set({ levelId: v })}
          options={d.levels.map((l) => ({ value: l.id, label: l.name, group: l.group }))} />
      </Field>
      <Field label="Phone"><input className={inputCls} inputMode="tel" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="Student phone / WhatsApp" /></Field>
      <Field label="Parent WhatsApp / phone (optional)"><input className={inputCls} inputMode="tel" value={draft.parentPhone} onChange={(e) => set({ parentPhone: e.target.value })} placeholder="Parent phone number" /></Field>
      <div className="space-y-2">
        <Btn disabled={!draft.name.trim()} onClick={() => { actions.saveStudent({ ...draft, name: draft.name.trim() }); onClose() }}>Save student</Btn>
        {exists && <Btn variant="danger" onClick={() => confirmDo(`Delete ${draft.name}? This also removes them from classes.`, () => { actions.deleteStudent(draft.id); onClose() })}>Delete</Btn>}
      </div>
    </Sheet>
  )
}

/* ---------- Levels ---------- */
export function Levels() {
  const d = useData()
  const [edit, setEdit] = useState<Level | null>(null)
  const groups = [...new Set(d.levels.map((l) => l.group))]
  return (
    <div>
      <Header title="Exam levels" hint="The levels you can choose for each student." />
      <AddBtn label="Add level" onClick={() => setEdit({ id: uid(), name: '', group: groups[0] ?? 'Other' })} />
      <div className="px-5 space-y-5">
        {groups.map((g) => (
          <div key={g}>
            <p className="text-[12px] font-semibold uppercase tracking-wide text-ink/50 mb-2">{g}</p>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {d.levels.filter((l) => l.group === g).map((l) => (
                <div key={l.id} className="flex items-center bg-mist rounded-2xl pl-4 pr-1.5 h-12">
                  <button onClick={() => setEdit(l)} aria-label={`Edit ${l.name}`} className="flex-1 min-w-0 h-full text-left flex items-center justify-between gap-2">
                    <span className="font-medium truncate">{l.name}</span>
                    <span className="text-xs text-ink/50 shrink-0">{d.students.filter((s) => s.levelId === l.id).length} students</span>
                  </button>
                  <TrashBtn label={`Delete ${l.name}`} onClick={() => removeLevel(d.students.filter((s) => s.levelId === l.id).length, l)} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {edit && <LevelSheet level={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
function LevelSheet({ level, onClose }: { level: Level; onClose: () => void }) {
  const d = useData()
  const [draft, setDraft] = useState(level)
  const exists = d.levels.some((l) => l.id === level.id)
  const inUse = d.students.filter((s) => s.levelId === level.id).length
  return (
    <Sheet open title={exists ? 'Edit level' : 'New level'} onClose={onClose}>
      <Field label="Level name"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus /></Field>
      <Field label="Group"><input list="groups" className={inputCls} value={draft.group} onChange={(e) => setDraft({ ...draft, group: e.target.value })} />
        <datalist id="groups">{[...new Set(d.levels.map((l) => l.group))].map((g) => <option key={g} value={g} />)}</datalist>
      </Field>
      <div className="space-y-2">
        <Btn disabled={!draft.name.trim() || !draft.group.trim()} onClick={() => { actions.saveLevel({ ...draft, name: draft.name.trim(), group: draft.group.trim() }); onClose() }}>Save level</Btn>
        {exists && <Btn variant="danger" onClick={() => { removeLevel(inUse, level); onClose() }}>Delete level</Btn>}
      </div>
    </Sheet>
  )
}

/* ---------- Slots ---------- */
export function Slots() {
  const d = useData()
  const [edit, setEdit] = useState<Slot | null>(null)
  return (
    <div>
      <Header title="Time slots" hint="Your usual class timings. They appear when you plan a class." />
      <AddBtn label="Add slot" onClick={() => setEdit({ id: uid(), label: '', start: '17:00', end: '18:00' })} />
      <div className="px-5 grid gap-2 md:grid-cols-2 xl:grid-cols-3 md:gap-3">
        {d.slots.length === 0 && <Empty title="No slots" hint="Add the timings you usually teach." />}
        {[...d.slots].sort((a, b) => a.start.localeCompare(b.start)).map((s) => (
          <div key={s.id} className="flex items-center bg-mist rounded-2xl pl-4 pr-1.5 py-1.5">
            <button onClick={() => setEdit(s)} aria-label={`Edit ${s.label || fmtRange(s.start, s.end)}`} className="flex-1 min-w-0 text-left py-1.5">
              <p className="font-semibold truncate">{s.label || fmtRange(s.start, s.end)}</p>
              <p className="text-[13px] text-ink/60">{fmtRange(s.start, s.end)}</p>
            </button>
            <TrashBtn label={`Delete ${s.label || fmtRange(s.start, s.end)}`}
              onClick={() => confirmDo('Delete this time slot? Classes already planned keep their times.', () => actions.deleteSlot(s.id))} />
          </div>
        ))}
      </div>
      {edit && <SlotSheet slot={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
function SlotSheet({ slot, onClose }: { slot: Slot; onClose: () => void }) {
  const d = useData()
  const [draft, setDraft] = useState(slot)
  const exists = d.slots.some((s) => s.id === slot.id)
  return (
    <Sheet open title={exists ? 'Edit slot' : 'New slot'} onClose={onClose}>
      <Field label="Name (optional)"><input className={inputCls} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} placeholder="e.g. Morning batch" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start"><input type="time" className={inputCls} value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} /></Field>
        <Field label="End"><input type="time" className={inputCls} value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} /></Field>
      </div>
      <div className="space-y-2">
        <Btn disabled={!draft.start || !draft.end || draft.end <= draft.start} onClick={() => { actions.saveSlot(draft); onClose() }}>Save slot</Btn>
        {draft.end <= draft.start && <p className="text-xs text-red-600 text-center">End time must be after start time</p>}
        {exists && <Btn variant="danger" onClick={() => confirmDo('Delete this slot? Existing classes keep their times.', () => { actions.deleteSlot(slot.id); onClose() })}>Delete</Btn>}
      </div>
    </Sheet>
  )
}

/* ---------- Reminder types ---------- */
const PALETTE = ['#a79fd6', '#cfdc7b', '#e0a35c', '#7fb77e', '#e57373', '#5aa9e6', '#f2c94c', '#6b7280', '#1f1f1f']
export function Types() {
  const d = useData()
  const [edit, setEdit] = useState<RType | null>(null)
  return (
    <div>
      <Header title="Reminder colours" hint="Each reminder type gets its own colour dot on the calendar." />
      <AddBtn label="Add type" onClick={() => setEdit({ id: uid(), name: '', color: PALETTE[0] })} />
      <div className="px-5 grid gap-2 md:grid-cols-2 xl:grid-cols-3 md:gap-3">
        {d.rtypes.map((t) => (
          <div key={t.id} className="flex items-center bg-mist rounded-2xl pl-4 pr-1.5 h-14">
            <button onClick={() => setEdit(t)} aria-label={`Edit ${t.name}`} className="flex-1 min-w-0 h-full flex items-center gap-3 text-left">
              <span className="w-5 h-5 rounded-full shrink-0" style={{ background: t.color }} />
              <span className="font-medium flex-1 truncate">{t.name}</span>
              <span className="text-xs text-ink/50 shrink-0">{d.reminders.filter((r) => r.typeId === t.id).length} reminders</span>
            </button>
            <TrashBtn label={`Delete ${t.name}`}
              onClick={() => {
                const n = d.reminders.filter((r) => r.typeId === t.id).length
                confirmDo(n > 0 ? `Delete "${t.name}"? ${n} reminder${n === 1 ? ' uses' : 's use'} it and will show as grey "Other".` : `Delete "${t.name}"?`, () => actions.deleteType(t.id))
              }} />
          </div>
        ))}
      </div>
      {edit && <TypeSheet type={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
function TypeSheet({ type, onClose }: { type: RType; onClose: () => void }) {
  const d = useData()
  const [draft, setDraft] = useState(type)
  const exists = d.rtypes.some((t) => t.id === type.id)
  const used = d.reminders.filter((r) => r.typeId === type.id).length
  return (
    <Sheet open title={exists ? 'Edit type' : 'New type'} onClose={onClose}>
      <Field label="Name"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} autoFocus /></Field>
      <Field label="Dot colour">
        <div className="flex flex-wrap gap-3 items-center">
          {PALETTE.map((c) => (
            <button key={c} aria-label={`Colour ${c}`} onClick={() => setDraft({ ...draft, color: c })}
              className={`w-10 h-10 rounded-full ${draft.color === c ? 'ring-2 ring-offset-2 ring-ink' : ''}`} style={{ background: c }} />
          ))}
          <input type="color" aria-label="Custom colour" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} className="w-10 h-10 rounded-full border-0 bg-transparent" />
        </div>
      </Field>
      <div className="space-y-2">
        <Btn disabled={!draft.name.trim()} onClick={() => { actions.saveType({ ...draft, name: draft.name.trim() }); onClose() }}>Save type</Btn>
        {exists && <Btn variant="danger" onClick={() => confirmDo(used > 0 ? `Delete "${type.name}"? ${used} reminder${used === 1 ? ' uses' : 's use'} it and will show as grey "Other".` : `Delete "${type.name}"?`, () => { actions.deleteType(type.id); onClose() })}>Delete colour</Btn>}
      </div>
    </Sheet>
  )
}

/* ---------- General ---------- */
export function General() {
  const d = useData()
  const [name, setName] = useState(d.tuitionName)
  const [msg, setMsg] = useState('')
  const [passOpen, setPassOpen] = useState(false)
  return (
    <div>
      <Header title="Passkey & name" hint="Change your passkey, or the name shown on the PDF sheets." />
      <div className="px-5 max-w-xl">
        <Field label="Institute name (shown on PDF sheets)">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && actions.setTuitionName(name.trim())} />
        </Field>
        <p className="text-[15px] font-semibold mt-6 mb-1">Passkey</p>
        <p className="text-sm text-ink/60 mb-3">The passkey opens this admin page. Use 4 to 10 digits and keep it private.</p>
        <Btn variant="ghost" onClick={() => setPassOpen(true)}>Change passkey</Btn>
        {msg && <p className="mt-3 text-sm font-medium text-goodtext">{msg}</p>}
        <PasskeySheet open={passOpen} onClose={() => setPassOpen(false)} onDone={() => setMsg('Passkey changed.')} />
      </div>
    </div>
  )
}

function PasskeySheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 10)
  const reset = () => { setCur(''); setNext(''); setAgain(''); setErr('') }
  const close = () => { reset(); onClose() }
  const save = async () => {
    setErr('')
    if (cur !== getPasskey()) { setErr('Your current passkey is not right.'); return }
    if (!/^[0-9]{4,10}$/.test(next)) { setErr('The new passkey must be 4 to 10 digits.'); return }
    if (next !== again) { setErr('The two new passkeys do not match.'); return }
    setBusy(true)
    const r = await changePasskey(cur, next)
    setBusy(false)
    if (r === 'ok') { reset(); onClose(); onDone() }
    else setErr(r === 'wrong' ? 'Your current passkey is not right.' : 'Could not change it. Check your internet and try again.')
  }
  const f = (label: string, v: string, set: (s: string) => void) => (
    <Field label={label}><input type="password" inputMode="numeric" autoComplete="off" className={inputCls} value={v} onChange={(e) => set(digits(e.target.value))} /></Field>
  )
  return (
    <Sheet open={open} onClose={close} title="Change passkey">
      {f('Current passkey', cur, setCur)}
      {f('New passkey', next, setNext)}
      {f('New passkey again', again, setAgain)}
      {err && <p className="text-sm text-red-600 font-medium mb-3" role="alert">{err}</p>}
      <Btn disabled={busy || !cur || !next || !again} onClick={save}>{busy ? 'Saving…' : 'Save new passkey'}</Btn>
    </Sheet>
  )
}
