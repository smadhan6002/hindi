import { useMemo, useRef, useState } from 'react'
import { actions, levelName, useData } from '../store'
import { Btn, SearchBar, Sheet, confirmDo } from './ui'
import {
  canSharePdfFile, dayShareText, downloadPdf, formatWaPhone, isMobileShareEnv,
  makePdf, sendPdfToUrl, sharePdfFile, waPersonUrl, waPickerUrl,
} from '../sheet'
import { dayFileName, dayPages, dayRows, dayShare, daySig, sentState, type PlanRow } from '../dayPdf'
import { cleanGroupLink } from '../pdfSettings'
import { isNative } from '../native'
import { fmtDate, fmtRange } from '../util'
import type { Student } from '../types'

const CHIP = {
  new: ['Not sent yet', 'bg-warn text-warntext'],
  sent: ['Sent ✓', 'bg-good text-goodtext'],
  changed: ['Changed since sent', 'bg-warn text-warntext'],
} as const

/**
 * The class details PDF for one date: every student planned that day with their time and category.
 * Always shows a direct WhatsApp send button where the teacher picks group, any WhatsApp chat,
 * or a specific student/parent/number.
 */
export default function DayPdf({ date, onEdit, compact = false, startOpen = false }: {
  date: string; onEdit?: (date: string) => void; compact?: boolean; startOpen?: boolean
}) {
  const d = useData()
  const [open, setOpen] = useState(startOpen)
  const [preview, setPreview] = useState(false)
  const [waOpen, setWaOpen] = useState(false)
  const [q, setQ] = useState('')
  const [customPhone, setCustomPhone] = useState('')
  const [forStudent, setForStudent] = useState<Student | null>(null)
  const [note, setNote] = useState('')
  const phoneInputRef = useRef<HTMLInputElement>(null)

  const rows = dayRows(d, date)
  const scheduledIds = useMemo(() => new Set(rows.map((r) => r.studentId)), [rows])

  const filteredStudents = useMemo(() => {
    const query = q.trim().toLowerCase()
    const list = d.students.filter((s) => {
      if (!s.active && !scheduledIds.has(s.id)) return false
      if (!query) return true
      return (s.name + ' ' + s.phone + ' ' + s.parentPhone).toLowerCase().includes(query)
    })
    return list.sort((a, b) => {
      const sa = scheduledIds.has(a.id) ? 0 : 1
      const sb = scheduledIds.has(b.id) ? 0 : 1
      if (sa !== sb) return sa - sb
      return a.name.localeCompare(b.name)
    })
  }, [d.students, q, scheduledIds])

  if (rows.length === 0) return null

  const state = sentState(d, date)
  const link = cleanGroupLink(d.pdf.groupLink ?? '')
  const students = rows.length
  const file = () => makePdf(dayPages(d, date), dayFileName(date))
  const summary = () => dayShare(d, date)

  const finishSend = (message: string) => {
    actions.markPdfSent(date, daySig(d, date))
    setWaOpen(false)
    setForStudent(null)
    setQ('')
    setCustomPhone('')
    setNote(message)
  }

  const sendToGroup = () => {
    if (!link) return
    const f = file()
    sendPdfToUrl(f, link)
    finishSend(`PDF (${f.name}) downloaded and your WhatsApp group was opened. Attach the downloaded PDF in the group and tap Send.`)
  }

  const sendViaShareSheet = async () => {
    const f = file()
    const res = await sharePdfFile(f, summary())
    if (res === 'cancelled') return
    if (res === 'shared') {
      finishSend(`Shared ${f.name} to WhatsApp.`)
      return
    }
    sendPdfToUrl(f, waPickerUrl(summary()))
    finishSend(`PDF (${f.name}) downloaded and WhatsApp opened so you can pick any contact or group. Attach the PDF and tap Send.`)
  }

  const sendViaWhatsAppPicker = () => {
    const f = file()
    sendPdfToUrl(f, waPickerUrl(summary()))
    finishSend(`PDF (${f.name}) downloaded and WhatsApp opened so you can choose any chat or group. Attach the PDF and tap Send.`)
  }

  const sendToPerson = (phone: string, label: string, saveTo?: Student | null) => {
    const formatted = formatWaPhone(phone)
    if (!formatted) return
    if (saveTo && !saveTo.phone) {
      actions.saveStudent({ ...saveTo, phone: phone.trim() })
    }
    const f = file()
    sendPdfToUrl(f, waPersonUrl(phone, summary()))
    finishSend(`PDF (${f.name}) downloaded and WhatsApp chat opened for ${label}. Attach the downloaded PDF and tap Send.`)
  }

  /** Take one student out of the day (the rest of an older shared class stays). */
  const remove = (r: PlanRow, name: string) =>
    confirmDo(r.mark ? `Remove ${name} from this day? Their attendance mark will be deleted too.` : `Remove ${name} from this day's PDF?`, () => {
      const s = d.sessions.find((x) => x.id === r.sessionId)
      if (!s) return
      const left = s.studentIds.filter((id) => id !== r.studentId)
      if (left.length === 0) { actions.deleteSession(s.id); return }
      const marks = { ...s.marks }; delete marks[r.studentId]
      actions.saveSession({ ...s, studentIds: left, marks })
    })

  const [chip, tone] = CHIP[state]
  const sendLabel = state === 'new' ? 'Send on WhatsApp' : state === 'changed' ? 'Send new PDF on WhatsApp' : 'Send again on WhatsApp'
  const mobileShareReady = isMobileShareEnv() && (() => { try { return canSharePdfFile(new File([], 'test.pdf', { type: 'application/pdf' })) } catch { return false } })()
  const typedDigits = formatWaPhone(customPhone)

  const todayStudents = filteredStudents.filter((s) => scheduledIds.has(s.id))
  const otherStudents = filteredStudents.filter((s) => !scheduledIds.has(s.id))

  const renderStudentRow = (s: Student) => {
    const nums = [
      ...(s.phone.trim() ? [{ label: s.phone.trim(), kind: 'Student' }] : []),
      ...(s.parentPhone.trim() && s.parentPhone.trim() !== s.phone.trim() ? [{ label: s.parentPhone.trim(), kind: 'Parent' }] : []),
    ]
    return (
      <div key={s.id} className="rounded-2xl bg-mist px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-[14.5px] truncate">{s.name}</p>
          <p className="text-[12px] text-ink/55 truncate">{levelName(d, s.levelId)}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {nums.length > 0 ? nums.map((n) => (
            <button key={n.kind + n.label} type="button"
              onClick={() => sendToPerson(n.label, `${s.name} (${n.label})`)}
              className="h-9 px-3.5 rounded-full bg-ink text-white text-[12.5px] font-semibold hover:bg-ink/85 active:scale-[.98] transition">
              {nums.length > 1 ? `${n.kind}: ${n.label}` : `Send · ${n.label}`}
            </button>
          )) : (
            <button type="button"
              onClick={() => { setForStudent(s); setTimeout(() => phoneInputRef.current?.focus(), 40) }}
              className="h-9 px-3.5 rounded-full bg-white text-ink/75 border border-ink/15 text-[12.5px] font-semibold hover:bg-white/70">
              Enter number
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className={`rounded-3xl border border-ink/10 bg-white ${compact ? 'p-3.5' : 'p-4'}`}>
      <div className="flex items-start justify-between gap-3">
        <button onClick={() => setOpen((v) => !v)} className="min-w-0 text-left flex-1" aria-expanded={open}>
          <p className="text-[12px] font-semibold uppercase tracking-wide text-ink/50">Class details PDF</p>
          <p className="text-[16px] font-semibold leading-snug">{fmtDate(date)}</p>
          <p className="text-[13px] text-ink/60">{students} student{students === 1 ? '' : 's'} · <span className="underline underline-offset-2">{open ? 'hide list' : 'see list'}</span></p>
        </button>
        <span className={`shrink-0 rounded-full px-3 h-7 grid place-items-center text-[12.5px] font-semibold ${tone}`}>{chip}</span>
      </div>

      {state === 'changed' && <p className="text-[13px] text-warntext mt-2">You changed this day after sending. Send the new PDF so parents see the latest.</p>}

      {open && (
        <div className="mt-3">
          <ul className="space-y-1.5">
            {rows.map((r) => {
              const name = d.students.find((x) => x.id === r.studentId)?.name ?? 'Removed student'
              return (
                <li key={r.sessionId + r.studentId} className="rounded-2xl bg-mist px-3.5 py-2 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{name}</p>
                    <p className="text-[13px] text-ink/60 truncate">{fmtRange(r.start, r.end)}{r.levelId ? ` · ${levelName(d, r.levelId)}` : ''}</p>
                  </div>
                  <button onClick={() => remove(r, name)} aria-label={`Remove ${name}`} className="h-9 px-3 rounded-full bg-red-50 text-red-600 font-semibold text-[13px]">Remove</button>
                </li>
              )
            })}
          </ul>
          {onEdit && <div className="mt-2"><Btn variant="ghost" onClick={() => onEdit(date)}>Edit this day</Btn></div>}
        </div>
      )}

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <Btn variant="dark" onClick={() => { setNote(''); if (isNative) void sendViaShareSheet(); else setWaOpen(true) }}>{sendLabel}</Btn>
        <Btn variant="ghost" full={false} onClick={() => downloadPdf(file())}>Download</Btn>
        <Btn variant="ghost" full={false} onClick={() => setPreview((v) => !v)}>{preview ? 'Hide PDF' : 'See PDF'}</Btn>
      </div>
      {note && <p className="text-[13px] text-goodtext font-medium mt-2">{note}</p>}
      {preview && (
        <div className="mt-3 space-y-3 max-h-[70vh] overflow-y-auto rounded-2xl bg-lav-soft p-3">
          {dayPages(d, date).map((p, i) => <img key={i} src={p} alt={`Class details page ${i + 1}`} className="w-full rounded-xl shadow" />)}
        </div>
      )}

      <Sheet open={waOpen} onClose={() => { setWaOpen(false); setForStudent(null) }} title="Send PDF on WhatsApp" high>
        <p className="text-[13.5px] text-ink/60 mb-4">{fmtDate(date)} · Choose a WhatsApp group, any chat, or a specific person.</p>

        <div className="space-y-2.5">
          {link && (
            <button type="button" onClick={sendToGroup}
              className="w-full rounded-2xl bg-ink text-white px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-ink/90 active:scale-[.99] transition">
              <span className="min-w-0">
                <span className="block font-semibold text-[15.5px]">Send to WhatsApp Group</span>
                <span className="block text-[12.5px] text-white/75 truncate">{d.tuitionName} group</span>
              </span>
              <span className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold">Open Group →</span>
            </button>
          )}

          {mobileShareReady && (
            <button type="button" onClick={sendViaShareSheet}
              className="w-full rounded-2xl bg-lime text-ink px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-lime/80 active:scale-[.99] transition">
              <span className="min-w-0">
                <span className="block font-semibold text-[15px]">Share PDF directly to WhatsApp</span>
                <span className="block text-[12.5px] text-ink/70">Attaches the PDF &amp; lets you pick any group or person</span>
              </span>
              <span className="shrink-0 rounded-full bg-ink text-white px-3 py-1 text-[12px] font-semibold">Share →</span>
            </button>
          )}

          <button type="button" onClick={sendViaWhatsAppPicker}
            className="w-full rounded-2xl bg-mist text-ink px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-lime-soft active:scale-[.99] transition">
            <span className="min-w-0">
              <span className="block font-semibold text-[14.5px]">Choose any chat or group in WhatsApp</span>
              <span className="block text-[12.5px] text-ink/60">Downloads the PDF and opens WhatsApp chat selector</span>
            </span>
            <span className="shrink-0 text-[13px] font-semibold text-lav">Open →</span>
          </button>
        </div>

        <div className="mt-6 pt-5 border-t border-ink/10">
          <p className="text-[14px] font-semibold mb-2">
            {forStudent ? `Send to ${forStudent.name}` : 'Send to a person (student, parent, or number)'}
          </p>

          <div className="flex gap-2 mb-3">
            <input ref={phoneInputRef} type="tel" inputMode="tel" value={customPhone}
              onChange={(e) => setCustomPhone(e.target.value)}
              placeholder={forStudent ? `Enter WhatsApp number for ${forStudent.name}` : 'Enter 10-digit WhatsApp number'}
              className="flex-1 h-11 rounded-2xl bg-mist px-4 text-[14px] outline-none focus:ring-2 focus:ring-lav" />
            <button type="button" disabled={!typedDigits}
              onClick={() => sendToPerson(customPhone, forStudent ? `${forStudent.name} (${customPhone.trim()})` : customPhone.trim(), forStudent)}
              className="h-11 px-5 rounded-full bg-ink text-white text-[14px] font-semibold disabled:opacity-40">
              Send
            </button>
          </div>
          {forStudent && (
            <p className="text-[12px] text-ink/60 -mt-1.5 mb-3">
              Sending will also save this number for {forStudent.name}.{' '}
              <button type="button" onClick={() => setForStudent(null)} className="underline">Cancel</button>
            </p>
          )}

          {d.students.length > 0 && (
            <>
              <SearchBar value={q} onChange={setQ} placeholder="Search student by name or phone" />
              <div className="mt-3 space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
                {todayStudents.length > 0 && (
                  <>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45 px-1">In today&apos;s classes</p>
                    {todayStudents.map(renderStudentRow)}
                  </>
                )}
                {otherStudents.length > 0 && (
                  <>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45 px-1 pt-2">All students</p>
                    {otherStudents.map(renderStudentRow)}
                  </>
                )}
                {filteredStudents.length === 0 && (
                  <p className="text-[13px] text-ink/55 text-center py-4">No matching students. Enter a number above to send directly.</p>
                )}
              </div>
            </>
          )}
        </div>
      </Sheet>
    </div>
  )
}
