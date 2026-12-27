import { useState, type ReactNode } from 'react'
import { Icon, useBackClose } from './ui'
import Logo from '../site/Logo'
import { isInstalled, isNative } from '../native'
import { useReviews, waitingCount } from '../reviewsAdmin'

export type Tab = 'attendance' | 'dashboard' |'invoices' | 'reviews' | 'sections' | 'calendar' | 'students' | 'site' | 'roster' | 'invcfg' | 'slots' | 'levels' | 'types' | 'pdf' | 'general'

interface Item { id: Tab; label: string; hint: string; icon: ReactNode }

const PencilIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9a2.100 2.100 0 0 0-3-3L5 17z" /><path d="m14 8 3 3" /></svg>
)

const ChatIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /><path d="M8.5 11h7M8.5 14h4" /></svg>
)

const ChartIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4v16h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></svg>
)

const MAIN: Item[] = [
  { id: 'dashboard', label: 'Dashboard', hint: 'Bills, collected and pending', icon: ChartIcon },
  { id: 'attendance', label: 'Attendance', hint: 'Daily marks and monthly record', icon: Icon.attend },
  { id: 'reviews', label: 'Reviews', hint: 'Approve, keep pending, delete', icon: ChatIcon },
  { id: 'invoices', label: 'Invoices', hint: 'Fees, payments, PDF', icon: Icon.pdf },
  { id: 'sections', label: 'Class details PDF', hint: 'Online class timings to send', icon: Icon.sections },
  { id: 'calendar', label: 'Calendar', hint: 'Exams and reminders', icon: Icon.calendar },
  { id: 'students', label: 'Students', hint: 'Add or edit', icon: Icon.students },
  { id: 'site', label: 'Photos & colours', hint: 'Change pictures and colour theme', icon: PencilIcon },
]
const SETTINGS: Item[] = [
  { id: 'roster', label: 'Monthly list', hint: 'Who attends this month', icon: Icon.students },
  { id: 'invcfg', label: 'Invoice settings', hint: 'Categories, numbers, UPI', icon: Icon.tag },
  { id: 'slots', label: 'Time slots', hint: 'Your class timings', icon: Icon.clock },
  { id: 'levels', label: 'Exam levels', hint: 'Prathmik, Madhyama…', icon: Icon.levels },
  { id: 'types', label: 'Reminder colours', hint: 'Calendar dots', icon: Icon.tag },
  { id: 'pdf', label: 'PDF sheet', hint: 'Title, colour, WhatsApp group', icon: Icon.pdf },
  { id: 'general', label: 'Passkey & name', hint: 'Passkey, institute name', icon: Icon.backup },
]
const SETTINGS_IDS: Tab[] = SETTINGS.map((i) => i.id)

interface Props {
  current: Tab; onGo: (t: Tab) => void; tuition: string; studentCount: number; onLock: () => void; onClose?: () => void
}

function Nav({ current, onGo, tuition, studentCount, onLock, onClose }: Props) {
  const inSettings = SETTINGS_IDS.includes(current)
  const [open, setOpen] = useState(inSettings)
  const go = (t: Tab) => { onGo(t); onClose?.() }
  const { list: reviewList } = useReviews()
  const pendingReviews = waitingCount(reviewList)

  const row = (i: Item, small = false) => {
    const on = current === i.id
    return (
      <button key={i.id} onClick={() => go(i.id)} aria-current={on ? 'page' : undefined}
        className={`w-full flex items-center gap-3 rounded-2xl text-left transition ${small ? 'px-3 py-2' : 'px-3 py-2.5'} ${on ? 'bg-lime' : 'hover:bg-mist active:bg-mist'}`}>
        <span className={`${small ? 'w-9 h-9' : 'w-11 h-11'} rounded-xl grid place-items-center shrink-0 ${on ? 'bg-ink text-white' : 'bg-mist text-ink'}`}>
          <span className={small ? 'w-4 h-4' : 'w-5 h-5'}>{i.icon}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block font-semibold leading-tight ${small ? 'text-[14px]' : 'text-[15.5px]'}`}>{i.label}</span>
          <span className="block text-[12px] text-ink/55 truncate">{i.id === 'students' ? `${studentCount} student${studentCount === 1 ? '' : 's'}` : i.hint}</span>
        </span>
        {i.id === 'reviews' && pendingReviews > 0 && (
          <span className="shrink-0 min-w-6 h-6 px-2 rounded-full bg-sun text-white text-[12px] font-bold grid place-items-center">{pendingReviews}</span>
        )}
      </button>
    )
  }

  return (
    <>
      <div className="pt-safe md:pt-6 px-5 pb-4 flex items-center gap-3">
        <span className="w-12 h-12 rounded-2xl bg-mist grid place-items-center shrink-0"><Logo size={34} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight truncate">{tuition}</p>
          <p className="text-[12px] text-ink/50">Teacher admin</p>
        </div>
        {onClose && (
          <button onClick={onClose} aria-label="Close menu" className="w-10 h-10 rounded-full bg-mist grid place-items-center">
            <span className="w-4 h-4">{Icon.close}</span>
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
        {MAIN.map((i) => row(i))}

        <button onClick={() => setOpen((v) => !v)} aria-expanded={open}
          className={`w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-mist ${inSettings && !open ? 'bg-lime' : ''}`}>
          <span className="w-11 h-11 rounded-xl bg-mist grid place-items-center shrink-0"><span className="w-5 h-5">{Icon.settings}</span></span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-[15.5px] leading-tight">Settings</span>
            <span className="block text-[12px] text-ink/55">Timings, levels, PDF, passkey</span>
          </span>
          <span className={`w-4 h-4 text-ink/50 transition-transform ${open ? 'rotate-180' : ''}`}>{Icon.chevron}</span>
        </button>
        {open && <div className="ml-4 pl-3 border-l-2 border-mist space-y-1">{SETTINGS.map((i) => row(i, true))}</div>}
      </nav>

      <div className="px-4 pb-6 pb-safe space-y-2 border-t border-ink/5 pt-4">
        <button onClick={() => { onClose?.(); onLock() }} className="w-full h-12 rounded-full bg-ink text-white font-semibold">Lock admin</button>
        {(!isInstalled || isNative) && <a href={isNative ? 'https://www.dasagrivahindiinstitute.online/' : '/'} target={isNative ? '_blank' : undefined} rel="noreferrer" className="block text-center text-[13px] text-ink/55 py-1 hover:text-ink">View website</a>}
      </div>
    </>
  )
}

export default function Sidebar({ open, onClose, ...rest }: Props & { open: boolean; onClose: () => void }) {
  useBackClose(open, onClose)
  return (
    <>
      {/* computers: always visible */}
      <aside className="hidden md:flex w-[272px] shrink-0 h-full bg-white border-r border-ink/10 flex-col">
        <Nav {...rest} />
      </aside>

      {/* phones: slides in from the left */}
      <div className={`md:hidden fixed inset-0 z-[60] ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
        <div onClick={onClose} className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${open ? 'opacity-100' : 'opacity-0'}`} />
        <aside role="dialog" aria-label="Menu"
          className={`absolute left-0 top-0 bottom-0 w-[86%] max-w-[330px] bg-white rounded-r-[28px] flex flex-col shadow-2xl transition-transform duration-200 ease-out ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <Nav {...rest} onClose={onClose} />
        </aside>
      </div>
    </>
  )
}
