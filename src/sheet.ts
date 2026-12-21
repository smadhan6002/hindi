import { jsPDF } from 'jspdf'
import { isNative, saveNativePdf, shareNativePdf } from './native'
import { fmtDate, fmtRange } from './util'
import { defaultPdf, type PdfSettings } from './pdfSettings'

/*
 * The class sheet is drawn on a <canvas> so the browser text engine shapes
 * Devanagari (Hindi) names correctly. The same pages are used for the live preview and the PDF.
 */

export interface SheetRow { name: string; level: string }
/** One line of the day's PDF: a student, their time and their category. */
export interface DayRow { name: string; start: string; end: string; category: string }
export interface DayOpts { tuition: string; date: string; rows: DayRow[]; cfg?: PdfSettings }
/** One class only (used by the sample in Settings → PDF sheet). */
export interface SheetOpts { tuition: string; title: string; date: string; start: string; end: string; rows: SheetRow[]; cfg?: PdfSettings }

const W = 794, H = 1123, SCALE = 2
const FONT = '"Noto Sans Devanagari","Plus Jakarta Sans",system-ui,sans-serif'
const ROW_H = 36
const BOTTOM = H - 64

// the logo drawn in the PDF header; loads once when the admin opens
const logo = typeof Image !== 'undefined' ? new Image() : null
if (logo) logo.src = '/brand/logo-mark.png'
export const logoImage = () => logo
export const logoReady = () => !!logo && logo.complete && logo.naturalWidth > 0
/** Resolves when the logo can be drawn (previews redraw then). */
export const logoLoaded: Promise<void> = new Promise((res) => {
  if (!logo || logoReady()) return res()
  logo.addEventListener('load', () => res(), { once: true })
  logo.addEventListener('error', () => res(), { once: true })
})

/** Sample sheet for Settings → PDF sheet. */
export const renderSheet = (o: SheetOpts) =>
  renderDay({ tuition: o.tuition, date: o.date, cfg: o.cfg, rows: o.rows.map((r) => ({ name: r.name, start: o.start, end: o.end, category: r.level })) })

/** The class details PDF for one day: one table of every student with their time and category. */
export function renderDay(o: DayOpts): string[] {
  const cfg = o.cfg ?? defaultPdf
  const pages: string[] = []
  const right = W - 40
  const nameX = 92, timeX = 380, catX = 560
  let c!: HTMLCanvasElement, g!: CanvasRenderingContext2D, y = 0

  const finish = () => {
    g.fillStyle = '#8a93a6'
    g.font = `500 11px ${FONT}`
    if (cfg.footer.trim()) g.fillText(fit(g, cfg.footer.trim(), W - 220), 40, H - 28)
    g.fillText(`Page ${pages.length + 1}`, W - 90, H - 28)
    pages.push(c.toDataURL('image/jpeg', 0.92))
  }
  const tableHead = () => {
    g.fillStyle = cfg.color
    roundRect(g, 40, y, W - 80, 34, 10); g.fill()
    g.fillStyle = '#fff'; g.font = `700 12px ${FONT}`
    g.fillText('No.', 52, y + 17); g.fillText('STUDENT', nameX, y + 17)
    g.fillText('TIME', timeX, y + 17); g.fillText('CATEGORY', catX, y + 17)
    y += 40
  }
  const newPage = () => {
    if (c) finish()
    c = document.createElement('canvas')
    c.width = W * SCALE; c.height = H * SCALE
    g = c.getContext('2d')!
    g.scale(SCALE, SCALE)
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H)
    g.textBaseline = 'middle'
    y = 48
    if (pages.length === 0) {
      g.fillStyle = '#14284b'
      roundRect(g, 40, y, W - 80, 96, 18); g.fill()
      const hasLogo = logoReady()
      if (hasLogo) {
        const box = 80, bx = W - 40 - 12 - box, by = y + 8
        g.fillStyle = '#fff'; roundRect(g, bx, by, box, box, 14); g.fill()
        const k = Math.min((box - 12) / logo!.naturalWidth, (box - 12) / logo!.naturalHeight)
        const lw = logo!.naturalWidth * k, lh = logo!.naturalHeight * k
        g.drawImage(logo!, bx + (box - lw) / 2, by + (box - lh) / 2, lw, lh)
      }
      const textMax = W - 124 - (hasLogo ? 96 : 0)
      g.fillStyle = '#f2b36b'; g.font = `700 13px ${FONT}`
      g.fillText(fit(g, o.tuition.toUpperCase(), textMax), 62, y + 24)
      g.fillStyle = '#fff'; g.font = `600 24px ${FONT}`
      g.fillText(fit(g, cfg.title, textMax), 62, y + 54)
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 14px ${FONT}`
      const n = o.rows.length
      g.fillText(`${fmtDate(o.date)}   •   ${n} student${n === 1 ? '' : 's'}`, 62, y + 80)
      y += 120
    } else {
      g.fillStyle = '#14284b'; g.font = `600 14px ${FONT}`
      g.fillText(`${o.tuition} — ${fmtDate(o.date)} (continued)`, 40, y + 8)
      y += 36
    }
    tableHead()
  }

  newPage()
  if (o.rows.length === 0) {
    g.fillStyle = '#999'; g.font = `500 15px ${FONT}`
    g.fillText('No students planned for this day yet', 52, y + 20)
  }
  o.rows.forEach((r, n) => {
    if (y + ROW_H > BOTTOM) newPage()
    if (n % 2 === 0) { g.fillStyle = '#f4f6fa'; roundRect(g, 40, y, W - 80, ROW_H - 4, 8); g.fill() }
    g.fillStyle = '#14284b'; g.font = `500 14px ${FONT}`
    g.fillText(String(n + 1), 52, y + 16)
    g.font = `600 15px ${FONT}`
    g.fillText(fit(g, r.name, timeX - nameX - 16), nameX, y + 16)
    g.font = `600 13.5px ${FONT}`
    g.fillText(fit(g, fmtRange(r.start, r.end), catX - timeX - 12), timeX, y + 16)
    g.fillStyle = '#555'; g.font = `500 13.5px ${FONT}`
    g.fillText(fit(g, r.category, right - catX - 10), catX, y + 16)
    y += ROW_H
  })
  finish()
  return pages
}

export function fit(g: CanvasRenderingContext2D, text: string, max: number) {
  if (g.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1)
  return t + '…'
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

/** Builds the PDF file from the sheet pages. */
export function makePdf(pages: string[], fileName: string, landscape = false): File {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: landscape ? 'landscape' : 'portrait' })
  const pw = doc.internal.pageSize.getWidth()
  const ph = doc.internal.pageSize.getHeight()
  pages.forEach((p, i) => {
    if (i > 0) doc.addPage()
    doc.addImage(p, 'JPEG', 0, 0, pw, ph)
  })
  return new File([doc.output('blob')], fileName.replace(/[^\w\-]+/g, '_') + '.pdf', { type: 'application/pdf' })
}

export function downloadPdf(file: File) {
  if (isNative) { void saveNativePdf(file); return }
  const a = document.createElement('a')
  const url = URL.createObjectURL(file)
  a.href = url; a.download = file.name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

/** Formats a phone number for `https://wa.me/<digits>` (defaults 10-digit Indian numbers to +91). */
export function formatWaPhone(raw: string): string {
  const d = raw.replace(/\D/g, '')
  if (d.length === 10) return '91' + d
  if (d.startsWith('0') && d.length === 11) return '91' + d.slice(1)
  return d.length >= 7 ? d : ''
}

export function dayShareText(tuition: string, date: string, rows: DayRow[]): string {
  const lines = [`*${tuition}* — Class Details (${fmtDate(date)})`]
  rows.slice(0, 20).forEach((r) => lines.push(`• ${fmtRange(r.start, r.end)} — ${r.name}${r.category ? ` (${r.category})` : ''}`))
  if (rows.length > 20) lines.push(`…and ${rows.length - 20} more in the PDF`)
  lines.push('Please find the class details PDF attached.')
  return lines.join('\n')
}

export const isMobileShareEnv = () =>
  isNative || typeof navigator !== 'undefined' &&
  (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)))

export function canSharePdfFile(file: File): boolean {
  if (isNative) return true
  try { return typeof navigator !== 'undefined' && !!navigator.canShare?.({ files: [file] }) } catch { return false }
}

/** Opens the native OS share sheet with the PDF attached (ideal on mobile to pick WhatsApp and any chat/group). */
export async function sharePdfFile(file: File, text: string): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (isNative) return shareNativePdf(file, text)
  if (!canSharePdfFile(file)) return 'unsupported'
  try {
    await navigator.share({ files: [file], title: file.name, text })
    return 'shared'
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'cancelled'
    return 'unsupported'
  }
}

/** Downloads the PDF and opens the given WhatsApp URL synchronously so popup blockers don't block it. */
export function sendPdfToUrl(file: File, url: string) {
  if (isNative) { void shareNativePdf(file, file.name); return }
  downloadPdf(file)
  window.open(url, '_blank', 'noopener')
}

export const waPersonUrl = (phone: string, message: string) =>
  `https://wa.me/${formatWaPhone(phone)}?text=${encodeURIComponent(message)}`

export const waPickerUrl = (message: string) =>
  `https://wa.me/?text=${encodeURIComponent(message)}`

/**
 * Phone: opens the share sheet with the PDF attached (choose WhatsApp, then the group).
 * Laptop (no file sharing): downloads the PDF and opens the group so it can be attached.
 */
export async function sendPdfToGroup(file: File, groupLink: string): Promise<'shared' | 'cancelled' | 'opened'> {
  if (isMobileShareEnv() && canSharePdfFile(file)) {
    const res = await sharePdfFile(file, file.name)
    if (res === 'shared' || res === 'cancelled') return res
  }
  sendPdfToUrl(file, groupLink)
  return 'opened'
}
