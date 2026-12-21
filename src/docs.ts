import { fit, logoImage, logoReady, roundRect } from './sheet'
import { daysOfMonth, invStatus, invTotals, lineTotal, monthName, rupees, weekday, type AttTotals } from './records'
import type { AttStatus, Invoice, InvoiceCfg, Mode } from './types'
import { fmtDate } from './util'

const FONT = '"Noto Sans Devanagari","Plus Jakarta Sans",system-ui,sans-serif'
const SCALE = 2
const NAVY = '#14284b'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w * SCALE; c.height = h * SCALE
  const g = c.getContext('2d')!
  g.scale(SCALE, SCALE)
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h)
  g.textBaseline = 'middle'
  return { c, g }
}
function drawLogo(g: CanvasRenderingContext2D, x: number, y: number, box: number) {
  if (!logoReady()) return false
  const logo = logoImage()!
  g.fillStyle = '#fff'; roundRect(g, x, y, box, box, 12); g.fill()
  const k = Math.min((box - 10) / logo.naturalWidth, (box - 10) / logo.naturalHeight)
  const lw = logo.naturalWidth * k, lh = logo.naturalHeight * k
  g.drawImage(logo, x + (box - lw) / 2, y + (box - lh) / 2, lw, lh)
  return true
}
/** Splits text into lines that fit `max` wide (at most `limit` lines; the last one is shortened with …). */
function wrap(g: CanvasRenderingContext2D, text: string, max: number, limit: number): string[] {
  const out: string[] = []
  let cur = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const t = cur ? `${cur} ${word}` : word
    if (g.measureText(t).width <= max || !cur) cur = t
    else { out.push(cur); cur = word }
  }
  if (cur) out.push(cur)
  if (out.length > limit) { out.length = limit; out[limit - 1] = fit(g, out[limit - 1] + '…', max) }
  return out
}
const rightText = (g: CanvasRenderingContext2D, t: string, x: number, y: number) => g.fillText(t, x - g.measureText(t).width, y)

/* =================== monthly attendance register (landscape) =================== */

export interface RegisterRow {
  name: string; level: string
  cells: Record<string, { s: AttStatus | ''; m: Mode }>
  totals: AttTotals
}

export function renderRegister(o: { tuition: string; month: string; rows: RegisterRow[]; color: string }): string[] {
  const W = 1123, H = 794
  const days = daysOfMonth(o.month)
  const nameW = 170, cellW = Math.min(22, (W - 80 - nameW - 230) / days.length), totW = 46
  const x0 = 40, gridX = x0 + nameW, totX = gridX + cellW * days.length + 6
  const ROW = 22, TOP_FIRST = 150, BOTTOM = H - 70
  const pages: string[] = []
  let c!: HTMLCanvasElement, g!: CanvasRenderingContext2D, y = 0

  const head = () => {
    // column header
    g.fillStyle = o.color; roundRect(g, x0, y, W - 80, 34, 8); g.fill()
    g.fillStyle = '#fff'; g.font = `700 11px ${FONT}`
    g.fillText('STUDENT', x0 + 10, y + 17)
    days.forEach((k, i) => {
      const cx = gridX + i * cellW + cellW / 2
      const day = String(Number(k.slice(8)))
      g.font = `700 10px ${FONT}`; g.fillText(day, cx - g.measureText(day).width / 2, y + 11)
      const wd = weekday(k).slice(0, 2)
      g.font = `500 8px ${FONT}`; g.fillText(wd, cx - g.measureText(wd).width / 2, y + 25)
    })
    g.font = `700 10px ${FONT}`
    ;['P', 'A', 'NC', 'ONL', '%'].forEach((t, i) => { const cx = totX + i * totW + totW / 2; g.fillText(t, cx - g.measureText(t).width / 2, y + 17) })
    y += 38
  }
  const finish = () => {
    g.fillStyle = '#5b6577'; g.font = `500 10.5px ${FONT}`
    const legend = 'P = Present (offline)    O = Present (online)    A = Absent    – = Class not scheduled    NC = no-class days    ONL = online days    % = present ÷ (present + absent)'
    g.fillText(fit(g, legend, W - 200), x0, H - 40)
    g.fillStyle = '#8a93a6'; g.fillText(`Page ${pages.length + 1}`, W - 90, H - 40)
    pages.push(c.toDataURL('image/jpeg', 0.92))
  }
  const newPage = () => {
    if (c) finish()
    ;({ c, g } = canvas(W, H))
    y = 30
    g.fillStyle = NAVY; roundRect(g, x0, y, W - 80, 90, 16); g.fill()
    const hasLogo = drawLogo(g, W - 40 - 12 - 66, y + 12, 66)
    g.fillStyle = '#f2b36b'; g.font = `700 12px ${FONT}`; g.fillText(o.tuition.toUpperCase(), x0 + 20, y + 24)
    g.fillStyle = '#fff'; g.font = `600 22px ${FONT}`; g.fillText(`Attendance Register — ${monthName(o.month)}`, x0 + 20, y + 52)
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = `500 13px ${FONT}`
    g.fillText(fit(g, `${o.rows.length} student${o.rows.length === 1 ? '' : 's'}${pages.length ? '   •   continued' : ''}`, W - 200 - (hasLogo ? 80 : 0)), x0 + 20, y + 74)
    y = TOP_FIRST - 20
    head()
  }

  newPage()
  if (o.rows.length === 0) { g.fillStyle = '#999'; g.font = `500 14px ${FONT}`; g.fillText('No students on this month\'s list', x0 + 10, y + 16) }
  o.rows.forEach((r, n) => {
    if (y + ROW > BOTTOM) newPage()
    if (n % 2 === 0) { g.fillStyle = '#f4f6fa'; g.fillRect(x0, y, W - 80, ROW) }
    g.fillStyle = NAVY; g.font = `600 12px ${FONT}`
    g.fillText(fit(g, r.name, nameW - 14), x0 + 10, y + ROW / 2)
    days.forEach((k, i) => {
      const cell = r.cells[k]
      if (!cell?.s) return
      const cx = gridX + i * cellW, pad = 2
      const [bg, fg, t] = cell.s === 'A' ? ['#fde2e1', '#b42318', 'A'] : cell.s === 'N' ? ['#eceef2', '#7a8394', '–']
        : cell.m === 'on' ? ['#dbe8ff', '#1d4ed8', 'O'] : ['#dcf5e3', '#15803d', 'P']
      g.fillStyle = bg; roundRect(g, cx + pad, y + 3, cellW - pad * 2, ROW - 6, 4); g.fill()
      g.fillStyle = fg; g.font = `700 10px ${FONT}`
      g.fillText(t, cx + cellW / 2 - g.measureText(t).width / 2, y + ROW / 2)
    })
    g.fillStyle = NAVY; g.font = `700 11px ${FONT}`
    ;[r.totals.P, r.totals.A, r.totals.N, r.totals.on, `${r.totals.pct}%`].forEach((v, i) => {
      const t = String(v), cx = totX + i * totW + totW / 2
      g.fillText(t, cx - g.measureText(t).width / 2, y + ROW / 2)
    })
    y += ROW
  })
  finish()
  return pages
}

/* =================== invoice (portrait) =================== */

export function renderInvoice(o: { tuition: string; cfg: InvoiceCfg; inv: Invoice; color: string; catName: (id: string) => string }): string[] {
  const W = 794, H = 1123, x0 = 40, right = W - 40
  const { c, g } = canvas(W, H)
  const t = invTotals(o.inv), status = invStatus(o.inv)
  let y = 40

  // header band
  g.fillStyle = NAVY; roundRect(g, x0, y, W - 80, 120, 18); g.fill()
  const hasLogo = drawLogo(g, x0 + 16, y + 16, 88)
  const tx = x0 + (hasLogo ? 120 : 22)
  g.fillStyle = '#fff'; g.font = `700 20px ${FONT}`; g.fillText(fit(g, o.tuition, 330), tx, y + 34)
  g.fillStyle = 'rgba(255,255,255,.78)'; g.font = `500 11.5px ${FONT}`
  const contact = [...wrap(g, o.cfg.address, 340, 2), [o.cfg.phone && `Phone: ${o.cfg.phone}`, o.cfg.email].filter(Boolean).join('   ')].filter(Boolean)
  contact.slice(0, 3).forEach((line, i) => g.fillText(fit(g, line, 340), tx, y + 58 + i * 17))
  g.fillStyle = '#f2b36b'; g.font = `800 28px ${FONT}`; rightText(g, 'INVOICE', right - 22, y + 36)
  g.fillStyle = '#fff'; g.font = `600 13px ${FONT}`; rightText(g, o.inv.no, right - 22, y + 66)
  g.fillStyle = 'rgba(255,255,255,.78)'; g.font = `500 12px ${FONT}`; rightText(g, `Date: ${fmtDate(o.inv.date)}`, right - 22, y + 88)
  y += 150

  // bill to + status
  g.fillStyle = '#8a93a6'; g.font = `700 11px ${FONT}`; g.fillText('BILL TO', x0, y)
  g.fillText('FEE FOR', x0 + 330, y)
  g.fillStyle = NAVY; g.font = `700 17px ${FONT}`; g.fillText(fit(g, o.inv.name || '—', 300), x0, y + 24)
  g.font = `600 15px ${FONT}`; g.fillText(monthName(o.inv.period), x0 + 330, y + 24)
  if (o.inv.phone) { g.fillStyle = '#5b6577'; g.font = `500 12.5px ${FONT}`; g.fillText(`Phone: ${o.inv.phone}`, x0, y + 46) }
  const [sbg, sfg] = status === 'Paid' ? ['#dcf5e3', '#15803d'] : status === 'Part paid' ? ['#fff1d6', '#a15c00'] : ['#fde2e1', '#b42318']
  g.font = `800 14px ${FONT}`
  const sw = g.measureText(status.toUpperCase()).width + 34
  g.fillStyle = sbg; roundRect(g, right - sw, y - 4, sw, 34, 17); g.fill()
  g.fillStyle = sfg; g.fillText(status.toUpperCase(), right - sw + 17, y + 13)
  y += 76

  // items
  const cQty = 470, cRate = 560, cAmt = right - 14
  g.fillStyle = o.color; roundRect(g, x0, y, W - 80, 34, 10); g.fill()
  g.fillStyle = '#fff'; g.font = `700 11.5px ${FONT}`
  g.fillText('No.', x0 + 12, y + 17); g.fillText('ITEM', x0 + 52, y + 17)
  rightText(g, 'QTY', cQty + 30, y + 17); rightText(g, 'RATE', cRate + 70, y + 17); rightText(g, 'AMOUNT', cAmt, y + 17)
  y += 40
  o.inv.items.forEach((it, i) => {
    const h = it.desc ? 46 : 34
    if (i % 2 === 0) { g.fillStyle = '#f4f6fa'; roundRect(g, x0, y, W - 80, h - 4, 8); g.fill() }
    g.fillStyle = NAVY; g.font = `500 13px ${FONT}`; g.fillText(String(i + 1), x0 + 12, y + 15)
    g.font = `600 14px ${FONT}`; g.fillText(fit(g, o.catName(it.catId) || 'Item', cQty - x0 - 70), x0 + 52, y + 15)
    if (it.desc) { g.fillStyle = '#5b6577'; g.font = `500 11.5px ${FONT}`; g.fillText(fit(g, it.desc, cQty - x0 - 70), x0 + 52, y + 32) }
    g.fillStyle = NAVY; g.font = `500 13px ${FONT}`
    rightText(g, String(it.qty), cQty + 30, y + 15); rightText(g, rupees(Number(it.rate) || 0), cRate + 70, y + 15)
    g.font = `700 13.5px ${FONT}`; rightText(g, rupees(lineTotal(it.qty, it.rate)), cAmt, y + 15)
    y += h
  })
  y += 10

  // totals box
  const bx = 440, bw = right - bx
  const lines: [string, string, boolean?][] = [['Subtotal', rupees(t.sub)]]
  if (Number(o.inv.discount)) lines.push(['Discount', '– ' + rupees(Number(o.inv.discount))])
  lines.push(['Total', rupees(t.total), true])
  lines.push([`Paid${o.inv.payMode ? ` (${o.inv.payMode})` : ''}`, rupees(t.paid)])
  lines.push(['Balance due', rupees(t.due), true])
  const paidNote = !!o.inv.paidOn && t.paid > 0
  g.fillStyle = '#f4f6fa'; roundRect(g, bx, y, bw, lines.length * 30 + (paidNote ? 34 : 16), 14); g.fill()
  let ly = y + 22
  lines.forEach(([l, v, bold]) => {
    g.fillStyle = bold ? NAVY : '#5b6577'; g.font = `${bold ? 800 : 500} ${bold ? 15 : 13}px ${FONT}`
    g.fillText(l, bx + 18, ly); rightText(g, v, right - 18, ly); ly += 30
  })
  if (paidNote) { g.fillStyle = '#5b6577'; g.font = `500 11px ${FONT}`; g.fillText(`Paid on ${fmtDate(o.inv.paidOn)}`, bx + 18, ly - 6); ly += 18 }

  // payment details + note on the left
  let py = y + 6
  const block = (title: string, text: string) => {
    if (!text.trim()) return
    g.fillStyle = '#8a93a6'; g.font = `700 11px ${FONT}`; g.fillText(title, x0, py); py += 20
    g.fillStyle = NAVY; g.font = `500 12.5px ${FONT}`
    text.split('\n').forEach((ln) => { g.fillText(fit(g, ln, bx - x0 - 30), x0, py); py += 18 })
    py += 10
  }
  block('PAY BY UPI', o.cfg.upi)
  block('BANK DETAILS', o.cfg.bank)
  block('NOTE', o.inv.note)
  y = Math.max(ly + 20, py + 10)

  if (o.cfg.terms.trim()) {
    g.strokeStyle = '#e3e7ee'; g.beginPath(); g.moveTo(x0, y); g.lineTo(right, y); g.stroke()
    g.fillStyle = '#5b6577'; g.font = `500 12px ${FONT}`
    o.cfg.terms.split('\n').forEach((ln, i) => g.fillText(fit(g, ln, W - 80), x0, y + 22 + i * 18))
  }
  g.fillStyle = '#8a93a6'; g.font = `500 11px ${FONT}`
  g.fillText('This is a computer-generated invoice.', x0, H - 32)
  rightText(g, 'Thank you!', right, H - 32)
  return [c.toDataURL('image/jpeg', 0.93)]
}
