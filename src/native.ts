import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

/** True only inside the Android app (the website is unaffected). */
export const isNative = Capacitor.isNativePlatform()

/** True when the admin runs as an installed app: the Android app, or added to the iPhone / phone home screen. */
export const isInstalled = isNative
  || (typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true))

const base64 = (file: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader()
  r.onload = () => res(String(r.result).split(',')[1])
  r.onerror = () => rej(r.error)
  r.readAsDataURL(file)
})

async function writeTo(directory: Directory, path: string, file: File) {
  const { uri } = await Filesystem.writeFile({ directory, path, data: await base64(file), recursive: true })
  return uri
}

/** Opens Android's share screen with the PDF attached, so the teacher picks WhatsApp and the chat. */
export async function shareNativePdf(file: File, text: string): Promise<'shared' | 'cancelled' | 'unsupported'> {
  try {
    const uri = await writeTo(Directory.Cache, file.name, file)
    await Share.share({ title: file.name, text, files: [uri], dialogTitle: 'Send PDF' })
    return 'shared'
  } catch (e) {
    return /cancel/i.test(String((e as Error)?.message ?? e)) ? 'cancelled' : 'unsupported'
  }
}

/** Saves the PDF into the phone's Documents/Dasagriva folder; if that is not allowed, offers the share screen. */
export async function saveNativePdf(file: File) {
  try {
    await writeTo(Directory.Documents, `Dasagriva/${file.name}`, file)
    window.alert(`Saved: Documents → Dasagriva → ${file.name}`)
  } catch {
    if ((await shareNativePdf(file, file.name)) === 'unsupported') window.alert('Could not save the PDF on this phone.')
  }
}
