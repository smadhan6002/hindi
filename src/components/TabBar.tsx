import type { ReactNode } from 'react'
import { Icon } from './ui'
import type { Tab } from './Sidebar'

const ITEMS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'attendance', label: 'Attendance', icon: Icon.attend },
  { id: 'invoices', label: 'Invoices', icon: Icon.pdf },
  { id: 'sections', label: 'Class PDF', icon: Icon.sections },
  { id: 'students', label: 'Students', icon: Icon.students },
]

/** Bottom tabs of the Android app: the four everyday screens, and "More" for everything else. */
export default function TabBar({ current, onGo, onMore }: { current: Tab; onGo: (t: Tab) => void; onMore: () => void }) {
  const main = ITEMS.some((i) => i.id === current)
  const item = (key: string, label: string, icon: ReactNode, on: boolean, click: () => void) => (
    <button key={key} onClick={click} aria-current={on ? 'page' : undefined}
      className={`relative min-w-0 flex flex-col items-center justify-center gap-0.5 ${on ? 'text-ink' : 'text-ink/55'}`}>
      <span className={`h-8 w-14 rounded-full grid place-items-center transition-colors ${on ? 'bg-lime' : ''}`}><span className="w-5 h-5">{icon}</span></span>
      <span className="text-[11px] leading-tight font-semibold whitespace-nowrap">{label}</span>
    </button>
  )
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[var(--tabbar)] grid grid-cols-5 bg-white border-t border-ink/10">
      {ITEMS.map((i) => item(i.id, i.label, i.icon, current === i.id, () => onGo(i.id)))}
      {item('more', 'More', Icon.menu, !main, onMore)}
    </nav>
  )
}
