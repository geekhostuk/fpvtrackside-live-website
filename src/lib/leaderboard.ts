import type { PilotSummary, RaceSummary } from '../data/compute'
import { toStringTime } from './format'

// Derives the per-pilot values the dashboard leaderboard renders — last lap +
// delta, best lap, best consecutive (PB), gap to the leader, and a lap-time
// sparkline — from a RaceSummary the data layer already computed.

export interface LbRow {
  ps: PilotSummary
  rank: number // 0-based
  pos: string
  dnf: boolean
  lapDone: number
  lapText: string
  holeshot: string | null
  lastLap: string
  delta: { text: string; good: boolean } | null
  best: string
  pb: string
  gapLeader: { text: string; kind: 'time' | 'laps' | 'leader' | 'dnf' }
  spark: string
  color: string
}

/** Lap split times (excluding holeshot) in lap order. */
function lapSplits(ps: PilotSummary): number[] {
  const out: number[] = []
  for (let i = 1; ; i++) {
    const v = ps['Lap ' + i]
    if (typeof v !== 'number') break
    out.push(v)
  }
  return out
}

function sparkline(splits: number[]): string {
  if (splits.length >= 2) {
    const mn = Math.min(...splits)
    const mx = Math.max(...splits)
    const rng = mx - mn || 1
    const step = 80 / (splits.length - 1)
    return splits
      .map((t, i) => `${(i * step).toFixed(1)},${(26 - ((t - mn) / rng) * 22 + 2).toFixed(1)}`)
      .join(' ')
  }
  if (splits.length === 1) return '0,15 80,15'
  return ''
}

export function buildLeaderboard(summary: RaceSummary): LbRow[] {
  const pbLaps = summary.PBLaps
  const target = summary.TargetLaps ?? summary.PBLaps
  const leader = summary.PilotSummaries[0]
  const leaderLaps = leader ? lapSplits(leader).length : 0
  const leaderTotal = leader ? leader.Total : 0

  return summary.PilotSummaries.map((ps, rank) => {
    const splits = lapSplits(ps)
    const done = splits.length
    const dnf = ps.Position === 'DNF'
    const last = done > 0 ? splits[done - 1] : null
    const prev = done > 1 ? splits[done - 2] : null

    let delta: LbRow['delta'] = null
    if (last != null && prev != null) {
      const d = last - prev
      delta = { text: (d < 0 ? '−' : '+') + toStringTime(Math.abs(d)), good: d < 0 }
    }

    const consec = ps['BestConsecutive' + pbLaps]
    const hs = ps['HS']

    let gapLeader: LbRow['gapLeader']
    if (rank === 0) {
      gapLeader = { text: 'Leader', kind: 'leader' }
    } else if (dnf) {
      gapLeader = { text: 'DNF', kind: 'dnf' }
    } else if (done === leaderLaps && Number.isFinite(ps.Total) && Number.isFinite(leaderTotal)) {
      gapLeader = { text: '+' + toStringTime(ps.Total - leaderTotal), kind: 'time' }
    } else {
      const d = leaderLaps - done
      gapLeader = { text: '+' + d + ' Lap' + (d === 1 ? '' : 's'), kind: 'laps' }
    }

    return {
      ps,
      rank,
      pos: dnf ? '—' : String(rank + 1),
      dnf,
      lapDone: done,
      lapText: `${Math.min(done, target)}/${target}`,
      holeshot: typeof hs === 'number' ? toStringTime(hs) : null,
      lastLap: last != null ? toStringTime(last) : '—',
      delta,
      best: typeof ps.BestLap === 'number' ? toStringTime(ps.BestLap) : '—',
      pb: typeof consec === 'number' ? `${pbLaps}L ${toStringTime(consec)}` : '—',
      gapLeader,
      spark: sparkline(splits),
      color: ps.ChannelColor,
    }
  })
}

/** Fastest single lap across a race, with the pilot who set it. */
export function fastestLap(summary: RaceSummary): { time: string; pilot: string } | null {
  let best = Infinity
  let name = ''
  for (const ps of summary.PilotSummaries) {
    if (typeof ps.BestLap === 'number' && ps.BestLap < best) {
      best = ps.BestLap
      name = ps.Name
    }
  }
  return best < Infinity ? { time: toStringTime(best), pilot: name } : null
}
