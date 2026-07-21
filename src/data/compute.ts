import { EventManager, MAX, NEVER } from './eventManager'
import type { Guid, Lap, Pilot, Race, Round } from './types'

// Higher-level, view-facing computations ported from Formatter.js / EventManager.js:
// per-race live summaries, event lap records, lap counts, and championship points.
// Kept separate from EventManager so the port of the raw data model stays small.

export interface LapRecord {
  pilot: Pilot
  holeshot: Lap[]
  lap: Lap[]
  laps: Lap[]
  race: Lap[]
}

export interface PilotSummary {
  ID: Guid
  Name: string
  Position: number | 'DNF'
  Points: number
  Channel: string
  ChannelColor: string
  Frequency: number
  Band: string
  ChNumber: number
  ShortBand: string
  BestLap?: number
  Total: number
  // Dynamic keys: "Lap 1".."Lap N", "HS", "BestConsecutive<N>".
  [key: string]: unknown
}

export interface RaceSummary {
  RaceID: Guid
  RoundNumber: number
  RaceNumber: number
  EventType: string
  RaceStart?: string
  RaceEnd?: string | null
  RaceTime: number
  Remaining: number
  MaxLength: number
  PBLaps: number
  TargetLaps?: number
  Bracket?: string
  PilotSummaries: PilotSummary[]
}

export interface RoundTableRecord {
  pilot: Pilot
  total: number
  bracket?: string
  lastTotal?: number
  [key: string]: unknown // "<EventType[0]><RoundNumber>", "total_<..>", "RRO_<..>"
}

/** Best times per pilot across the whole event (holeshot / PB-laps / race-laps / full race). */
export async function getLapRecords(
  em: EventManager,
  pbLaps: number,
  lapCount: number,
  wherePilot: ((p: Pilot) => boolean) | null = null,
): Promise<LapRecord[]> {
  const records: LapRecord[] = []
  const pilots = await em.GetPilots()
  const races = await em.GetRaces((r) => r.Valid)
  const raceLapsTarget = lapCount + 1 // hasHoleshot === true in the original

  for (const pilot of pilots) {
    if (wherePilot != null && !wherePilot(pilot)) continue

    const record: LapRecord = { pilot, holeshot: [], lap: [], laps: [], race: [] }

    for (const race of races) {
      if (!em.RaceHasPilot(race, pilot.ID)) continue

      const raceLaps = em.GetValidLapsPilot(race, pilot.ID)
      const nonHoleshots = em.ExcludeHoleshot(raceLaps)
      const holeshot = [em.GetHoleshot(raceLaps)].filter(Boolean) as Lap[]
      const lap = em.BestConsecutive(nonHoleshots, pbLaps)
      const laps = em.BestConsecutive(nonHoleshots, lapCount)
      const raceTime = raceLaps.length === raceLapsTarget ? raceLaps : []

      if (em.TotalTime(holeshot) < em.TotalTime(record.holeshot)) record.holeshot = holeshot
      if (em.TotalTime(lap) < em.TotalTime(record.lap)) record.lap = lap
      if (em.TotalTime(laps) < em.TotalTime(record.laps)) record.laps = laps
      if (em.TotalTime(raceTime) < em.TotalTime(record.race)) record.race = raceTime
    }
    records.push(record)
  }
  return records
}

/** Total (non-holeshot) laps flown per pilot, broken down by round. */
export async function getLapCounts(em: EventManager): Promise<RoundTableRecord[]> {
  const records: RoundTableRecord[] = []
  const pilots = await em.GetPilots()
  const races = await em.GetRaces((r) => r.Valid)
  const rounds = await em.GetRounds()

  for (const pilot of pilots) {
    const record: RoundTableRecord = { pilot, total: 0 }
    for (const round of rounds) {
      const roundName = round.EventType[0] + round.RoundNumber
      const roundRaces = races.filter((r) => r.Round === round.ID)
      for (const race of roundRaces) {
        if (!em.RaceHasPilot(race, pilot.ID)) continue
        const raceLaps = em.GetValidLapsPilot(race, pilot.ID)
        const count = em.ExcludeHoleshot(raceLaps).length
        record[roundName] = count
        record.total += count
      }
    }
    records.push(record)
  }
  return records
}

/** Championship points per pilot with per-round subtotals, drop-worst and roll-over. */
export async function getPoints(
  em: EventManager,
  rounds: Round[],
): Promise<RoundTableRecord[]> {
  const records: RoundTableRecord[] = []
  const pilots = await em.GetPilots()
  const races = await em.GetRaces((r) => r != null && r.Valid)

  for (const pilot of pilots) {
    const record: RoundTableRecord = { pilot, total: 0, bracket: 'none' }
    let totalName = 'total'
    let worstResult = 100000

    for (const round of rounds) {
      const roundName = round.EventType[0] + round.RoundNumber
      const pointSummary = round.PointSummary
      const roundRaces = races.filter((r) => r.Round === round.ID)

      for (const race of roundRaces) {
        if (!em.RaceHasPilot(race, pilot.ID)) continue
        if (record.bracket === 'none') record.bracket = race.Bracket
        const result = await em.GetPilotResult(race.ID, pilot.ID)
        if (result != null) {
          if (worstResult > result.Points) worstResult = result.Points
          record[roundName] = result.Points
          record[totalName] = (record[totalName] as number) + result.Points
        } else {
          worstResult = 0
        }
      }

      if (pointSummary != null) {
        let rroResult = null
        const rro = await em.GetGeneralResults(
          (r) => r.ResultType === 'RoundRollOver' && r.Round === round.ID && r.Pilot === pilot.ID,
        )
        if (rro.length === 1) rroResult = rro[0]
        if (rroResult != null && worstResult > rroResult.Points) worstResult = rroResult.Points
        if (pointSummary.DropWorstRound && worstResult < 10000) record.total -= worstResult

        totalName = 'total_' + roundName
        record[totalName] = record.total
        record.lastTotal = record.total
        record.total = 0

        if (rroResult != null) {
          record['RRO_' + roundName] = rroResult.Points
          record.total += rroResult.Points
        }
      }
      totalName = 'total'
    }

    if (record.total > 0 && record.lastTotal === 0) record.lastTotal = record.total
    records.push(record)
  }
  return records
}

/** Live per-race summary: positions, per-lap splits and best-consecutive times. */
export async function getRaceSummary(em: EventManager, race: Race): Promise<RaceSummary | null> {
  const event = await em.GetEvent()
  if (!event) return null
  const round = await em.GetRound(race.Round)
  const targetLength = em.TimeSpanToSeconds(event.RaceLength)

  const start = Date.parse(race.Start ?? '')
  const now = Date.now()
  const raceTime = now - start

  const summary: RaceSummary = {
    RaceID: race.ID,
    RoundNumber: round?.RoundNumber ?? 0,
    RaceNumber: race.RaceNumber,
    EventType: round?.EventType ?? '',
    RaceStart: race.Start,
    RaceEnd: race.End,
    RaceTime: raceTime / 1000,
    Remaining: targetLength - raceTime / 1000,
    MaxLength: targetLength,
    PBLaps: event.PBLaps,
    TargetLaps: race.TargetLaps,
    Bracket: race.Bracket,
    PilotSummaries: [],
  }

  for (const pilotChannel of race.PilotChannels) {
    const pilotId = pilotChannel.Pilot
    const pilot = await em.GetPilot(pilotId)
    const laps = em.GetValidLapsPilot(race, pilotId)
    const result = await em.GetPilotResult(race.ID, pilotId)
    const channel = await em.GetChannel(pilotChannel.Channel)
    if (!pilot || !channel) continue

    const ps: PilotSummary = {
      ID: pilotId,
      Name: pilot.Name,
      Position: 0,
      Points: 0,
      Channel: `${channel.ShortBand}${channel.Number}`,
      ChannelColor: channel.Color ?? '#888',
      Frequency: channel.Frequency,
      Band: channel.Band ?? '',
      ChNumber: channel.Number,
      ShortBand: channel.ShortBand,
      Total: em.TotalTime(laps),
    }

    if (result != null) {
      ps.Position = result.Position
      ps.Points = result.Points
    }

    const bestLap = em.BestLap(laps)
    if (bestLap < 100000) ps.BestLap = bestLap

    const nonHoleshots = em.ExcludeHoleshot(laps)
    const pbLaps = em.BestConsecutive(nonHoleshots, event.PBLaps)
    if (pbLaps.length > 0) ps['BestConsecutive' + event.PBLaps] = em.TotalTime(pbLaps)

    const targetLaps = em.BestConsecutive(nonHoleshots, event.TargetLaps ?? event.PBLaps)
    if (targetLaps.length > 0) ps['BestConsecutive' + race.TargetLaps] = em.TotalTime(targetLaps)

    for (const lap of laps) {
      const lapName = lap.LapNumber === 0 ? 'HS' : 'Lap ' + lap.LapNumber
      ps[lapName] = lap.LengthSeconds
    }

    if (result != null) {
      ps.Position = result.DNF ? 'DNF' : result.Position
      ps.Points = result.Points
    }

    summary.PilotSummaries.push(ps)
  }

  // Race still running (no end time): derive live positions from detections.
  if (race.End == null || race.End === NEVER) {
    const positions = em.CalculatePositions(race)
    for (const ps of summary.PilotSummaries) {
      ps.Position = 1 + positions.indexOf(ps.ID)
    }
  }

  summary.PilotSummaries.sort((a, b) => {
    const pa = typeof a.Position === 'number' ? a.Position : MAX
    const pb = typeof b.Position === 'number' ? b.Position : MAX
    const diff = pa - pb
    return diff === 0 ? a.Frequency - b.Frequency : diff
  })

  return summary
}
