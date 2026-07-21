import { NEVER } from '../data/eventManager'
import type { RaceSummary } from '../data/compute'

// Small helpers for reasoning about a RaceSummary's live state and labelling.

// FPVTrackside writes an unset time as year 0001; a valid start is well past
// this epoch (ms since 1970). Mirrors the check in Formatter.js.
const EPOCH = 1_000_000_000_000

export function isStarted(s: RaceSummary): boolean {
  const t = Date.parse(s.RaceStart ?? '')
  return Number.isFinite(t) && t > EPOCH
}

export function isEnded(s: RaceSummary): boolean {
  return s.RaceEnd != null && s.RaceEnd !== NEVER && Date.parse(s.RaceEnd) > EPOCH
}

/** A race that has started but not finished is running live. */
export function isLive(s: RaceSummary): boolean {
  return isStarted(s) && !isEnded(s)
}

/** "Heat 3-2" style label from event type + round + race number. */
export function raceName(s: RaceSummary): string {
  const type = s.EventType || 'Race'
  return `${type} ${s.RoundNumber}-${s.RaceNumber}`
}

/** Seconds remaining on the race clock, counting down from the live `now`. */
export function remainingSeconds(s: RaceSummary, now: number): number {
  if (s.MaxLength <= 0) return NaN
  const start = Date.parse(s.RaceStart ?? '')
  if (!Number.isFinite(start)) return s.MaxLength
  return s.MaxLength - (now - start) / 1000
}
