import type { RaceSummary } from '../data/compute'
import { toClock } from '../lib/format'
import { isEnded, isLive, isStarted, raceName } from '../lib/race'
import { useNow } from '../lib/useNow'

/** The navy hero card: race identity, live race-time clock and lap progress. */
export function RaceStatusCard({ summary }: { summary: RaceSummary }) {
  const now = useNow()
  const live = isLive(summary)
  const started = isStarted(summary)
  const ended = isEnded(summary)

  const start = Date.parse(summary.RaceStart ?? '')
  const end = Date.parse(summary.RaceEnd ?? '')
  const elapsed = !started
    ? 0
    : live
      ? Math.max(0, (now - start) / 1000)
      : Math.max(0, (end - start) / 1000)

  const target = summary.TargetLaps ?? summary.PBLaps
  const leaderDone = Math.max(0, ...summary.PilotSummaries.map(lapCount))
  const progress = target > 0 ? Math.min(100, (leaderDone / target) * 100) : 0

  const title = live ? 'Race in progress' : ended ? 'Race complete' : 'On deck'
  const pilots = summary.PilotSummaries.length

  return (
    <div className="race-status">
      <div className="flag-strip" />
      <div className="race-status__top">
        <div>
          <div className="badges">
            <span className="badge badge--pink">
              {summary.EventType || 'Race'} {summary.RoundNumber} · Race {summary.RaceNumber}
            </span>
            {summary.Bracket && summary.Bracket !== 'None' && (
              <span className="badge">{summary.Bracket}</span>
            )}
            <span className="badge">{raceName(summary)}</span>
          </div>
          <div className="race-status__title">{title}</div>
          <div className="race-status__meta">
            {target} laps · {pilots} pilot{pilots === 1 ? '' : 's'}
          </div>
        </div>
        <div className="race-status__clock">
          <div className="lbl">Race time</div>
          <div className="val">{started ? toClock(elapsed) : '0:00'}</div>
          <div className="note">
            {started ? `Leader lap ${Math.min(leaderDone, target)}/${target}` : 'Not started'}
          </div>
        </div>
      </div>
      <div className="progress">
        <div className="progress__fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  )
}

function lapCount(ps: RaceSummary['PilotSummaries'][number]): number {
  let n = 0
  for (const key of Object.keys(ps)) if (key.startsWith('Lap ')) n++
  return n
}
