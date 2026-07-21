// Chooses a readable text colour (dark navy or white) for a given background,
// so channel-coloured chips stay legible whatever the channel colour is.

export function pickTextColor(bg: string): string {
  const rgb = parseHex(bg)
  if (!rgb) return '#fff'
  // Relative luminance (sRGB, perceptual weights).
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255
  return lum > 0.6 ? '#0B1330' : '#fff'
}

/**
 * Lighten (amt > 0, toward white) or darken (amt < 0, toward black) a hex colour
 * by a fraction. Used to derive the hover/pressed/tint shades of a club's base
 * colours so a club only has to supply one primary and one secondary.
 */
export function shade(hex: string, amt: number): string {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  const target = amt >= 0 ? 255 : 0
  const f = Math.min(1, Math.abs(amt))
  const mix = rgb.map((c) => Math.round(c + (target - c) * f)) as [number, number, number]
  return '#' + mix.map((c) => c.toString(16).padStart(2, '0')).join('')
}

function parseHex(hex: string): [number, number, number] | null {
  let h = hex.trim().replace('#', '')
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  if (h.length !== 6) return null
  const n = Number.parseInt(h, 16)
  if (Number.isNaN(n)) return null
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
