import { supabase } from '../supabase'

/*
 * Passkey access. The passkey is checked inside the database (see supabase/schema.sql),
 * so the stored data stays closed to anyone who does not have it.
 * A salted hash of the last good passkey is kept on this device only so the teacher
 * can still open the app with no internet.
 */
const SESSION = 'dasagriva.pass'
const LOCAL = 'dasagriva.passcheck'

let passkey = ''
try { passkey = sessionStorage.getItem(SESSION) ?? '' } catch { /* ignore */ }

export const getPasskey = () => passkey
export const isUnlocked = () => passkey !== ''
export function lock() {
  passkey = ''
  try { sessionStorage.removeItem(SESSION) } catch { /* ignore */ }
}

async function sha(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
async function remember(p: string) {
  const salt = Math.random().toString(36).slice(2)
  try { localStorage.setItem(LOCAL, JSON.stringify({ salt, h: await sha(`${salt}:${p}`) })) } catch { /* ignore */ }
}
function unlockWith(p: string) {
  passkey = p
  try { sessionStorage.setItem(SESSION, p) } catch { /* ignore */ }
}

export type LoginResult = 'ok' | 'wrong' | 'locked' | 'offline' | 'setup'

export async function login(p: string): Promise<LoginResult> {
  const { data, error } = await supabase.rpc('app_verify', { p })
  if (!error) {
    if (data === true) { unlockWith(p); await remember(p); return 'ok' }
    return 'wrong'
  }
  if (/too_many_attempts/.test(error.message)) return 'locked'
  if (error.code === 'PGRST202' || /could not find the function/i.test(error.message)) return 'setup'
  // could not reach the server: allow the last good passkey to open the cached data
  try {
    const { salt, h } = JSON.parse(localStorage.getItem(LOCAL) || '{}')
    if (salt && (await sha(`${salt}:${p}`)) === h) { unlockWith(p); return 'ok' }
    if (salt) return 'wrong'
  } catch { /* ignore */ }
  return 'offline'
}

export async function changePasskey(current: string, next: string): Promise<'ok' | 'wrong' | 'format' | 'error'> {
  if (!/^[0-9]{4,10}$/.test(next)) return 'format'
  const { error } = await supabase.rpc('app_change_passkey', { old_p: current, new_p: next })
  if (error) return /wrong_passkey/.test(error.message) ? 'wrong' : 'error'
  unlockWith(next)
  await remember(next)
  return 'ok'
}
