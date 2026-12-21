import { useEffect, useState } from 'react'
import App from '../App'
import PinGate from './PinGate'
import { isUnlocked, lock } from './access'
import { initFromRemote } from '../store'

function Loading({ text }: { text: string }) {
  return <div className="min-h-full bg-deep text-white grid place-items-center"><p className="text-white/80 font-semibold animate-pulse">{text}</p></div>
}

export default function AdminRoot() {
  const [unlocked, setUnlocked] = useState(isUnlocked())
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!unlocked) { setReady(false); return }
    let alive = true
    initFromRemote().then(() => { if (alive) setReady(true) })
    return () => { alive = false }
  }, [unlocked])

  if (!unlocked) return <div className="h-full overflow-y-auto"><PinGate onUnlock={() => setUnlocked(true)} /></div>
  if (!ready) return <Loading text="Loading your classes…" />
  return <App onLock={() => { lock(); setUnlocked(false) }} />
}
