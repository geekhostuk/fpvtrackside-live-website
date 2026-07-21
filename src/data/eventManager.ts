import { getJSON } from './api'
import type {
  Channel,
  Detection,
  FpvEvent,
  GeneralResult,
  Guid,
  Lap,
  Pilot,
  PrevCurrentNext,
  Race,
  RaceResult,
  Round,
} from './types'

// Faithful port of FPVTrackside's httpfiles/EventManager.js. The algorithms
// (best-consecutive laps, lap records, points with drop-worst-round + RRO,
// live position calculation, channel-colour assignment) are reproduced exactly
// so this site's numbers match the built-in one. Presentation lives elsewhere.
//
// Each poll builds a fresh EventManager with its own text cache: files are
// fetched once per snapshot but re-parsed per access, so in-place sorts and the
// detectionObject/Color mutations below never leak across calls — matching the
// original Accessor's parse-per-read semantics.

const NEVER = '0001/01/01 0:00:00'
const MAX = Number.MAX_SAFE_INTEGER

export class EventManager {
  private eventDir: string
  private textCache = new Map<string, string>()

  constructor(eventDir: string) {
    this.eventDir = eventDir
  }

  /** Fetch a JSON file once per snapshot, but parse a fresh copy every call. */
  private async fetchJSON<T>(path: string): Promise<T> {
    let text = this.textCache.get(path)
    if (text === undefined) {
      const value = await getJSON<T>(path)
      text = JSON.stringify(value)
      this.textCache.set(path, text)
    }
    return JSON.parse(text) as T
  }

  private ev(path: string) {
    return `${this.eventDir}/${path}`
  }

  async GetEvent(): Promise<FpvEvent | null> {
    const arr = await this.fetchJSON<FpvEvent[]>(this.ev('Event.json'))
    return arr?.[0] ?? null
  }

  async GetPilots(): Promise<Pilot[]> {
    const event = await this.GetEvent()
    if (!event) return []
    const all = await this.fetchJSON<Pilot[]>(this.ev('Pilots.json'))
    const out: Pilot[] = []
    for (const pilot of all) {
      if (event.PilotChannels.some((pc) => pc.Pilot === pilot.ID)) out.push(pilot)
    }
    return out
  }

  async GetRounds(where: ((r: Round) => boolean) | null = null): Promise<Round[]> {
    const all = await this.fetchJSON<Round[]>(this.ev('Rounds.json'))
    all.sort((a, b) => (a == null || b == null ? 0 : a.Order - b.Order))
    return all.filter((r) => r && r.Valid && (where == null || where(r)))
  }

  async GetRace(id: Guid): Promise<Race | null> {
    const arr = await this.fetchJSON<Race[]>(this.ev(`${id}/Race.json`))
    return arr?.length ? arr[0] : null
  }

  async GetRaces(where: ((r: Race) => boolean) | null = null): Promise<Race[]> {
    const event = await this.GetEvent()
    if (!event?.Races) return []
    const out: Race[] = []
    for (const id of event.Races) {
      const race = await this.GetRace(id)
      if (!race) continue
      if (where == null || where(race)) out.push(race)
    }
    return out
  }

  RaceHasPilot(race: Race, pilotId: Guid): boolean {
    return race.PilotChannels.some((pc) => pc.Pilot === pilotId)
  }

  GetValidLaps(race: Race): Lap[] {
    const out: Lap[] = []
    for (const lap of race.Laps) {
      if (lap.detectionObject == null) lap.detectionObject = this.GetDetection(race, lap)
      if (lap.detectionObject == null) continue
      if (lap.detectionObject.Valid === false) continue
      if (lap.LengthSeconds <= 0) continue
      out.push(lap)
    }
    out.sort((a, b) => Date.parse(a.EndTime ?? '') - Date.parse(b.EndTime ?? ''))
    return out
  }

  GetValidLapsPilot(race: Race, pilotId: Guid, maxLapNumber = 999): Lap[] {
    return this.GetValidLaps(race).filter(
      (lap) => lap.detectionObject?.Pilot === pilotId && lap.LapNumber <= maxLapNumber,
    )
  }

  GetDetection(race: Race, lap: Lap): Detection | null {
    return race.Detections.find((d) => d.ID === lap.Detection) ?? null
  }

  GetHoleshot(validLaps: Lap[]): Lap | null {
    return validLaps.find((l) => l.LapNumber === 0) ?? null
  }

  ExcludeHoleshot(validLaps: Lap[]): Lap[] {
    return validLaps.filter((l) => l.LapNumber !== 0)
  }

  /** Fastest window of `consecutive` laps. Returns the laps making up that window. */
  BestConsecutive(validLaps: Lap[], consecutive: number): Lap[] {
    let best: Lap[] = []
    let bestTime = 10000
    const laps = [...validLaps].sort((a, b) => a.LapNumber - b.LapNumber)
    for (let i = 0; i <= laps.length - consecutive; i++) {
      const current = laps.slice(i, i + consecutive)
      if (current.length !== consecutive) continue
      const time = this.TotalTime(current)
      if (best.length === 0 || time < bestTime) {
        best = current
        bestTime = time
      }
    }
    return best
  }

  /** Sum of lap lengths; MAX for an empty/holey set (so "no time" sorts last). */
  TotalTime(validLaps: Lap[] | null): number {
    if (validLaps == null || validLaps.length === 0) return MAX
    let total = 0
    for (const lap of validLaps) {
      if (lap == null) return MAX
      total += lap.LengthSeconds
    }
    return total
  }

  BestLap(validLaps: Lap[] | null): number {
    if (validLaps == null || validLaps.length === 0) return MAX
    let min = MAX
    for (const lap of validLaps) {
      if (lap.LapNumber === 0) continue
      min = Math.min(min, lap.LengthSeconds)
    }
    return min
  }

  async GetRound(roundId: Guid): Promise<Round | null> {
    const rounds = await this.GetRounds()
    return rounds.find((r) => r.ID === roundId) ?? null
  }

  async GetRoundRaces(roundId: Guid): Promise<Race[]> {
    const races = await this.GetRaces((r) => r.Round === roundId && r.Valid)
    races.sort((a, b) => (a == null || b == null ? 0 : a.RaceNumber - b.RaceNumber))
    return races
  }

  async GetPilot(id: Guid): Promise<Pilot | null> {
    const pilots = await this.fetchJSON<Pilot[]>(this.ev('Pilots.json'))
    return pilots.find((p) => p.ID === id) ?? null
  }

  async GetChannels(): Promise<Channel[]> {
    return this.fetchJSON<Channel[]>('httpfiles/Channels.json')
  }

  async GetEventChannels(): Promise<Channel[]> {
    const event = await this.GetEvent()
    const channels = await this.GetChannels()
    if (!event) return []
    const out = channels.filter((c) => event.Channels.includes(c.ID))
    out.sort((a, b) => a.Frequency - b.Frequency)
    return out
  }

  /** Resolve a channel and assign its display colour exactly as EventManager.js. */
  async GetChannel(id: Guid): Promise<Channel | null> {
    const event = await this.GetEvent()
    if (!event) return null
    const channelColors = event.ChannelColors
    const eventChannels = await this.GetEventChannels()

    let lastChannel: Channel | null = null
    let colorIndex = 0
    for (let i = 0; i < eventChannels.length; i++) {
      const channel = eventChannels[i]
      if (i > 0 && !this.InterferesWith(channel, lastChannel)) {
        colorIndex = (colorIndex + 1) % channelColors.length
      }
      if (channel.ID === id) {
        channel.Color = channelColors[colorIndex]
        return channel
      }
      lastChannel = channel
    }
    return null
  }

  InterferesWith(a: Channel | null, b: Channel | null): boolean {
    if (a == null || b == null) return false
    return Math.abs(a.Frequency - b.Frequency) < 15
  }

  async GetResults(raceID: Guid): Promise<RaceResult[]> {
    return this.fetchJSON<RaceResult[]>(this.ev(`${raceID}/Result.json`))
  }

  async GetPilotResult(raceID: Guid, pilotID: Guid): Promise<RaceResult | null> {
    const results = await this.GetResults(raceID)
    if (!results) return null
    return results.find((r) => r.Pilot === pilotID && r.Valid) ?? null
  }

  async GetGeneralResults(
    where: ((r: GeneralResult) => boolean) | null = null,
  ): Promise<GeneralResult[]> {
    const results = await this.fetchJSON<GeneralResult[]>(this.ev('Results.json'))
    return results.filter((r) => where == null || where(r))
  }

  TimeSpanToSeconds(timespan: string | undefined): number {
    if (!timespan) return 0
    const c = timespan.split(':')
    if (c.length === 3) return 3600 * parseInt(c[0]) + 60 * parseInt(c[1]) + parseFloat(c[2])
    return 0
  }

  /**
   * Live position order (used mid-race, before results exist) from detections:
   * whoever has reached the furthest race sector leads, ties broken by earliest
   * time. Note: EventManager.js sorts here too, but its comparator returns
   * undefined for unequal sectors (a no-op), so this is a deliberate correction
   * that only affects the transient in-progress ordering.
   */
  CalculatePositions(race: Race): Guid[] {
    const detections = [...race.Detections].sort((a, b) => {
      const bySector = (b.RaceSector ?? 0) - (a.RaceSector ?? 0)
      if (bySector !== 0) return bySector
      return Date.parse(a.Time ?? '') - Date.parse(b.Time ?? '')
    })
    const out: Guid[] = []
    for (const d of detections) {
      if (!d.Valid) continue
      if (!out.includes(d.Pilot)) out.push(d.Pilot)
    }
    return out
  }

  /** Walk rounds/races in order to find the previous, current and next race. */
  async GetPrevCurrentNextRace(): Promise<PrevCurrentNext> {
    const out: PrevCurrentNext = {}
    const rounds = await this.GetRounds((r) => r.Valid)
    let last: Race | null = null
    let lastLast: Race | null = null
    let returnNext = false

    for (const round of rounds) {
      const races = await this.GetRoundRaces(round.ID)
      for (const race of races) {
        if (!race.Valid) continue
        if (returnNext) {
          out.PreviousRace = lastLast
          out.CurrentRace = last
          out.NextRace = race
          return out
        }
        if (race.End == null || race.End === NEVER) returnNext = true
        lastLast = last
        last = race
      }
    }
    out.PreviousRace = lastLast
    out.CurrentRace = last
    return out
  }
}

export { NEVER, MAX }
