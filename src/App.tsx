import { useState } from 'react'
import { apiBase, eventDir } from './data/config'
import { useLiveEvent, type Snapshot } from './data/useLiveEvent'
import { clubConfig } from './data/clubConfig'
import { isLive, isStarted } from './lib/race'
import { AppShell, type LiveState, type TabDef } from './components/AppShell'
import { LiveView } from './components/LiveView'
import { RaceView } from './components/RaceView'
import { StandingsView } from './components/StandingsView'
import { RecordsView } from './components/RecordsView'

const TABS: TabDef[] = [
  { id: 'live', label: 'Current Race' },
  { id: 'race', label: 'Lap Splits' },
  { id: 'standings', label: 'Standings' },
  { id: 'records', label: 'Lap Records' },
]

export function App() {
  const { snapshot, status, lastUpdated } = useLiveEvent()
  const [tab, setTab] = useState('live')

  const event = snapshot?.event
  const eventName = event?.Name?.trim() || 'FPVTrackside Live'
  // With a club name set, it becomes the header title and the event name moves
  // into the sub-line; otherwise the event name is the title.
  const title = clubConfig.clubName || eventName
  const sub = buildSub(snapshot, clubConfig.clubName ? eventName : null)
  const live = liveState(snapshot)

  return (
    <AppShell
      eventName={title}
      sub={sub}
      live={live}
      status={status}
      lastUpdated={lastUpdated}
      tabs={TABS}
      active={tab}
      onTab={setTab}
    >
      {status === 'unconfigured' ? (
        <Unconfigured />
      ) : !snapshot ? (
        <Placeholder status={status} />
      ) : tab === 'live' ? (
        <LiveView snap={snapshot} />
      ) : tab === 'race' ? (
        <RaceView snap={snapshot} />
      ) : tab === 'standings' ? (
        <StandingsView snap={snapshot} />
      ) : (
        <RecordsView snap={snapshot} />
      )}
    </AppShell>
  )
}

function liveState(snap: Snapshot | null): LiveState {
  if (!snap?.current) return null
  if (isLive(snap.current)) return 'live'
  if (isStarted(snap.current)) return 'done'
  return null
}

function buildSub(snap: Snapshot | null, leadEventName: string | null): string {
  const bits: string[] = []
  if (clubConfig.tagline) bits.push(clubConfig.tagline)
  if (leadEventName) bits.push(leadEventName)
  if (!snap) return bits.length ? bits.join(' · ') : 'Connecting…'
  const e = snap.event
  if (e.EventType) bits.push(e.EventType)
  if (e.Laps) bits.push(`${e.Laps} lap${e.Laps === 1 ? '' : 's'}`)
  const pilots = new Set(e.PilotChannels.map((pc) => pc.Pilot)).size
  if (pilots) bits.push(`${pilots} pilots`)
  return bits.length ? bits.join(' · ') : 'Live timing'
}

function Placeholder({ status }: { status: string }) {
  return (
    <div className="tab-main">
      <div className="placeholder">
        <h2>{status === 'error' ? 'No connection' : 'Getting ready'}</h2>
        <p>
          {status === 'error'
            ? 'Can’t reach the timing data. Make sure FPVTrackside is running and its web server is started.'
            : 'Loading the current event…'}
        </p>
      </div>
    </div>
  )
}

function Unconfigured() {
  return (
    <div className="tab-main">
      <div className="placeholder">
        <h2>Almost there</h2>
        <p>
          This page is running outside FPVTrackside, so it doesn’t know which event to show. Served
          by FPVTrackside it configures itself automatically. For local development, add a query
          string: <code>?api=http://localhost:8080&amp;eventDir=events/&lt;event-id&gt;</code>
        </p>
        <p style={{ marginTop: 14, fontSize: 13 }}>
          API base: <code>{apiBase || '(same origin)'}</code> · event dir:{' '}
          <code>{eventDir || '(none)'}</code>
        </p>
      </div>
    </div>
  )
}
