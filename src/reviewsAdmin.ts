import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { getPasskey } from './admin/access'

/** Reviews as the teacher sees them: every review, published or waiting. */
export interface AdminReview { id: string; name: string; role: string; body: string; status: 'pending' | 'published'; pinned: boolean; at: string }
interface State { list: AdminReview[]; loaded: boolean; setup: boolean; error: string }

let state: State = { list: [], loaded: false, setup: false, error: '' }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useReviews = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb) } }, () => state)
export const waitingCount = (l: AdminReview[]) => l.filter((r) => r.status === 'pending').length

const msg = (e: { message: string }) => (/wrong_passkey/.test(e.message) ? 'The passkey was changed. Lock the app and enter the new passkey.' : e.message)

export async function loadReviews() {
  const { data, error } = await supabase.rpc('app_reviews', { p: getPasskey() })
  if (error) {
    // the database setup for reviews has not been run yet
    set({ loaded: true, setup: error.code === 'PGRST202' || /could not find the function/i.test(error.message), error: msg(error) })
    return
  }
  set({ list: Array.isArray(data) ? (data as AdminReview[]) : [], loaded: true, setup: false, error: '' })
}

/** Publish, hide or pin. Hiding also unpins. The screen changes at once; if saving fails it goes back. */
export async function updateReview(id: string, patch: { status?: AdminReview['status']; pinned?: boolean }) {
  const before = state.list
  const pinned = patch.status === 'pending' ? false : patch.pinned
  set({ list: before.map((r) => (r.id === id ? { ...r, ...patch, ...(pinned === undefined ? {} : { pinned }) } : r)), error: '' })
  const { error } = await supabase.rpc('app_review_set', { p: getPasskey(), rid: id, st: patch.status ?? null, pin: pinned ?? null })
  if (error) set({ list: before, error: msg(error) })
}

export async function removeReview(id: string) {
  const before = state.list
  set({ list: before.filter((r) => r.id !== id), error: '' })
  const { error } = await supabase.rpc('app_review_delete', { p: getPasskey(), rid: id })
  if (error) set({ list: before, error: msg(error) })
}
