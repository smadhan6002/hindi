import type { Data, Mark } from './types'
import { levelName } from './store'
import { dayShareText, renderDay, type DayRow } from './sheet'

/** One line of a day's plan: a student with their own time and category. */
export interface PlanRow { sessionId: string; studentId: string; start: string; end: string; levelId: string; mark: Mark }
/** The parts of a row that go into the PDF (a draft being edited has no session yet). */
export type PdfInput = Pick<PlanRow, 'studentId' | 'start' | 'end' | 'levelId'>

const byTimeThenName = (d: Data) => (a: PdfInput, b: PdfInput) =>
  a.start.localeCompare(b.start) || a.end.localeCompare(b.end) || nameOf(d, a.studentId).localeCompare(nameOf(d, b.studentId))
const nameOf = (d: Data, id: string) => d.students.find((s) => s.id === id)?.name ?? 'Removed student'

/** Every student planned on a date, in time order. Older classes with several students become one row each. */
export function dayRows(d: Data, date: string): PlanRow[] {
  const rows: PlanRow[] = []
  d.sessions.filter((s) => s.date === date).forEach((s) => {
    s.studentIds.forEach((id) => rows.push({
      sessionId: s.id, studentId: id, start: s.start, end: s.end,
      levelId: s.levelId ?? d.students.find((x) => x.id === id)?.levelId ?? '',
      mark: s.marks[id] ?? '',
    }))
  })
  return rows.sort(byTimeThenName(d))
}

export function toPdfRows(d: Data, rows: PdfInput[]): DayRow[] {
  return rows.filter((r) => r.studentId).slice().sort(byTimeThenName(d)).map((r) => ({
    name: nameOf(d, r.studentId), start: r.start, end: r.end, category: r.levelId ? levelName(d, r.levelId) : '',
  }))
}

/** The pages of the class details PDF for one date (or for the rows being edited). */
export const dayPages = (d: Data, date: string, draft?: PdfInput[]) =>
  renderDay({ tuition: d.tuitionName, date, rows: toPdfRows(d, draft ?? dayRows(d, date)), cfg: d.pdf })

export const dayShare = (d: Data, date: string) => dayShareText(d.tuitionName, date, toPdfRows(d, dayRows(d, date)))

export const dayFileName = (date: string) => `class-details-${date}`

/** A short fingerprint of what the PDF for a date contains, to know if it changed after sending. */
export function daySig(d: Data, date: string): string {
  const txt = JSON.stringify(toPdfRows(d, dayRows(d, date)))
  let h = 5381
  for (let i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export type SentState = 'new' | 'sent' | 'changed'
export function sentState(d: Data, date: string): SentState {
  const s = d.sent[date]
  if (!s) return 'new'
  return s === daySig(d, date) ? 'sent' : 'changed'
}

/** Dates from today on that have students planned, soonest first. */
export function upcomingDates(d: Data, today: string): string[] {
  return [...new Set(d.sessions.filter((s) => s.date >= today && s.studentIds.length > 0).map((s) => s.date))].sort()
}
