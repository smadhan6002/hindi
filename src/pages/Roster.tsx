import { useMemo, useState } from 'react'
import { actions, levelName, useData } from '../store'
import type { Mode } from '../types'
import { Btn, Empty, Header, Icon, SearchBar, Select } from '../components/ui'
import { addMonths, monthAtt, monthName, thisMonth } from '../records'

const MODE_OPTS = [{ value: 'off', label: 'Offline' }, { value: 'on', label: 'Online' }]

/** Pick who attends in a month and how they usually attend. */
export function RosterEditor({ month, onSaved, compact }: { month: string; onSaved?: () => void; compact?: boolean }) {
  const d = useData()
  const cur = monthAtt(d, month)
  const prevMonth = addMonths(month, -1)
  const prev = monthAtt(d, prevMonth)
  const [picked, setPicked] = useState<string[]>(cur.roster)
  const [modes, setModes] = useState<Record<string, Mode>>(cur.modes)
  const [q, setQ] = useState('')
  const [lvl, setLvl] = useState('')
  const [msg, setMsg] = useState('')

  const pool = useMemo(() => d.students
    .filter((s) => (s.active || picked.includes(s.id)) && (!lvl || s.levelId === lvl) && s.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name)), [d.students, picked, lvl, q])
  const allShown = pool.length > 0 && pool.every((s) => picked.includes(s.id))
  const dirty = JSON.stringify([[...picked].sort(), picked.map((id) => modes[id] ?? 'off')]) !== JSON.stringify([[...cur.roster].sort(), cur.roster.map((id) => cur.modes[id] ?? 'off')]) ||
    JSON.stringify([...picked].sort()) !== JSON.stringify([...cur.roster].sort())

  const toggle = (id: string) => { setMsg(''); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])) }
  const toggleAll = () => { setMsg(''); setPicked((p) => (allShown ? p.filter((id) => !pool.some((s) => s.id === id)) : [...new Set([...p, ...pool.map((s) => s.id)])])) }
  const copyPrev = () => { setMsg(''); setPicked(prev.roster.filter((id) => d.students.some((s) => s.id === id))); setModes({ ...prev.modes }) }
  const save = () => {
    const m: Record<string, Mode> = {}
    picked.forEach((id) => { m[id] = modes[id] ?? 'off' })
    actions.saveRoster(month, picked, m)
    setMsg(`Saved. ${picked.length} student${picked.length === 1 ? '' : 's'} on the ${monthName(month)} list.`)
    onSaved?.()
  }
  const levelOpts = [{ value: '', label: 'All levels' }, ...d.levels.filter((l) => d.students.some((s) => s.levelId === l.id)).map((l) => ({ value: l.id, label: l.name, group: l.group }))]

  if (d.students.length === 0) return <Empty title="No students yet" hint="Choose Students in the menu to add them first." />

  return (
    <div>
      {prev.roster.length > 0 && picked.length === 0 && (
        <button onClick={copyPrev} className="w-full mb-4 rounded-2xl bg-lime px-4 py-3 text-left font-semibold flex items-center justify-between gap-3">
          <span>Same as {monthName(prevMonth)} ({prev.roster.length} students)</span><span className="text-[13px]">Copy list →</span>
        </button>
      )}
      <div className={`grid gap-3 ${compact ? '' : 'lg:grid-cols-[minmax(0,1fr)_220px]'}`}>
        <SearchBar value={q} onChange={setQ} placeholder="Search students" />
        <Select label="Level" value={lvl} onChange={setLvl} options={levelOpts} />
      </div>
      <div className="flex items-center justify-between mt-4 mb-2">
        <p className="font-semibold">{picked.length} on the list</p>
        <button onClick={toggleAll} className="text-sm font-semibold text-ink/70 underline underline-offset-4 hover:text-ink">{allShown ? 'Clear shown' : 'Select all shown'}</button>
      </div>
      <div className="grid gap-2">
        {pool.map((s) => {
          const on = picked.includes(s.id)
          return (
            <div key={s.id} className={`rounded-2xl px-3 py-2 flex items-center gap-3 ${on ? 'bg-lime-soft' : 'bg-mist'}`}>
              <button onClick={() => toggle(s.id)} className="flex items-center gap-3 flex-1 min-w-0 text-left h-11" aria-pressed={on}>
                <span className={`w-6 h-6 rounded-lg grid place-items-center text-xs font-bold shrink-0 ${on ? 'bg-ink text-white' : 'bg-white border border-ink/20'}`}>{on ? '✓' : ''}</span>
                <span className="min-w-0"><span className="block font-semibold truncate">{s.name}</span><span className="block text-[12px] text-ink/60 truncate">{levelName(d, s.levelId)}</span></span>
              </button>
              {on && <div className="w-[130px] shrink-0"><Select label={`${s.name} usual mode`} value={modes[s.id] ?? 'off'} onChange={(v) => { setMsg(''); setModes((m) => ({ ...m, [s.id]: v as Mode })) }} options={MODE_OPTS} /></div>}
            </div>
          )
        })}
        {pool.length === 0 && <Empty title="No match" hint="Try another search or level." />}
      </div>
      <div className="sticky bottom-0 bg-white/95 backdrop-blur pt-3 pb-2 mt-3 space-y-1">
        <Btn disabled={!dirty || picked.length === 0} onClick={save}>Save {monthName(month)} list ({picked.length})</Btn>
        <p className="text-[13px] text-center" role="status">{msg ? <span className="text-goodtext font-medium">{msg}</span> : dirty ? <span className="text-warntext">Not saved yet</span> : <span className="text-ink/50">The usual mode (Offline/Online) fills in each day. You can still change it on any day.</span>}</p>
      </div>
    </div>
  )
}

/** Settings → Monthly list. */
export default function Roster() {
  const [month, setMonth] = useState(thisMonth())
  return (
    <div className="pb-10">
      <Header title="Monthly list" hint="At the start of every month, choose who is attending this month. Only these students show in Attendance." />
      <div className="px-5 max-w-3xl">
        <div className="flex items-center justify-between mb-4 rounded-2xl bg-mist p-2">
          <button aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))} className="w-10 h-10 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.left}</span></button>
          <p className="font-semibold text-[17px]">{monthName(month)}</p>
          <button aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))} className="w-10 h-10 rounded-full bg-white grid place-items-center"><span className="w-4 h-4">{Icon.right}</span></button>
        </div>
        <RosterEditor key={month} month={month} />
      </div>
    </div>
  )
}
