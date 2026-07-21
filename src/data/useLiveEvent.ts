import { useEffect, useRef, useState } from 'react'
import { POLL_INTERVAL_MS, eventDir, isUnconfigured } from './config'
import { EventManager } from './eventManager'
import {
  getLapCounts,
  getLapRecords,
  getPoints,
  getRaceSummary,
  type LapRecord,
  type RaceSummary,
  type RoundTableRecord,
} from './compute'
import type { FpvEvent, Round } from './types'

// One consistent snapshot of everything the views render, rebuilt every poll.

export interface LapRecordsView {
  records: LapRecord[]
  pbLaps: number
  lapCount: number
  showPB: boolean
  showHoleshot: boolean
  showRaceTime: boolean
}

export interface Snapshot {
  event: FpvEvent
  previous: RaceSummary | null
  current: RaceSummary | null
  next: RaceSummary | null
  lapRecords: LapRecordsView
  lapCounts: { rounds: Round[]; records: RoundTableRecord[] }
  points: { rounds: Round[]; records: RoundTableRecord[] }
}

export type Status = 'loading' | 'ok' | 'empty' | 'unconfigured' | 'error'

export interface LiveState {
  snapshot: Snapshot | null
  status: Status
  lastUpdated: number | null
  error: string | null
}

export async function buildSnapshot(dir: string = eventDir): Promise<Snapshot | null> {
  const em = new EventManager(dir)
  const event = await em.GetEvent()
  if (!event || !event.ID) return null

  const pcn = await em.GetPrevCurrentNextRace()
  const [previous, current, next] = await Promise.all([
    pcn.PreviousRace ? getRaceSummary(em, pcn.PreviousRace) : Promise.resolve(null),
    pcn.CurrentRace ? getRaceSummary(em, pcn.CurrentRace) : Promise.resolve(null),
    pcn.NextRace ? getRaceSummary(em, pcn.NextRace) : Promise.resolve(null),
  ])

  const pbLaps = event.PBLaps
  const lapCount = event.Laps
  const records = await getLapRecords(em, pbLaps, lapCount)
  records.sort((a, b) => em.TotalTime(a.laps) - em.TotalTime(b.laps))
  const lapRecords: LapRecordsView = {
    records,
    pbLaps,
    lapCount,
    showPB: pbLaps !== lapCount,
    showHoleshot: event.PrimaryTimingSystemLocation === 'Holeshot',
    showRaceTime: event.EventType === 'Race',
  }

  const allRounds = await em.GetRounds()
  const lapCountRecords = await getLapCounts(em)
  lapCountRecords.sort((a, b) => b.total - a.total)

  const pointRounds = await em.GetRounds((r) => r.EventType === 'Race')
  const pointRecords = await getPoints(em, pointRounds)
  pointRecords.sort((a, b) => {
    if (a.bracket !== b.bracket) return (a.bracket ?? '').localeCompare(b.bracket ?? '')
    return (b.lastTotal ?? 0) - (a.lastTotal ?? 0)
  })

  return {
    event,
    previous,
    current,
    next,
    lapRecords,
    lapCounts: { rounds: allRounds, records: lapCountRecords },
    points: { rounds: pointRounds, records: pointRecords },
  }
}

/** Polls FPVTrackside's JSON on an interval and returns the latest snapshot. */
export function useLiveEvent(): LiveState {
  const [state, setState] = useState<LiveState>({
    snapshot: null,
    status: isUnconfigured ? 'unconfigured' : 'loading',
    lastUpdated: null,
    error: null,
  })
  const inFlight = useRef(false)

  useEffect(() => {
    if (isUnconfigured) return
    let cancelled = false

    const tick = async () => {
      if (inFlight.current) return
      inFlight.current = true
      try {
        const snapshot = await buildSnapshot()
        if (cancelled) return
        setState({
          snapshot,
          status: snapshot ? 'ok' : 'empty',
          lastUpdated: Date.now(),
          error: null,
        })
      } catch (e) {
        if (cancelled) return
        setState((s) => ({
          ...s,
          status: s.snapshot ? 'ok' : 'error',
          error: e instanceof Error ? e.message : String(e),
        }))
      } finally {
        inFlight.current = false
      }
    }

    tick()
    const id = window.setInterval(tick, POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [])

  return state
}
