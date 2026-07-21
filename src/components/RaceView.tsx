import type { PilotSummary, RaceSummary } from '../data/compute'
import type { Snapshot } from '../data/useLiveEvent'
import { toClock, toStringTime } from '../lib/format'
import { isLive, isStarted, raceName, remainingSeconds } from '../lib/race'
import { useNow } from '../lib/useNow'

/** Full lap-by-lap splits for the race in focus, updating live as laps land. */
export function RaceView({ snap }: { snap: Snapshot }) {
  const now = useNow()
  const race = snap.current ?? snap.next ?? snap.previous
  if (!race) {
    return (
      <div className="tab-main">
        <div className="placeholder">
          <h2>No race in focus</h2>
          <p>Lap splits appear here once a race is under way.</p>
        </div>
      </div>
    )
  }

  const live = isLive(race)
  const remaining = remainingSeconds(race, now)
  const maxLaps = maxLapNumber(race)

  return (
    <div className="tab-main">
      <div className="section-title">
        <h2>{raceName(race)} — Lap Splits</h2>
        {live && Number.isFinite(remaining) && (
          <span className="sub" style={{ color: 'var(--tw-pink)' }}>
            {toClock(remaining)} left
          </span>
        )}
      </div>

      {!isStarted(race) ? (
        <div className="placeholder">
          <h2>Not started</h2>
          <p>Pilots and channels are set — splits fill in live once the race begins.</p>
        </div>
      ) : (
        <div className="card tablewrap">
          <table className="data">
            <thead>
              <tr>
                <th>Pos</th>
                <th className="th-name">Pilot</th>
                <th>Ch</th>
                {Array.from({ length: maxLaps }, (_, i) => (
                  <th key={i}>Lap {i + 1}</th>
                ))}
                <th>Best {race.PBLaps}</th>
              </tr>
            </thead>
            <tbody>
              {race.PilotSummaries.map((p) => (
                <SplitRow key={p.ID} p={p} maxLaps={maxLaps} pbLaps={race.PBLaps} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function SplitRow({ p, maxLaps, pbLaps }: { p: PilotSummary; maxLaps: number; pbLaps: number }) {
  const pos = typeof p.Position === 'number' ? p.Position : 0
  const dnf = p.Position === 'DNF'
  const consec = p['BestConsecutive' + pbLaps]
  return (
    <tr>
      <td>
        <span className={`pos-badge ${pos === 1 ? 'pos-badge--1' : ''}`}>
          {dnf ? 'DNF' : pos > 0 ? pos : '—'}
        </span>
      </td>
      <td className="txt">
        <span className="chan-dot" style={{ background: p.ChannelColor }} />
        {p.Name}
      </td>
      <td>{p.Channel}</td>
      {Array.from({ length: maxLaps }, (_, i) => {
        const lap = p['Lap ' + (i + 1)]
        return <td key={i}>{typeof lap === 'number' ? toStringTime(lap) : ''}</td>
      })}
      <td className="total-col">{typeof consec === 'number' ? toStringTime(consec) : ''}</td>
    </tr>
  )
}

function maxLapNumber(race: RaceSummary): number {
  let max = 0
  for (const p of race.PilotSummaries) {
    let count = 0
    for (const key of Object.keys(p)) if (key.startsWith('Lap ')) count++
    max = Math.max(max, count)
  }
  return max
}
