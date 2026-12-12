import { useEffect, useState } from 'react'

/** The current time as a number, refreshed every `ms` milliseconds (used for "starts in 12 min" labels). */
export default function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t) }, [ms])
  return now
}
