// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { buildSnapshot, type Snapshot } from '../../data/useLiveEvent'
import { installFetch } from '../../data/__tests__/fixture'
import { LiveView } from '../LiveView'
import { RaceView } from '../RaceView'
import { StandingsView } from '../StandingsView'
import { RecordsView } from '../RecordsView'

let snap: Snapshot

beforeAll(async () => {
  installFetch()
  snap = (await buildSnapshot('events/e1'))!
})

describe('views render against real computed data', () => {
  it('LiveView shows the live race, pilots and up-next', () => {
    const html = renderToStaticMarkup(<LiveView snap={snap} />)
    expect(html).toContain('Alice')
    expect(html).toContain('Bob')
    expect(html).toContain('R1')
    expect(html).toContain('Race in progress')
    expect(html).toContain('Up Next')
  })

  it('RaceView shows lap-split columns', () => {
    const html = renderToStaticMarkup(<RaceView snap={snap} />)
    expect(html).toContain('Lap Splits')
    expect(html).toContain('Alice')
    expect(html).toContain('Lap 3')
  })

  it('StandingsView renders points by default', () => {
    const html = renderToStaticMarkup(<StandingsView snap={snap} />)
    expect(html).toContain('Standings')
    expect(html).toContain('Alice')
  })

  it('RecordsView ranks pilots with full lap sets', () => {
    const html = renderToStaticMarkup(<RecordsView snap={snap} />)
    expect(html).toContain('Lap Records')
    expect(html).toContain('Alice')
    // Bob has no 3-lap set → not ranked in the records table body
  })
})
