/**
 * The Dasagriva Hindi Institute logo.
 * `mark` = cap, book and stars only (for small icons). `full` = with "DASAGRIVA / HINDI INSTITUTE" under it.
 */
export const LOGO_FULL = '/brand/logo.png'
export const LOGO_MARK = '/brand/logo-mark.png'

export default function Logo({ size = 44, full = false }: { size?: number; full?: boolean }) {
  const height = full ? size : Math.round((size * 370) / 420)
  return (
    <img src={full ? LOGO_FULL : LOGO_MARK} width={size} height={height} alt="Dasagriva Hindi Institute logo"
      decoding="async" style={{ width: size, height: 'auto' }} className="block select-none" draggable={false} />
  )
}
