export interface PdfSettings {
  title: string       // shown when a class has no name of its own
  footer: string      // small line at the bottom of every page
  color: string       // colour of the table heading
  groupLink: string   // WhatsApp group invite link the PDF is sent to
}

export const DEFAULT_GROUP_LINK = 'https://chat.whatsapp.com/ErYPviBu8kJDQwOy9sUZNM?s=cl&p=a&iam=2'

export const defaultPdf: PdfSettings = {
  title: 'Class Details',
  footer: '',
  color: '#2f6bd0',
  groupLink: DEFAULT_GROUP_LINK,
}

export const mergePdf = (p?: Partial<PdfSettings> | null): PdfSettings => {
  const src = (p && typeof p === 'object' ? p : {}) as Partial<PdfSettings> & { showLevel?: unknown; showSign?: unknown }
  const { showLevel: _l, showSign: _s, ...rest } = src
  void _l; void _s
  const m = { ...defaultPdf, ...rest }
  // the sheet is now for class details, not attendance
  if (m.title.trim() === 'Class Attendance Sheet') m.title = defaultPdf.title
  if (!cleanGroupLink(m.groupLink)) m.groupLink = DEFAULT_GROUP_LINK
  return m
}

/** Accepts only a real WhatsApp group invite link; returns '' otherwise. */
export const cleanGroupLink = (v: string): string => {
  const t = v.trim()
  return /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+\/?(\?.*)?$/.test(t) ? t : ''
}
