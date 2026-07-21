import type { Snapshot } from '../data/useLiveEvent'
import { fastestLap } from '../lib/leaderboard'
import { toStringTime } from '../lib/format'
import { RaceStatusCard } from './RaceStatusCard'
import { Leaderboard } from './Leaderboard'
import { UpNextCard, PreviousCard } from './SidePanels'

/** The pit dashboard: live board on the left, up-next + previous on the right. */
export function LiveView({ snap }: { snap: Snapshot }) {
  const { current, next, previous } = snap
  const focus = current ?? next

  if (!focus) {
    return (
      <div className="tab-main">
        <div className="placeholder">
          <h2>Standing by</h2>
          <p>No races have been created for this event yet. This board comes alive the moment racing starts.</p>
        </div>
      </div>
    )
  }

  const fastest = fastestLap(focus)
  const sessionBest = bestConsecutiveOfEvent(snap)

  return (
    <div className="live-main">
      <section className="col">
        <RaceStatusCard summary={focus} />

        <div className="banners">
          <div className="banner banner--pink">
            <div className="banner__label">Fastest lap of race</div>
            <div className="banner__row">
              <span className="banner__time">{fastest ? fastest.time : '—'}</span>
              <span className="banner__pilot">{fastest ? fastest.pilot : '—'}</span>
            </div>
          </div>
          <div className="banner banner--navy">
            <div className="banner__label">Session best · {snap.event.PBLaps}-lap</div>
            <div className="banner__row">
              <span className="banner__time">{sessionBest ? sessionBest.time : '—'}</span>
              <span className="banner__pilot">{sessionBest ? sessionBest.pilot : '—'}</span>
            </div>
          </div>
        </div>

        <Leaderboard summary={focus} />
      </section>

      <aside className="col col--aside">
        {next && current ? (
          <UpNextCard summary={next} />
        ) : (
          <div className="callup">
            <div className="callup__head">
              <div className="k">On deck</div>
              <div className="t">No race queued</div>
            </div>
            <div className="callup__list">
              <div style={{ padding: 12, color: 'var(--text-muted)' }}>
                The next race appears here once it's set up.
              </div>
            </div>
          </div>
        )}
        {previous && <PreviousCard summary={previous} />}
      </aside>
    </div>
  )
}

/** Best PB-lap consecutive time across the whole event, with the pilot. */
function bestConsecutiveOfEvent(snap: Snapshot): { time: string; pilot: string } | null {
  let best = Infinity
  let pilot = ''
  for (const rec of snap.lapRecords.records) {
    const t = sum(rec.lap)
    if (t != null && t < best) {
      best = t
      pilot = rec.pilot.Name
    }
  }
  return best < Infinity ? { time: toStringTime(best), pilot } : null
}

function sum(laps: { LengthSeconds: number }[]): number | null {
  if (!laps || laps.length === 0) return null
  let t = 0
  for (const l of laps) t += l.LengthSeconds
  return t
}
