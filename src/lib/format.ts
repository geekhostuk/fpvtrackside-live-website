import type { Lap } from '../data/types'

// Display formatting ported from Formatter.js so output matches the built-in site.

/** Seconds → fixed 2dp string, e.g. 2.5 → "2.50". */
export function toStringTime(time: number): string {
  return (Math.round(time * 100) / 100).toFixed(2)
}

/** Sum a set of laps and format, or "" when there is no valid time. */
export function lapsToTime(laps: Lap[] | null, totalTime: (l: Lap[]) => number): string {
  if (laps == null || laps.length === 0) return ''
  return toStringTime(totalTime(laps))
}

/** 1 → "1st", 2 → "2nd", 11 → "11th", ≤0 → "". */
export function toStringPosition(position: number): string {
  if (position <= 0) return ''
  const s = position.toString()
  let post = 'th'
  if (s.length === 1 || s[s.length - 2] !== '1') {
    switch (s[s.length - 1]) {
      case '1':
        post = 'st'
        break
      case '2':
        post = 'nd'
        break
      case '3':
        post = 'rd'
        break
    }
  }
  return s + post
}

/** "Lap N", or "Holeshot" for lap 0. */
export function toLapNumber(n: number): string {
  return n === 0 ? 'Holeshot' : 'Lap ' + n
}

/** mm:ss for a duration in seconds (used for race clocks). */
export function toClock(seconds: number): string {
  if (!isFinite(seconds)) return '--:--'
  const sign = seconds < 0 ? '-' : ''
  const s = Math.abs(Math.floor(seconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${sign}${m}:${rem.toString().padStart(2, '0')}`
}
