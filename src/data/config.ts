// Resolves where to fetch race data from, in both production (served by
// FPVTrackside) and development (Vite dev server pointed at a running instance).

declare global {
  interface Window {
    __FPV_EVENT_DIR__?: string
  }
}

const params = new URLSearchParams(window.location.search)

/**
 * Base URL for all requests. Empty string = same origin, which is the
 * production case (this bundle is served by FPVTrackside at localhost:8080).
 * In dev, pass ?api=http://localhost:8080 to fetch from a running instance —
 * the server sends `Access-Control-Allow-Origin: *`, so cross-origin works.
 */
export const apiBase: string = (
  params.get('api') ??
  (import.meta.env.VITE_API_BASE as string | undefined) ??
  ''
).replace(/\/$/, '')

/**
 * The event directory, e.g. "events/<guid>". In production FPVTrackside
 * rewrites the "%eventDirectory%" token in index.html to this value. If the
 * token is still literal (dev/preview), fall back to ?eventDir= or VITE_EVENT_DIR.
 */
export const eventDir: string = resolveEventDir()

function resolveEventDir(): string {
  const injected = window.__FPV_EVENT_DIR__
  if (injected && !injected.includes('%')) {
    return stripSlashes(injected)
  }
  const override =
    params.get('eventDir') ?? (import.meta.env.VITE_EVENT_DIR as string | undefined)
  return override ? stripSlashes(override) : ''
}

function stripSlashes(s: string): string {
  return s.replace(/^\/+|\/+$/g, '')
}

/** True when we couldn't determine an event directory (dev without override). */
export const isUnconfigured = eventDir === ''

/** How often the live views re-poll the JSON, in milliseconds. */
export const POLL_INTERVAL_MS = 3000
