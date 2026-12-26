import { useEffect, useState } from 'react'
import { supabase, supabaseReady } from '../supabase'

/** A review a visitor wrote and the teacher published. */
export interface PublicReview { id: string; name: string; role: string; body: string; pinned: boolean; at: string }

/** The small label a visitor can choose under their name. */
export const REVIEW_ROLES = ['Student', 'Parent', 'Adult Learner', 'Former Student']

const HAS_LINK_RE = /(https?:|www\.|[a-z0-9-]+\.(com|in|net|org|xyz|link|ru|cn)\b)/i
export const reviewHasLink = (text: string) => HAS_LINK_RE.test(text)

/** Approved reviews, pinned first. `available` stays false until the database has the reviews setup, so the section stays hidden. */
export function usePublicReviews() {
  const [state, setState] = useState<{ list: PublicReview[]; available: boolean }>({ list: [], available: false })
  useEffect(() => {
    if (!supabaseReady) return
    let alive = true
    let lastFetch = 0
    const fetchApproved = () => {
      lastFetch = Date.now()
      supabase.rpc('reviews_public').then(({ data, error }) => {
        if (!alive || error || !Array.isArray(data)) return
        setState({ list: data as PublicReview[], available: true })
      })
    }
    fetchApproved()
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetch > 5_000) fetchApproved()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return state
}

export type SubmitResult = 'ok' | 'wait' | 'short' | 'links' | 'busy' | 'error'
const LAST = 'dasagriva.reviewAt'

export async function submitReview(name: string, role: string, body: string): Promise<SubmitResult> {
  const cleanName = name.trim()
  const cleanBody = body.trim()
  if (cleanBody.length < 10 || cleanBody.length > 600 || cleanName.length > 60) return 'short'
  if (reviewHasLink(`${cleanBody} ${cleanName} ${role}`)) return 'links'
  if (!supabaseReady) return 'error'
  try { if (Date.now() - Number(localStorage.getItem(LAST) || 0) < 60_000) return 'wait' } catch { /* ignore */ }
  try {
    const { error } = await supabase.rpc('reviews_add', { p_name: cleanName, p_role: role, p_body: cleanBody })
    if (!error) { try { localStorage.setItem(LAST, String(Date.now())) } catch { /* ignore */ } return 'ok' }
    if (/no_links/.test(error.message)) return 'links'
    if (/too_many/.test(error.message)) return 'busy'
    if (/bad_text/.test(error.message)) return 'short'
    return 'error'
  } catch {
    return 'error'
  }
}
