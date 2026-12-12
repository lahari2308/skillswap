// Date and time helpers. Everything here works in the PERSON'S OWN time zone (the browser's),
// never in UTC. This fixes the old bug where "today" was wrong in India between 12:00 AM and 5:30 AM.

const pad = (n) => String(n).padStart(2, '0')

/** The browser's time zone name, e.g. "Asia/Kolkata". */
export const userTimeZone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' }
}

/**
 * "YYYY-MM-DD" for a moment, as seen in a time zone.
 * Without `timeZone` it uses the browser's own zone (what the person's wall clock says).
 */
export function localDateStr(d = new Date(), timeZone) {
  if (timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(d).reduce((o, p) => ({ ...o, [p.type]: p.value }), {})
    return `${parts.year}-${parts.month}-${parts.day}`
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "HH:mm" for a moment, in the browser's zone or the given zone. */
export function localTimeStr(d = new Date(), timeZone) {
  if (timeZone) {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).reduce((o, p) => ({ ...o, [p.type]: p.value }), {})
    return `${parts.hour}:${parts.minute}`
  }
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Today's date (local). A function, not a constant, so it stays right if the page stays open past midnight. */
export const todayStr = () => localDateStr(new Date())

/** Date + time typed in a form ("2026-11-25", "09:30") -> a Date in the browser's zone. */
export const parseLocal = (date, time) => new Date(`${date}T${time}:00`)

export const isFutureLocal = (date, time, now = new Date()) => parseLocal(date, time).getTime() > now.getTime()

/** Friendly text for a moment, in the viewer's zone: "Wed, 25 Nov, 9:30 am IST". */
export function formatWhen(iso, { withZone = true } = {}) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString([], {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    ...(withZone ? { timeZoneName: 'short' } : {}),
  })
}

/** Whole minutes from now until a moment (negative = already started). */
export const minutesUntil = (iso, now = Date.now()) => Math.round((new Date(iso).getTime() - now) / 60000)

/** "in 12 min", "in 2 h 5 min", "started 5 min ago". */
export function startsInLabel(mins) {
  if (mins <= 0) return mins > -1 ? 'starting now' : `started ${-mins} min ago`
  if (mins < 60) return `in ${mins} min`
  const h = Math.floor(mins / 60); const m = mins % 60
  return m ? `in ${h} h ${m} min` : `in ${h} h`
}
