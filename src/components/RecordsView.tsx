import type { Lap } from '../data/types'
import type { Snapshot } from '../data/useLiveEvent'
import { toStringTime } from '../lib/format'

/** Event-wide best times per pilot: holeshot, PB laps, race laps, full race. */
export function RecordsView({ snap }: { snap: Snapshot }) {
  const { records, pbLaps, lapCount, showPB, showHoleshot, showRaceTime } = snap.lapRecords
  const ranked = records.filter((r) => sumLaps(r.laps) !== null)

  return (
    <div className="tab-main">
      <div className="section-title">
        <h2>Lap Records</h2>
      </div>

      {ranked.length === 0 ? (
        <div className="placeholder">
          <h2>No records yet</h2>
          <p>Records populate as pilots put in clean laps.</p>
        </div>
      ) : (
        <div className="card tablewrap">
          <table className="data">
            <thead>
              <tr>
                <th>Pos</th>
                <th className="th-name">Pilot</th>
                {showHoleshot && <th>Holeshot</th>}
                {showPB && (
                  <th>
                    {pbLaps} Lap{pbLaps === 1 ? '' : 's'}
                  </th>
                )}
                <th>
                  {lapCount} Lap{lapCount === 1 ? '' : 's'}
                </th>
                {showRaceTime && <th>Race Time</th>}
              </tr>
            </thead>
            <tbody>
              {ranked.map((r, i) => (
                <tr key={r.pilot.ID}>
                  <td>
                    <span className={`pos-badge ${i === 0 ? 'pos-badge--1' : ''}`}>{i + 1}</span>
                  </td>
                  <td className="txt">{r.pilot.Name}</td>
                  {showHoleshot && <td>{fmt(r.holeshot)}</td>}
                  {showPB && <td>{fmt(r.lap)}</td>}
                  <td className="total-col">{fmt(r.laps)}</td>
                  {showRaceTime && <td>{fmt(r.race)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function sumLaps(laps: Lap[]): number | null {
  if (!laps || laps.length === 0) return null
  let t = 0
  for (const l of laps) t += l.LengthSeconds
  return t
}

function fmt(laps: Lap[]): string {
  const t = sumLaps(laps)
  return t === null ? '' : toStringTime(t)
}
