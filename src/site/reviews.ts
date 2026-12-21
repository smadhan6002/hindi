import { useEffect, useState } from 'react'
import { supabase, supabaseReady } from '../supabase'

/** A review a visitor wrote and the teacher published. */
export interface PublicReview { id: string; name: string; role: string; body: string; pinned: boolean; at: string }

/** The small label a visitor can choose under their name. */
export const REVIEW_ROLES = ['Student', 'Parent', 'Adult learner', 'Former student']

/** Published reviews, pinned first. `available` stays false until the database has the reviews setup, so the section stays hidden. */
export function usePublicReviews() {
  const [state, setState] = useState<{ list: PublicReview[]; available: boolean }>({ list: [], available: false })
  useEffect(() => {
    if (!supabaseReady) return
    let alive = true
    supabase.rpc('reviews_public').then(({ data, error }) => {
      if (!alive || error || !Array.isArray(data)) return
      setState({ list: data as PublicReview[], available: true })
    })
    return () => { alive = false }
  }, [])
  return state
}

export type SubmitResult = 'ok' | 'wait' | 'short' | 'links' | 'busy' | 'error'
const LAST = 'dasagriva.reviewAt'

export async function submitReview(name: string, role: string, body: string): Promise<SubmitResult> {
  try { if (Date.now() - Number(localStorage.getItem(LAST) || 0) < 60_000) return 'wait' } catch { /* ignore */ }
  const { error } = await supabase.rpc('reviews_add', { p_name: name.trim(), p_role: role, p_body: body.trim() })
  if (!error) { try { localStorage.setItem(LAST, String(Date.now())) } catch { /* ignore */ } return 'ok' }
  if (/no_links/.test(error.message)) return 'links'
  if (/too_many/.test(error.message)) return 'busy'
  if (/bad_text/.test(error.message)) return 'short'
  return 'error'
}
