import type { RaceSummary } from '../data/compute'
import { buildLeaderboard, type LbRow } from '../lib/leaderboard'
import { pickTextColor } from '../lib/color'

/** The live board: one channel-coloured card per pilot, ordered by position. */
export function Leaderboard({ summary }: { summary: RaceSummary }) {
  const rows = buildLeaderboard(summary)

  if (rows.length === 0) {
    return (
      <div className="card" style={{ padding: 24 }}>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>No pilots assigned to this race yet.</p>
      </div>
    )
  }

  return (
    <>
      <div className="lb-legend">
        <div style={{ width: 40, textAlign: 'center' }}>Pos</div>
        <div style={{ flex: 1 }}>Pilot</div>
        <div className="lb-cell--wide" style={{ width: 58, textAlign: 'center' }}>
          HS
        </div>
        <div className="lb-cell--wide" style={{ width: 64, textAlign: 'center' }}>
          Lap
        </div>
        <div style={{ width: 104, textAlign: 'right' }}>Last · Δ</div>
        <div style={{ width: 92, textAlign: 'right' }}>Leader</div>
        <div className="lb-cell--wide" style={{ width: 104, textAlign: 'right' }}>
          Best · PB
        </div>
        <div className="lb-cell--wide" style={{ width: 86, textAlign: 'right' }}>
          Trend
        </div>
      </div>

      <div className="lb">
        {rows.map((r) => (
          <Row key={r.ps.ID} r={r} />
        ))}
      </div>
    </>
  )
}

function Row({ r }: { r: LbRow }) {
  const style = {
    ['--chan' as string]: r.color,
    ['--chan-on' as string]: pickTextColor(r.color),
  }
  const cls = `lb-row${r.rank === 0 && !r.dnf ? ' lb-row--leader' : ''}${r.dnf ? ' lb-row--dnf' : ''}`

  return (
    <div className={cls} style={style}>
      <div className="lb-cell col-pos">
        <span className="n">{r.pos}</span>
      </div>

      <div className="col-pilot">
        <div className="chan-chip">{r.ps.ShortBand ? r.ps.Channel : '·'}</div>
        <div style={{ minWidth: 0 }}>
          <div className="lb-name">{r.ps.Name}</div>
          <div className="lb-chlabel">{channelLabel(r)}</div>
        </div>
        {r.dnf && <span className="tag-dnf">DNF</span>}
      </div>

      <div className="lb-cell lb-cell--wide col-hs">{r.holeshot ?? ''}</div>
      <div className="lb-cell lb-cell--wide col-lap">{r.lapText}</div>

      <div className="lb-cell col-last">
        <div className="t">{r.lastLap}</div>
        {r.delta && <div className={`d ${r.delta.good ? 'd--good' : 'd--bad'}`}>{r.delta.text}</div>}
      </div>

      <div className={`lb-cell col-leader k-${r.gapLeader.kind}`}>{r.gapLeader.text}</div>

      <div className="lb-cell lb-cell--wide col-best">
        <div className="b">{r.best}</div>
        <div className="pb">{r.pb}</div>
      </div>

      <div className="lb-cell lb-cell--wide col-spark">
        {r.spark && (
          <svg width="80" height="30" viewBox="0 0 80 30" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
            <polyline
              points={r.spark}
              fill="none"
              stroke={r.color}
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
    </div>
  )
}

function channelLabel(r: LbRow): string {
  const band = r.ps.Band || (r.ps.ShortBand === 'R' ? 'Raceband' : '')
  const parts = [band, `Ch ${r.ps.ChNumber}`, r.ps.Frequency ? `${r.ps.Frequency} MHz` : '']
  return parts.filter(Boolean).join(' · ')
}
