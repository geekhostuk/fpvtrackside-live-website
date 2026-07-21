import type { PilotSummary, RaceSummary } from '../data/compute'
import { pickTextColor } from '../lib/color'
import { toStringPosition, toStringTime } from '../lib/format'
import { raceName } from '../lib/race'

/** "Up next" call-up: the on-deck race, big channel chips so pilots can set VTX. */
export function UpNextCard({ summary }: { summary: RaceSummary }) {
  return (
    <div className="callup">
      <div className="callup__head">
        <div className="k">On deck · set your channel</div>
        <div className="t">Up Next — {raceName(summary)}</div>
      </div>
      <div className="callup__list">
        {summary.PilotSummaries.map((p) => (
          <div
            className="callup-row"
            key={p.ID}
            style={{ ['--chan' as string]: p.ChannelColor, ['--chan-on' as string]: pickTextColor(p.ChannelColor) }}
          >
            <div className="callup-chip">{p.Channel}</div>
            <div className="callup-info">
              <div className="n">{p.Name}</div>
              <div className="b">
                {(p.Band || 'Channel')} · Ch {p.ChNumber}
              </div>
              {p.Frequency > 0 && <div className="f">{p.Frequency} MHz</div>}
            </div>
          </div>
        ))}
        {summary.PilotSummaries.length === 0 && (
          <div style={{ padding: 12, color: 'var(--text-muted)' }}>No pilots assigned.</div>
        )}
      </div>
    </div>
  )
}

/** Compact result list for the just-completed race. */
export function PreviousCard({ summary }: { summary: RaceSummary }) {
  return (
    <div className="prev">
      <div className="prev__head">
        <span className="t">Previous</span>
        <span className="s">{raceName(summary)}</span>
      </div>
      <div className="prev__list">
        {summary.PilotSummaries.map((p) => {
          const dnf = p.Position === 'DNF'
          const pos = typeof p.Position === 'number' ? p.Position : 0
          return (
            <div className={`prev-row${pos === 1 ? ' leader' : ''}${dnf ? ' dnf' : ''}`} key={p.ID}>
              <span className="p">{dnf ? '—' : pos > 0 ? pos : '–'}</span>
              <span className="sw" style={{ background: p.ChannelColor }} />
              <span className="n">{p.Name}</span>
              <span className="r">{resultText(p)}</span>
            </div>
          )
        })}
        {summary.PilotSummaries.length === 0 && (
          <div style={{ padding: 12, color: 'var(--text-muted)' }}>No results.</div>
        )}
      </div>
    </div>
  )
}

function resultText(p: PilotSummary): string {
  if (p.Position === 'DNF') return 'DNF'
  // Total race time (sum of valid laps) when the race has one, else placing.
  if (Number.isFinite(p.Total) && p.Total > 0 && p.Total < Number.MAX_SAFE_INTEGER) {
    return toStringTime(p.Total)
  }
  return typeof p.Position === 'number' && p.Position > 0 ? toStringPosition(p.Position) : '—'
}
