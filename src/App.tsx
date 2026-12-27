import { useEffect, useRef, useState } from 'react'
import { App as NativeApp } from '@capacitor/app'
import { isInstalled, isNative } from './native'
import TabBar from './components/TabBar'
import Attendance from './pages/Attendance'
import Sections from './pages/Sections'
import Invoices from './pages/Invoices'
import Dashboard from './pages/Dashboard'
import InvoiceSettings from './pages/InvoiceSettings'
import Roster from './pages/Roster'
import Reviews from './pages/Reviews'
import { loadReviews } from './reviewsAdmin'
import Calendar from './pages/Calendar'
import { Students, Levels, Slots, Types, General } from './pages/Settings'
import SiteEditor from './admin/SiteEditor'
import PdfEditor from './admin/PdfEditor'
import Sidebar, { type Tab } from './components/Sidebar'
import { MenuCtx, closeTopSheet } from './components/ui'
import { flush, useData, useSync } from './store'
import { todayKey } from './util'

export default function App({ onLock }: { onLock: () => void }) {
  const d = useData()
  const sync = useSync()
  const [tab, setTab] = useState<Tab>('attendance')
  const [menu, setMenu] = useState(false)
  const [planDate, setPlanDate] = useState(todayKey())
  const [builderKey, setBuilderKey] = useState(0)

  const [openInvoice, setOpenInvoice] = useState('')

  const go = (t: Tab) => {
    setOpenInvoice('')
    if (t !== tab) document.querySelector('main')?.scrollTo(0, 0)
    if (t === 'sections' && tab !== 'sections') { setPlanDate(todayKey()); setBuilderKey((k) => k + 1) }
    setTab(t)
  }

  // new reviews show as a badge in the menu
  useEffect(() => { void loadReviews() }, [])

  // Android back button: close what is open, then go to Attendance, then leave the app
  const nav = useRef({ tab, menu })
  nav.current = { tab, menu }
  useEffect(() => {
    if (!isNative) return
    const h = NativeApp.addListener('backButton', () => {
      if (closeTopSheet()) return
      if (nav.current.menu) setMenu(false)
      else if (nav.current.tab !== 'attendance') setTab('attendance')
      else void NativeApp.minimizeApp()
    })
    h.catch(() => { /* no back button outside a real phone */ })
    return () => { void h.then((x) => x.remove()).catch(() => {}) }
  }, [])

  return (
    <MenuCtx.Provider value={() => setMenu(true)}>
      <div className="h-full bg-white md:flex" style={isInstalled ? { paddingBottom: 'var(--tabbar)' } : undefined}>
        <Sidebar open={menu} onClose={() => setMenu(false)} current={tab} onGo={go} tuition={d.tuitionName} studentCount={d.students.length} onLock={onLock} />
        <div className="h-full flex-1 min-w-0 relative">
          {sync.state === 'error' && (
            <button onClick={() => flush()} className="absolute top-0 inset-x-0 z-30 bg-red-600 text-white text-[13px] font-semibold py-2 px-4 text-center">
              Not saved to the cloud yet ({sync.pending}). Tap to retry.
            </button>
          )}
          <main className="h-full overflow-y-auto pb-10">
            {tab === 'site' ? <SiteEditor /> : (
            <div className="max-w-6xl mx-auto md:px-4">
              {tab === 'attendance' && (
                <Attendance />
              )}
              {tab === 'sections' && <Sections key={builderKey} initialDate={planDate}
                onDone={() => { setPlanDate(todayKey()); setBuilderKey((n) => n + 1) }}
                onEdit={(k) => { setPlanDate(k); setBuilderKey((n) => n + 1) }}
                onNew={() => { setPlanDate(todayKey()); setBuilderKey((n) => n + 1) }} />}
              {tab === 'dashboard' && <Dashboard onInvoices={() => go('invoices')}
                onOpenInvoice={(id) => { go('invoices'); setOpenInvoice(id) }} />}
              {tab === 'invoices' && <Invoices initialId={openInvoice} />}
              {tab === 'roster' && <Roster />}
              {tab === 'reviews' && <Reviews />}
              {tab === 'invcfg' && <InvoiceSettings />}
              {tab === 'calendar' && <Calendar />}
              {tab === 'students' && <Students />}
              {tab === 'pdf' && <PdfEditor />}
              {tab === 'slots' && <Slots />}
              {tab === 'levels' && <Levels />}
              {tab === 'types' && <Types />}
              {tab === 'general' && <General />}
            </div>
            )}
          </main>
        </div>
        {isInstalled && <TabBar current={tab} onGo={go} onMore={() => setMenu(true)} />}
      </div>
    </MenuCtx.Provider>
  )
}
