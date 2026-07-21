// TypeScript shapes for the JSON files FPVTrackside writes to disk and serves.
// Field names mirror the C# DB.JSON models exactly — do not rename them; the
// data layer reads these keys straight off the wire. Most collections are
// serialized as arrays; single objects (Event, Race) come wrapped in a
// one-element array, which the accessor unwraps.

export type Guid = string

/** events/<id>/Event.json (wrapped in a 1-element array on disk). */
export interface FpvEvent {
  ID: Guid
  Name?: string
  EventType?: string // "Race", "TimeTrial", "Practice", ...
  Laps: number
  PBLaps: number
  TargetLaps?: number
  RaceLength?: string // "HH:MM:SS.fff"
  PrimaryTimingSystemLocation?: string // "Holeshot" | "EndOfLap" | ...
  LastOpened?: string
  Channels: Guid[]
  ChannelColors: string[]
  PilotChannels: PilotChannel[]
  Races: Guid[]
}

export interface PilotChannel {
  ID?: Guid
  Pilot: Guid
  Channel: Guid
}

/** events/<id>/Pilots.json */
export interface Pilot {
  ID: Guid
  Name: string
}

/** events/<id>/Rounds.json */
export interface Round {
  ID: Guid
  Order: number
  RoundNumber: number
  EventType: string
  Valid: boolean
  PointSummary?: PointSummary | null
}

export interface PointSummary {
  DropWorstRound?: boolean
}

/** httpfiles/Channels.json (reference data shipped with FPVTrackside). */
export interface Channel {
  ID: Guid
  Band?: string
  ShortBand: string
  Number: number
  Frequency: number
  /** Assigned at read time by EventManager, not present on disk. */
  Color?: string
}

/** events/<id>/<raceId>/Race.json (wrapped in a 1-element array on disk). */
export interface Race {
  ID: Guid
  RaceNumber: number
  Round: Guid
  Valid: boolean
  Start?: string
  End?: string | null
  TargetLaps?: number
  Bracket?: string
  PrimaryTimingSystemLocation?: string
  PilotChannels: PilotChannel[]
  Laps: Lap[]
  Detections: Detection[]
}

export interface Lap {
  ID?: Guid
  Detection: Guid
  LapNumber: number
  LengthSeconds: number
  EndTime?: string
  /** Resolved from Detections at read time (mirrors EventManager.js). */
  detectionObject?: Detection | null
}

export interface Detection {
  ID: Guid
  Pilot: Guid
  Valid: boolean
  Time?: string
  RaceSector?: number
}

/** events/<id>/<raceId>/Result.json */
export interface RaceResult {
  Pilot: Guid
  Valid: boolean
  Position: number
  Points: number
  DNF: boolean
}

/** events/<id>/Results.json (general results, e.g. RoundRollOver). */
export interface GeneralResult {
  ResultType: string
  Round: Guid
  Pilot: Guid
  Points: number
}

/** The prev/current/next pointer used by the live pit-screen view. */
export interface PrevCurrentNext {
  PreviousRace?: Race | null
  CurrentRace?: Race | null
  NextRace?: Race | null
}
