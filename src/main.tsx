import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Home from './site/Home'
import { useSiteContent } from './site/useSite'
import { isInstalled } from './native'

const AdminRoot = lazy(() => import('./admin/AdminRoot'))
const NotFound = lazy(() => import('./site/NotFound'))

const path = window.location.pathname.replace(/\/+$/, '') || '/'
const isAdmin = isInstalled || path === '/admin'
const isHome = !isAdmin && (path === '/' || path === '/index.html')

function setNoIndex(title: string) {
  document.title = title
  const robots = document.querySelector('meta[name="robots"]')
  if (robots) robots.setAttribute('content', 'noindex, nofollow')
  const canonical = document.querySelector('link[rel="canonical"]')
  if (canonical) canonical.remove()
}

if (isAdmin) setNoIndex('Admin | DASAGRIVA HINDI INSTITUTE')
else if (!isHome) setNoIndex('Page Not Found (404) | DASAGRIVA HINDI INSTITUTE')

function Loading({ text }: { text: string }) {
  return <div className="min-h-full bg-deep text-white grid place-items-center"><p className="text-white/80 font-semibold animate-pulse">{text}</p></div>
}

function PublicSite() {
  return <Home content={useSiteContent()} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={<Loading text="Loading…" />}><AdminRoot /></Suspense>
    ) : isHome ? (
      <PublicSite />
    ) : (
      <Suspense fallback={null}><NotFound /></Suspense>
    )}
  </StrictMode>,
)
