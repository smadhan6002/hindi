import { supabase } from '../supabase'

const BUCKET = 'site-images'

/** Shrinks a photo to a web-friendly size so pages stay fast. */
async function shrink(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale)
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h)
  g.drawImage(bmp, 0, 0, w, h)
  bmp.close()
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that photo.'))), 'image/jpeg', quality))
}

/** Uploads a photo to online storage and returns its public web address. */
export async function uploadPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose a photo (JPG or PNG).')
  let blob: Blob
  try { blob = await shrink(file) } catch { throw new Error('That file could not be read as a photo.') }
  const path = `site/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) {
    if (/bucket not found/i.test(error.message)) throw new Error('Photo storage is not set up yet. Please ask your developer to run the latest database setup.')
    if (/row-level security|not allowed|policy/i.test(error.message)) throw new Error('Photo uploads are not allowed yet. Please ask your developer to run the latest database setup.')
    throw new Error('Could not upload the photo. Check your internet and try again.')
  }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
