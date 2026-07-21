import { useState } from 'react'
import type { Snapshot } from '../data/useLiveEvent'
import { RoundTable } from './RoundTable'

type Mode = 'points' | 'laps'

/** Event standings: championship points, or total laps flown, by round. */
export function StandingsView({ snap }: { snap: Snapshot }) {
  const hasPoints = snap.points.records.some((r) => (r.total ?? 0) !== 0 || r.lastTotal)
  const [mode, setMode] = useState<Mode>(hasPoints ? 'points' : 'laps')

  const active = mode === 'points' ? snap.points : snap.lapCounts

  return (
    <div className="tab-main">
      <div className="section-title">
        <h2>Standings</h2>
        <div className="seg" role="group" aria-label="Standings mode" style={{ marginLeft: 'auto' }}>
          <button aria-pressed={mode === 'points'} onClick={() => setMode('points')}>
            Points
          </button>
          <button aria-pressed={mode === 'laps'} onClick={() => setMode('laps')}>
            Lap Counts
          </button>
        </div>
      </div>

      {active.records.length === 0 || active.rounds.length === 0 ? (
        <div className="placeholder">
          <h2>Nothing yet</h2>
          <p>
            {mode === 'points'
              ? 'Standings build up as race results come in.'
              : 'Lap counts appear once pilots start flying.'}
          </p>
        </div>
      ) : (
        <RoundTable rounds={active.rounds} records={active.records} />
      )}
    </div>
  )
}
