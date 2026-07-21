import type { ReactNode } from 'react'
import type { Status } from '../data/useLiveEvent'
import { clubConfig } from '../data/clubConfig'

export interface TabDef {
  id: string
  label: string
}

export type LiveState = 'live' | 'done' | null

interface Props {
  eventName: string
  sub: string
  live: LiveState
  status: Status
  lastUpdated: number | null
  tabs: TabDef[]
  active: string
  onTab: (id: string) => void
  children: ReactNode
}

export function AppShell(props: Props) {
  const logo = clubConfig.logo ? import.meta.env.BASE_URL + clubConfig.logo : ''
  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar__row">
          {logo && <img className="brand__logo" src={logo} alt="" />}
          <div className="brand">
            <div className="brand__name">{props.eventName}</div>
            <div className="brand__sub">{props.sub}</div>
          </div>
          {props.live === 'live' && (
            <span className="live-pill">
              <span className="live-pill__dot" />
              Live
            </span>
          )}
          {props.live === 'done' && (
            <span className="live-pill live-pill--done">
              <span className="live-pill__dot" />
              Finished
            </span>
          )}
        </div>
        <nav className="tabs" role="tablist">
          {props.tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={props.active === t.id}
              className="tab"
              onClick={() => props.onTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main>{props.children}</main>

      <footer className="footer">
        <ConnectionStatus status={props.status} lastUpdated={props.lastUpdated} />
      </footer>
    </div>
  )
}

function ConnectionStatus({
  status,
  lastUpdated,
}: {
  status: Status
  lastUpdated: number | null
}) {
  const dot =
    status === 'error'
      ? 'status-dot--err'
      : status === 'ok'
        ? 'status-dot--ok'
        : status === 'empty'
          ? 'status-dot--stale'
          : ''

  let text = 'Connecting to FPVTrackside…'
  if (status === 'ok') text = 'Live · updates every few seconds'
  else if (status === 'error') text = 'Lost connection — retrying'
  else if (status === 'empty') text = 'Connected · waiting for event data'

  return (
    <div className="statusbar">
      <span className={`status-dot ${dot}`} />
      <span>{text}</span>
      {lastUpdated && (
        <span style={{ marginLeft: 'auto' }}>
          Updated {new Date(lastUpdated).toLocaleTimeString()}
        </span>
      )}
    </div>
  )
}
