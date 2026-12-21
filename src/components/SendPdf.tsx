import { useState } from 'react'
import { useData } from '../store'
import {
  canSharePdfFile, downloadPdf, formatWaPhone, isMobileShareEnv, sendPdfToUrl, sharePdfFile, waPersonUrl, waPickerUrl,
} from '../sheet'
import { cleanGroupLink } from '../pdfSettings'
import { isNative } from '../native'

/**
 * Buttons to send a PDF on WhatsApp or download it.
 * Phones: the share screen attaches the PDF. Computers: the PDF downloads and WhatsApp opens so it can be attached.
 */
export default function SendPdf({ file, phone, name, message, onSent }: {
  file: () => File; phone?: string; name?: string; message: string; onSent?: () => void
}) {
  const d = useData()
  const [note, setNote] = useState('')
  const group = isNative ? '' : cleanGroupLink(d.pdf.groupLink ?? '')
  const mobile = isMobileShareEnv() && (() => { try { return canSharePdfFile(new File([], 'x.pdf', { type: 'application/pdf' })) } catch { return false } })()
  const wa = phone && !isNative ? formatWaPhone(phone) : ''

  const done = (msg: string) => { setNote(msg); onSent?.() }
  const share = async () => {
    const f = file()
    const r = await sharePdfFile(f, message)
    if (r === 'shared') done(`Shared ${f.name}.`)
    else if (r === 'unsupported') { sendPdfToUrl(f, waPickerUrl(message)); done('The PDF was downloaded and WhatsApp opened. Choose the chat and attach the PDF.') }
  }
  const toPerson = () => { const f = file(); sendPdfToUrl(f, waPersonUrl(phone!, message)); done(`The PDF was downloaded and ${name || 'the'} chat opened. Attach the PDF and press send.`) }
  const toAny = () => { const f = file(); sendPdfToUrl(f, waPickerUrl(message)); done('The PDF was downloaded and WhatsApp opened. Choose the chat, attach the PDF and press send.') }
  const toGroup = () => { const f = file(); sendPdfToUrl(f, group); done('The PDF was downloaded and your WhatsApp group opened. Attach the PDF and press send.') }

  const big = 'w-full rounded-2xl px-4 py-3 text-left flex items-center justify-between gap-3 font-semibold text-[14.5px] active:scale-[.99] transition'
  return (
    <div className="space-y-2">
      {mobile && <button type="button" onClick={share} className={`${big} bg-[#25D366] text-white`}><span>Share PDF on WhatsApp</span><span className="text-[12px] font-medium opacity-90">attaches the PDF →</span></button>}
      {wa && <button type="button" onClick={toPerson} className={`${big} ${mobile ? 'bg-mist text-ink' : 'bg-[#25D366] text-white'}`}><span className="truncate">WhatsApp {name || phone}</span><span className="text-[12px] font-medium opacity-80 shrink-0">{phone}</span></button>}
      {group && <button type="button" onClick={toGroup} className={`${big} bg-mist text-ink`}><span>Send to WhatsApp group</span><span className="text-[12px] font-medium text-ink/55">open group →</span></button>}
      {!isNative && <button type="button" onClick={toAny} className={`${big} bg-mist text-ink`}><span>Choose any WhatsApp chat</span><span className="text-[12px] font-medium text-ink/55">open →</span></button>}
      <button type="button" onClick={() => downloadPdf(file())} className={`${big} bg-white border border-ink/15 text-ink`}><span>Download PDF</span><span className="text-[12px] font-medium text-ink/55">save to device</span></button>
      {note && <p className="text-[13px] text-goodtext font-medium pt-1">{note}</p>}
    </div>
  )
}
