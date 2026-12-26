import { useRef, useState } from 'react'
import { actions, levelName, useData } from '../store'
import { changePasskey, getPasskey } from '../admin/access'
import type { Level, RType, Slot, Student } from '../types'
import { AddBtn, Btn, Empty, Field, Header, Icon, SearchBar, Select, Sheet, confirmDo, inputCls } from '../components/ui'
import { fmtDate, fmtRange, todayKey, uid } from '../util'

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

type StatusFilter = 'all' | 'active' | 'inactive'

const phoneDigitsCount = (v: string) => v.replace(/\D/g, '').length
const isPhoneCharsValid = (v: string) => /^[+\d\s()-]+$/.test(v.trim())
const isValidDate = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  const [y, m, d] = v.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export function Students() {
  const d = useData()
  const [q, setQ] = useState('')
  const [lvl, setLvl] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [edit, setEdit] = useState<Student | null>(null)
  const [notice, setNotice] = useState('')
  const [err, setErr] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  const blank = (): Student => ({
    id: uid(),
    name: '',
    phone: '',
    parentPhone: '',
    levelId: d.levels[0]?.id ?? '',
    active: true,
    notes: '',
    address: '',
    joiningDate: todayKey(),
  })

  const totalCount = d.students.length
  const activeCount = d.students.filter((s) => s.active !== false).length
  const inactiveCount = d.students.filter((s) => s.active === false).length

  const needle = q.trim().toLowerCase()
  const list = d.students
    .filter((s) => {
      const isActive = s.active !== false
      if (status === 'active' && !isActive) return false
      if (status === 'inactive' && isActive) return false
      if (lvl && s.levelId !== lvl) return false
      if (!needle) return true
      const hay = `${s.name} ${s.phone} ${s.parentPhone ?? ''} ${s.address ?? ''}`.toLowerCase()
      return hay.includes(needle)
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  const handleDelete = async (s: Student) => {
    if (busyId) return
    confirmDo(`Delete "${s.name}"? This also removes ${s.name} from classes and cannot be undone.`, async () => {
      setBusyId(s.id)
      setNotice('')
      setErr('')
      const res = await actions.deleteStudentRemote(s.id)
      setBusyId(null)
      if (res.ok) setNotice(`Deleted "${s.name}".`)
      else setErr(res.error || 'Could not delete student.')
    })
  }

  return (
    <div className="pb-10">
      <Header title="Students" hint="Manage student details, status, levels, joining dates, and contacts." />
      <AddBtn label="Add student" onClick={() => { setNotice(''); setErr(''); setEdit(blank()) }} />

      {/* Student statistics cards */}
      <div className="px-5 grid grid-cols-3 gap-2.5 md:gap-3 mb-4">
        <div className="rounded-2xl bg-mist p-3.5 md:p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-ink/60">Total Students</p>
          <p className="text-2xl md:text-3xl font-bold text-ink mt-1 tabular-nums">{totalCount}</p>
        </div>
        <div className="rounded-2xl bg-good/75 p-3.5 md:p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-goodtext">Active Students</p>
          <p className="text-2xl md:text-3xl font-bold text-ink mt-1 tabular-nums">{activeCount}</p>
        </div>
        <div className="rounded-2xl bg-bad/70 p-3.5 md:p-4">
          <p className="text-[11.5px] font-semibold uppercase tracking-wide text-badtext">Inactive Students</p>
          <p className="text-2xl md:text-3xl font-bold text-ink mt-1 tabular-nums">{inactiveCount}</p>
        </div>
      </div>

      {/* Status filter pills */}
      <div className="px-5 mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter students by status">
        {([
          ['all', `All Students (${totalCount})`],
          ['active', `Active Students (${activeCount})`],
          ['inactive', `Inactive Students (${inactiveCount})`],
        ] as [StatusFilter, string][]).map(([val, label]) => (
          <button key={val} type="button" aria-pressed={status === val} onClick={() => setStatus(val)}
            className={`h-10 px-4 rounded-full text-[13.5px] font-semibold transition-colors ${status === val ? 'bg-ink text-white' : 'bg-mist text-ink/75 hover:bg-lime/60'}`}>
            {label}
          </button>
        ))}
      </div>

      {/* Search + Level filter */}
      <div className="px-5 grid gap-3 md:grid-cols-[1fr_260px]">
        <SearchBar value={q} onChange={setQ} placeholder="Search name, phone, or address" />
        <Select label="Level" value={lvl} onChange={setLvl}
          options={[{ value: '', label: 'All levels' }, ...d.levels.map((l) => ({ value: l.id, label: l.name, group: l.group }))]} />
      </div>

      {notice && <div className="px-5 mt-3"><p className="rounded-2xl bg-good px-4 py-2.5 text-[14px] text-goodtext font-medium" role="status">{notice}</p></div>}
      {err && <div className="px-5 mt-3"><p className="rounded-2xl bg-bad px-4 py-2.5 text-[14px] text-badtext font-medium" role="alert">{err}</p></div>}

      <div className="px-5 mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.length === 0 && (
          <div className="md:col-span-2 xl:col-span-3">
            <Empty
              title={totalCount === 0 ? 'No students yet' : 'No matching students'}
              hint={totalCount === 0 ? 'Use Add student to register your first student.' : 'Try changing the status, exam level, or search query.'}
            />
          </div>
        )}
        {list.map((s) => {
          const isActive = s.active !== false
          const isBusy = busyId === s.id
          return (
            <article key={s.id} className={`rounded-3xl p-4 flex flex-col justify-between gap-3 border transition-colors ${isActive ? 'bg-mist border-transparent' : 'bg-mist/60 border-ink/10'}`}>
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-[16px] leading-snug text-ink truncate">{s.name}</h2>
                    <p className="text-[13px] text-ink/65 font-medium mt-0.5">{levelName(d, s.levelId)}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${isActive ? 'bg-good text-goodtext' : 'bg-bad text-badtext'}`}>
                    {isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <dl className="mt-3 space-y-1 text-[13px] text-ink/75">
                  {s.phone && (
                    <div className="flex items-baseline gap-2">
                      <dt className="text-ink/50 shrink-0">Phone:</dt>
                      <dd className="font-medium tabular-nums truncate">
                        <a href={`tel:${s.phone}`} className="hover:underline">{s.phone}</a>
                      </dd>
                    </div>
                  )}
                  {s.parentPhone && (
                    <div className="flex items-baseline gap-2">
                      <dt className="text-ink/50 shrink-0">Parent:</dt>
                      <dd className="font-medium tabular-nums truncate">
                        <a href={`tel:${s.parentPhone}`} className="hover:underline">{s.parentPhone}</a>
                      </dd>
                    </div>
                  )}
                  {s.joiningDate && isValidDate(s.joiningDate) && (
                    <div className="flex items-baseline gap-2">
                      <dt className="text-ink/50 shrink-0">Joined:</dt>
                      <dd>{fmtDate(s.joiningDate, { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
                    </div>
                  )}
                  {s.address && (
                    <div className="flex items-baseline gap-2">
                      <dt className="text-ink/50 shrink-0">Address:</dt>
                      <dd className="whitespace-pre-line break-words line-clamp-2">{s.address}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="pt-2.5 border-t border-ink/10 flex items-center gap-2">
                <button type="button" onClick={() => { setNotice(''); setErr(''); setEdit({ ...s, address: s.address ?? '', joiningDate: s.joiningDate ?? '', active: s.active !== false }) }}
                  disabled={isBusy}
                  className="flex-1 h-10 rounded-full bg-white hover:bg-lime text-[13.5px] font-semibold text-ink transition-colors disabled:opacity-40">
                  Edit
                </button>
                {s.phone && (
                  <a href={`tel:${s.phone}`} aria-label={`Call ${s.name}`} className="w-10 h-10 rounded-full bg-white hover:bg-lime grid place-items-center shrink-0 transition-colors">
                    <span className="w-4 h-4">{Icon.phone}</span>
                  </a>
                )}
                <button type="button" onClick={() => void handleDelete(s)} disabled={isBusy} aria-label={`Delete ${s.name}`}
                  className="h-10 px-3.5 rounded-full bg-bad/70 hover:bg-bad text-badtext text-[13px] font-semibold transition-colors disabled:opacity-40">
                  {isBusy ? '…' : 'Delete'}
                </button>
              </div>
            </article>
          )
        })}
      </div>

      <StudentSheet
        student={edit}
        onClose={() => setEdit(null)}
        onSaved={(msg) => setNotice(msg)}
        onDeleted={(msg) => setNotice(msg)}
      />
    </div>
  )
}

function StudentSheet({ student, onClose, onSaved, onDeleted }: {
  student: Student | null
  onClose: () => void
  onSaved: (msg: string) => void
  onDeleted: (msg: string) => void
}) {
  const d = useData()
  const [draft, setDraft] = useState<Student | null>(null)
  const [lastId, setLastId] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  if (student && student.id !== lastId) {
    setLastId(student.id)
    setDraft(student)
    setErr('')
    setBusy(false)
  }
  if (!student && lastId) {
    setLastId('')
    setDraft(null)
    setErr('')
    setBusy(false)
  }
  if (!student || !draft) return null

  const set = (p: Partial<Student>) => {
    setDraft({ ...draft, ...p })
    if (err) setErr('')
  }
  const exists = d.students.some((s) => s.id === draft.id)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    const cleanName = draft.name.trim()
    const cleanPhone = draft.phone.trim()
    const cleanParent = (draft.parentPhone ?? '').trim()
    const cleanAddr = (draft.address ?? '').trim()
    const cleanJoin = (draft.joiningDate ?? '').trim()

    if (!cleanName) { setErr('Student name is required.'); return }
    if (!draft.levelId) { setErr('Please select an exam level.'); return }
    if (!exists && !cleanPhone) { setErr('Phone number is required.'); return }
    if (cleanPhone && (!isPhoneCharsValid(cleanPhone) || phoneDigitsCount(cleanPhone) < 10 || phoneDigitsCount(cleanPhone) > 15)) {
      setErr('Enter a valid 10–15 digit student phone number.')
      return
    }
    if (cleanParent && (!isPhoneCharsValid(cleanParent) || phoneDigitsCount(cleanParent) < 10 || phoneDigitsCount(cleanParent) > 15)) {
      setErr('Enter a valid 10–15 digit parent phone number.')
      return
    }
    if (cleanJoin && !isValidDate(cleanJoin)) {
      setErr('Please enter a valid joining date.')
      return
    }

    setBusy(true)
    setErr('')
    const payload: Student = {
      ...draft,
      name: cleanName,
      phone: cleanPhone,
      parentPhone: cleanParent,
      address: cleanAddr,
      joiningDate: cleanJoin,
      active: draft.active !== false,
      notes: draft.notes ?? '',
    }
    const res = await actions.saveStudentRemote(payload)
    setBusy(false)
    if (!res.ok) {
      setErr(res.error || 'Could not save student to Supabase.')
      return
    }
    onSaved(exists ? `Updated "${cleanName}".` : `Added "${cleanName}".`)
    onClose()
  }

  const remove = () => {
    if (busy) return
    confirmDo(`Delete "${draft.name}"? This also removes ${draft.name} from classes.`, async () => {
      setBusy(true)
      setErr('')
      const res = await actions.deleteStudentRemote(draft.id)
      setBusy(false)
      if (!res.ok) {
        setErr(res.error || 'Could not delete student from Supabase.')
        return
      }
      onDeleted(`Deleted "${draft.name}".`)
      onClose()
    })
  }

  return (
    <Sheet open title={exists ? 'Edit student' : 'New student'} onClose={() => { if (!busy) onClose() }}>
      <form onSubmit={(e) => void submit(e)}>
        <Field label="Student Name">
          <input className={inputCls} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Student full name" maxLength={100} autoFocus />
        </Field>
        <Field label="Exam Level">
          <Select label="Exam level" value={draft.levelId} onChange={(v) => set({ levelId: v })}
            options={d.levels.map((l) => ({ value: l.id, label: l.name, group: l.group }))} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-x-3">
          <Field label="Phone">
            <input className={inputCls} inputMode="tel" value={draft.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="Student phone / WhatsApp" maxLength={20} />
          </Field>
          <Field label="Parent WhatsApp / Phone (optional)">
            <input className={inputCls} inputMode="tel" value={draft.parentPhone} onChange={(e) => set({ parentPhone: e.target.value })} placeholder="Parent phone number" maxLength={20} />
          </Field>
        </div>
        <Field label="Student Address (optional)">
          <textarea rows={3} className="w-full rounded-2xl bg-mist px-4 py-3 text-[15px] outline-none focus:ring-2 focus:ring-lav resize-y"
            value={draft.address ?? ''} onChange={(e) => set({ address: e.target.value })} placeholder="Door no., street, area, city" maxLength={300} />
        </Field>
        <div className="grid sm:grid-cols-2 gap-x-3">
          <Field label="Joining Date">
            <input type="date" className={inputCls} value={draft.joiningDate ?? ''} onChange={(e) => set({ joiningDate: e.target.value })} />
          </Field>
          <Field label="Student Status">
            <div className="grid grid-cols-2 gap-2 h-12 bg-mist rounded-2xl p-1">
              <button type="button" aria-pressed={draft.active !== false} onClick={() => set({ active: true })}
                className={`rounded-xl text-[14px] font-semibold transition-colors ${draft.active !== false ? 'bg-good text-goodtext shadow-sm' : 'text-ink/65 hover:text-ink'}`}>
                Active
              </button>
              <button type="button" aria-pressed={draft.active === false} onClick={() => set({ active: false })}
                className={`rounded-xl text-[14px] font-semibold transition-colors ${draft.active === false ? 'bg-bad text-badtext shadow-sm' : 'text-ink/65 hover:text-ink'}`}>
                Inactive
              </button>
            </div>
          </Field>
        </div>

        {err && <p className="mb-3 rounded-2xl bg-bad px-4 py-2.5 text-[14px] text-badtext font-medium" role="alert">{err}</p>}

        <div className="space-y-2 pt-1">
          <button type="submit" disabled={busy || !draft.name.trim()}
            className="w-full h-12 rounded-full px-6 font-semibold text-[15px] bg-ink text-white active:scale-[.98] transition disabled:opacity-40">
            {busy ? 'Saving…' : exists ? 'Update student' : 'Save student'}
          </button>
          {exists && (
            <Btn variant="danger" disabled={busy} onClick={remove}>
              {busy ? 'Please wait…' : 'Delete student'}
            </Btn>
          )}
        </div>
      </form>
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
