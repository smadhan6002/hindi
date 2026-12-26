import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { getPasskey } from './admin/access'

export type ReviewStatus = 'pending' | 'approved' | 'deleted'

/** Reviews as the teacher sees them: every review — pending, approved, or deleted. */
export interface AdminReview { id: string; name: string; role: string; body: string; status: ReviewStatus; pinned: boolean; at: string }
interface State { list: AdminReview[]; loaded: boolean; setup: boolean; error: string }

let state: State = { list: [], loaded: false, setup: false, error: '' }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useReviews = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb) } }, () => state)
export const waitingCount = (l: AdminReview[]) => l.filter((r) => r.status === 'pending').length

const normalizeStatus = (raw: string): ReviewStatus => {
  if (raw === 'approved' || raw === 'published') return 'approved'
  if (raw === 'deleted' || raw === 'rejected') return 'deleted'
  return 'pending'
}

const msg = (e: { message: string }) => {
  if (/wrong_passkey/.test(e.message)) return 'The passkey was changed. Lock the app and enter the new passkey.'
  if (/bad_status/.test(e.message)) return 'Please run supabase/reviews-moderation.sql in your Supabase SQL Editor to enable Approve, Keep Pending, and Soft Delete.'
  return e.message
}

export async function loadReviews(): Promise<{ ok: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.rpc('app_reviews', { p: getPasskey() })
    if (error) {
      const m = msg(error)
      set({ loaded: true, setup: error.code === 'PGRST202' || /could not find the function/i.test(error.message), error: m })
      return { ok: false, error: m }
    }
    const list = Array.isArray(data)
      ? (data as (Omit<AdminReview, 'status'> & { status: string })[]).map((r) => ({ ...r, status: normalizeStatus(r.status) }))
      : []
    set({ list, loaded: true, setup: false, error: '' })
    return { ok: true }
  } catch (e) {
    const m = e instanceof Error ? e.message : 'Network error'
    set({ loaded: true, error: m })
    return { ok: false, error: m }
  }
}

/** Approve, keep/move pending, soft-delete, or pin/unpin. Non-approved reviews are always unpinned. */
export async function updateReview(id: string, patch: { status?: ReviewStatus; pinned?: boolean }): Promise<{ ok: boolean; error?: string }> {
  const before = state.list
  const pinned = patch.status === 'pending' || patch.status === 'deleted' ? false : patch.pinned
  set({ list: before.map((r) => (r.id === id ? { ...r, ...patch, ...(pinned === undefined ? {} : { pinned }) } : r)), error: '' })
  try {
    const { error } = await supabase.rpc('app_review_set', { p: getPasskey(), rid: id, st: patch.status ?? null, pin: pinned ?? null })
    if (error) {
      const m = msg(error)
      set({ list: before, error: m })
      return { ok: false, error: m }
    }
    return { ok: true }
  } catch (e) {
    const m = e instanceof Error ? e.message : 'Network error'
    set({ list: before, error: m })
    return { ok: false, error: m }
  }
}
