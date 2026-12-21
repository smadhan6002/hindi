export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const p = (n: number) => String(n).padStart(2, '0')
export const dateKey = (d: Date) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const todayKey = () => dateKey(new Date())
export const addDays = (k: string, n: number) => {
  const d = parseKey(k)
  d.setDate(d.getDate() + n)
  return dateKey(d)
}
export const fmtTime = (t: string) => {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const ap = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${p(m)} ${ap}`
}
export const fmtRange = (a: string, b: string) => `${fmtTime(a)} – ${fmtTime(b)}`
export const fmtDate = (k: string, opts?: Intl.DateTimeFormatOptions) =>
  parseKey(k).toLocaleDateString('en-IN', opts ?? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
export const monthLabel = (y: number, m: number) =>
  new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
export const startOfWeek = (k: string) => addDays(k, -parseKey(k).getDay())
export const daysUntil = (k: string) =>
  Math.round((parseKey(k).getTime() - parseKey(todayKey()).getTime()) / 86400000)
