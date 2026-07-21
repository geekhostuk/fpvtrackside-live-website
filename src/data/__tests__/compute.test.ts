// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest'
import { EventManager } from '../eventManager'
import { getLapCounts, getLapRecords, getPoints, getRaceSummary } from '../compute'
import { installFetch } from './fixture'

const EVENT_DIR = 'events/e1'

beforeAll(() => {
  installFetch()
})

describe('EventManager data access', () => {
  it('excludes pilots with no channel assignment', async () => {
    const em = new EventManager(EVENT_DIR)
    const pilots = await em.GetPilots()
    expect(pilots.map((p) => p.Name).sort()).toEqual(['Alice', 'Bob'])
  })

  it('assigns distinct channel colours by interference stepping', async () => {
    const em = new EventManager(EVENT_DIR)
    const c1 = await em.GetChannel('c1')
    const c2 = await em.GetChannel('c2')
    expect(c1?.Color).toBe('#ff0000')
    expect(c2?.Color).toBe('#00ff00')
  })

  it('walks rounds to find the live current race', async () => {
    const em = new EventManager(EVENT_DIR)
    const pcn = await em.GetPrevCurrentNextRace()
    expect(pcn.CurrentRace?.ID).toBe('r1')
  })
})

describe('race summary (live positions + best consecutive)', () => {
  it('computes per-lap splits, best consecutive and live order', async () => {
    const em = new EventManager(EVENT_DIR)
    const race = await em.GetRace('r1')
    const summary = await getRaceSummary(em, race!)
    expect(summary).not.toBeNull()

    const alice = summary!.PilotSummaries.find((p) => p.Name === 'Alice')!
    const bob = summary!.PilotSummaries.find((p) => p.Name === 'Bob')!

    // Alice leads: she has reached the furthest sector.
    expect(summary!.PilotSummaries[0].Name).toBe('Alice')
    expect(alice.Position).toBe(1)
    expect(bob.Position).toBe(2)

    // Channel labels & colours
    expect(alice.Channel).toBe('R1')
    expect(alice.ChannelColor).toBe('#ff0000')

    // Lap splits recorded
    expect(alice['Lap 1']).toBe(2.0)
    expect(alice['Lap 2']).toBe(2.5)
    expect(alice['Lap 3']).toBeCloseTo(2.2, 5)
    expect(alice['HS']).toBe(1.0)

    // Best consecutive 2 laps: Alice 2.0+2.5 = 4.5; Bob 2.1+2.3 = 4.4
    expect(alice['BestConsecutive2']).toBeCloseTo(4.5, 5)
    expect(bob['BestConsecutive2']).toBeCloseTo(4.4, 5)

    // Best single lap
    expect(alice.BestLap).toBe(2.0)
  })
})

describe('lap records', () => {
  it('ranks only pilots with a full lap set and totals correctly', async () => {
    const em = new EventManager(EVENT_DIR)
    const records = await getLapRecords(em, 2, 3)
    const alice = records.find((r) => r.pilot.Name === 'Alice')!
    const bob = records.find((r) => r.pilot.Name === 'Bob')!

    const total = (laps: { LengthSeconds: number }[]) =>
      laps.reduce((s, l) => s + l.LengthSeconds, 0)

    // Alice: full 3 laps = 6.7, PB 2 laps = 4.5, holeshot = 1.0
    expect(total(alice.laps)).toBeCloseTo(6.7, 5)
    expect(total(alice.lap)).toBeCloseTo(4.5, 5)
    expect(total(alice.holeshot)).toBeCloseTo(1.0, 5)

    // Bob never completed 3 laps → no 3-lap record
    expect(bob.laps.length).toBe(0)
  })
})

describe('lap counts', () => {
  it('counts non-holeshot laps per pilot per round', async () => {
    const em = new EventManager(EVENT_DIR)
    const records = await getLapCounts(em)
    const alice = records.find((r) => r.pilot.Name === 'Alice')!
    const bob = records.find((r) => r.pilot.Name === 'Bob')!
    expect(alice.total).toBe(3)
    expect(bob.total).toBe(2)
    expect(alice['R1']).toBe(3)
    expect(bob['R1']).toBe(2)
  })
})

describe('championship points', () => {
  it('accumulates round points with a per-round running total', async () => {
    const em = new EventManager(EVENT_DIR)
    const rounds = await em.GetRounds((r) => r.EventType === 'Race')
    const records = await getPoints(em, rounds)
    const p1 = records.find((r) => r.pilot.Name === 'Alice')!
    const p2 = records.find((r) => r.pilot.Name === 'Bob')!

    expect(p1['R2']).toBe(100)
    expect(p1['total_R2']).toBe(100)
    expect(p1.lastTotal).toBe(100)
    expect(p2.lastTotal).toBe(50)
  })
})
