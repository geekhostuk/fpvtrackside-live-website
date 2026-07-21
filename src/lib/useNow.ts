import { useEffect, useState } from 'react'

/** Re-renders every `interval` ms so live clocks tick between data polls. */
export function useNow(interval = 500): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(id)
  }, [interval])
  return now
}
