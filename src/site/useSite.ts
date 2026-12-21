import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { mergeContent, type SiteContent } from './content'

const CACHE = 'dasagriva.site.v2'

function cached(): SiteContent {
  try { return mergeContent(JSON.parse(localStorage.getItem(CACHE) || 'null')) } catch { return mergeContent() }
}

/** The public site shows the saved defaults at once, then swaps in the teacher's edits when they arrive. */
export function useSiteContent(): SiteContent {
  const [c, setC] = useState<SiteContent>(cached)
  useEffect(() => {
    let alive = true
    supabase.rpc('site_get').then(({ data, error }) => {
      if (!alive || error || !data) return
      const merged = mergeContent(data)
      try { localStorage.setItem(CACHE, JSON.stringify(merged)) } catch { /* ignore */ }
      setC(merged)
    })
    return () => { alive = false }
  }, [])
  return c
}
