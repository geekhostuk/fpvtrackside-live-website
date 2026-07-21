import { apiBase } from './config'

// Thin fetch layer over FPVTrackside's JSON endpoints. Mirrors the behaviour of
// the original Accessor.js (returns [] on any error so callers can stay simple),
// but adds cache-busting so each poll gets fresh data instead of a stale cache.

/**
 * Fetch and parse a JSON file relative to the API base. Always returns the
 * parsed value, or [] on network/parse error. A per-request cache-buster defeats
 * the browser HTTP cache — the files change on disk as a race runs.
 */
export async function getJSON<T = unknown>(path: string): Promise<T> {
  try {
    const sep = path.includes('?') ? '&' : '?'
    const url = `${apiBase}/${path}${sep}_=${cacheBuster()}`
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return [] as unknown as T
    const text = await res.text()
    if (!text) return [] as unknown as T
    return JSON.parse(text) as T
  } catch {
    return [] as unknown as T
  }
}

/** Fetch a collection and return the first element, or null (for Event/Race). */
export async function getFirst<T>(path: string): Promise<T | null> {
  const arr = await getJSON<T[]>(path)
  return Array.isArray(arr) && arr.length > 0 ? arr[0] : null
}

// A monotonic counter is enough to bust the cache and, unlike Date.now(), keeps
// this module import-time deterministic.
let counter = 0
function cacheBuster(): number {
  counter += 1
  return counter
}
