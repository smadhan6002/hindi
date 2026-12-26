import type { PdfSettings } from './pdfSettings'

export type Mark = 'P' | 'A' | 'L' | ''

export interface Level { id: string; name: string; group: string }
export interface Student {
  id: string; name: string; phone: string; parentPhone: string
  levelId: string; active: boolean; notes: string
  address?: string
  joiningDate?: string
}
export interface Slot { id: string; label: string; start: string; end: string }
export interface Session {
  id: string; date: string; start: string; end: string; title: string
  studentIds: string[]
  marks: Record<string, Mark>
  notes: Record<string, string>
  done: boolean
  levelId?: string // category of this student's slot (Plan the day)
}
export interface RType { id: string; name: string; color: string }
export interface Reminder {
  id: string; date: string; time: string; title: string
  typeId: string; studentId: string
  notify: 'none' | 'at' | 'daybefore'
}
/* ---------- monthly attendance register ---------- */
export type Mode = 'off' | 'on'          // offline (in class) / online
export type AttStatus = 'P' | 'A' | 'N'  // present / absent / class not scheduled
export interface AttCell { s?: AttStatus; m?: Mode }
/** One month: who is on the list, their usual mode, and every day's marks. Saved as settings row `att-YYYY-MM`. */
export interface MonthAtt {
  roster: string[]
  modes: Record<string, Mode>
  days: Record<string, Record<string, AttCell>>
}

/* ---------- invoices ---------- */
export interface InvCategory { id: string; name: string; amount: number }
export interface InvoiceCfg {
  prefix: string; next: number
  categories: InvCategory[]
  address: string; phone: string; email: string
  upi: string; bank: string; terms: string
}
export interface InvItem { catId: string; desc: string; qty: number; rate: number }
export type PayMode = 'Cash' | 'UPI' | 'Bank transfer' | 'Card' | 'Other' | ''
export interface Invoice {
  id: string; no: string; date: string; period: string // period = 'YYYY-MM' the fee is for
  studentId: string; name: string; phone: string
  items: InvItem[]; discount: number; paid: number; payMode: PayMode; paidOn: string; note: string
}

export interface Data {
  tuitionName: string
  levels: Level[]
  students: Student[]
  slots: Slot[]
  sessions: Session[]
  rtypes: RType[]
  reminders: Reminder[]
  pdf: PdfSettings
  sent: Record<string, string> // date → fingerprint of the class details PDF last sent for that date
  site: unknown // the teacher's website edits (merged with defaults when shown)
  att: Record<string, MonthAtt>   // 'YYYY-MM' → that month's register
  invCfg: InvoiceCfg
  invoices: Invoice[]
}
