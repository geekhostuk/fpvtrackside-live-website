// A small but representative event used to validate the ported calculations.
// Alice (p1) flies a full 3-lap race; Bob (p2) only completes 2. Ghost (p3)
// is a pilot with no channel assignment (must be excluded from GetPilots).

export const fixture: Record<string, unknown> = {
  'httpfiles/Channels.json': [
    { ID: 'c1', Band: 'Raceband', ShortBand: 'R', Number: 1, Frequency: 5658 },
    { ID: 'c2', Band: 'Raceband', ShortBand: 'R', Number: 2, Frequency: 5695 },
  ],

  'events/e1/Event.json': [
    {
      ID: 'e1',
      Name: 'Test Cup',
      EventType: 'Race',
      Laps: 3,
      PBLaps: 2,
      TargetLaps: 3,
      RaceLength: '00:02:00',
      PrimaryTimingSystemLocation: 'Holeshot',
      LastOpened: '2026/07/21 10:00:00',
      Channels: ['c1', 'c2'],
      ChannelColors: ['#ff0000', '#00ff00'],
      PilotChannels: [
        { Pilot: 'p1', Channel: 'c1' },
        { Pilot: 'p2', Channel: 'c2' },
      ],
      Races: ['r1', 'r2'],
    },
  ],

  'events/e1/Pilots.json': [
    { ID: 'p1', Name: 'Alice' },
    { ID: 'p2', Name: 'Bob' },
    { ID: 'p3', Name: 'Ghost' },
  ],

  'events/e1/Rounds.json': [
    { ID: 'rd1', Order: 1, RoundNumber: 1, EventType: 'Race', Valid: true, PointSummary: null },
    {
      ID: 'rd2',
      Order: 2,
      RoundNumber: 2,
      EventType: 'Race',
      Valid: true,
      PointSummary: { DropWorstRound: false },
    },
  ],

  'events/e1/Results.json': [],

  // Race 1: live (no End). Alice 3 laps + holeshot, Bob 2 laps + holeshot.
  'events/e1/r1/Race.json': [
    {
      ID: 'r1',
      RaceNumber: 1,
      Round: 'rd1',
      Valid: true,
      Start: '2026/07/21 10:05:00',
      End: null,
      TargetLaps: 3,
      Bracket: 'None',
      PilotChannels: [
        { Pilot: 'p1', Channel: 'c1' },
        { Pilot: 'p2', Channel: 'c2' },
      ],
      Detections: [
        { ID: 'd_a0', Pilot: 'p1', Valid: true, Time: '2026/07/21 10:05:01', RaceSector: 0 },
        { ID: 'd_a1', Pilot: 'p1', Valid: true, Time: '2026/07/21 10:05:03', RaceSector: 1 },
        { ID: 'd_a2', Pilot: 'p1', Valid: true, Time: '2026/07/21 10:05:05.5', RaceSector: 2 },
        { ID: 'd_a3', Pilot: 'p1', Valid: true, Time: '2026/07/21 10:05:07.7', RaceSector: 3 },
        { ID: 'd_b0', Pilot: 'p2', Valid: true, Time: '2026/07/21 10:05:01.2', RaceSector: 0 },
        { ID: 'd_b1', Pilot: 'p2', Valid: true, Time: '2026/07/21 10:05:03.3', RaceSector: 1 },
        { ID: 'd_b2', Pilot: 'p2', Valid: true, Time: '2026/07/21 10:05:05.6', RaceSector: 2 },
      ],
      Laps: [
        { ID: 'l_a0', Detection: 'd_a0', LapNumber: 0, LengthSeconds: 1.0, EndTime: '2026/07/21 10:05:01' },
        { ID: 'l_a1', Detection: 'd_a1', LapNumber: 1, LengthSeconds: 2.0, EndTime: '2026/07/21 10:05:03' },
        { ID: 'l_a2', Detection: 'd_a2', LapNumber: 2, LengthSeconds: 2.5, EndTime: '2026/07/21 10:05:05.5' },
        { ID: 'l_a3', Detection: 'd_a3', LapNumber: 3, LengthSeconds: 2.2, EndTime: '2026/07/21 10:05:07.7' },
        { ID: 'l_b0', Detection: 'd_b0', LapNumber: 0, LengthSeconds: 1.2, EndTime: '2026/07/21 10:05:01.2' },
        { ID: 'l_b1', Detection: 'd_b1', LapNumber: 1, LengthSeconds: 2.1, EndTime: '2026/07/21 10:05:03.3' },
        { ID: 'l_b2', Detection: 'd_b2', LapNumber: 2, LengthSeconds: 2.3, EndTime: '2026/07/21 10:05:05.6' },
      ],
    },
  ],
  'events/e1/r1/Result.json': [],

  // Race 2: finished, with explicit results and championship points.
  'events/e1/r2/Race.json': [
    {
      ID: 'r2',
      RaceNumber: 1,
      Round: 'rd2',
      Valid: true,
      Start: '2026/07/21 10:15:00',
      End: '2026/07/21 10:17:00',
      TargetLaps: 3,
      Bracket: 'None',
      PilotChannels: [
        { Pilot: 'p1', Channel: 'c1' },
        { Pilot: 'p2', Channel: 'c2' },
      ],
      Detections: [],
      Laps: [],
    },
  ],
  'events/e1/r2/Result.json': [
    { Pilot: 'p1', Valid: true, Position: 1, Points: 100, DNF: false },
    { Pilot: 'p2', Valid: true, Position: 2, Points: 50, DNF: false },
  ],
}

/** Install a global.fetch that serves the fixture by request path. */
export function installFetch(map: Record<string, unknown> = fixture) {
  globalThis.fetch = (async (input: unknown) => {
    const raw = String(input)
    const path = raw.replace(/^https?:\/\/[^/]+/, '').replace(/^\/+/, '').replace(/\?.*$/, '')
    if (!(path in map)) {
      return { ok: false, status: 404, text: async () => '' } as Response
    }
    return { ok: true, status: 200, text: async () => JSON.stringify(map[path]) } as Response
  }) as typeof fetch
}
