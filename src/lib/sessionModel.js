// Turns a database row from the "sessions" table into the shape the pages use.
// The database stores date + time + the time zone it was entered in, and works out the exact moment (starts_at).
// Here we show that moment in the VIEWER's time zone, so two students in different zones both see correct local times.
import { localDateStr, localTimeStr } from './dates.js'

export function mapSession(row, me) {
  const start = row.starts_at ? new Date(row.starts_at) : new Date(`${row.session_date}T${String(row.session_time).slice(0, 5)}:00`)
  return {
    id: row.id,
    title: row.title,
    partnerId: row.creator_id === me ? row.partner_id : row.creator_id,
    startsAt: start.toISOString(),
    timeZone: row.time_zone || 'Asia/Kolkata',
    durationMinutes: row.duration_minutes || 60,
    date: localDateStr(start),
    time: localTimeStr(start),
    status: row.status,
    type: row.meeting_type || 'online',
    locationName: row.location_name || '',
    locationAddress: row.location_address || '',
    meetUrl: row.meet_url || '',
    confirmed: !!row.confirmed,
    proposedByMe: row.proposed_by === me,
  }
}

/** Sessions the person must answer: proposed by the other side and not yet confirmed. */
export const needsMyAnswer = (s) => s.status === 'upcoming' && !s.confirmed && !s.proposedByMe

/** Confirmed upcoming sessions that start within `windowMin` minutes, or are still running (started less than their length ago). */
export function startingSoon(sessions, now = Date.now(), windowMin = 30) {
  return sessions
    .filter((s) => s.status === 'upcoming' && s.confirmed)
    .filter((s) => {
      const mins = (new Date(s.startsAt).getTime() - now) / 60000
      return mins <= windowMin && mins >= -(s.durationMinutes || 60)
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
}

/** The earliest moment a session may be marked completed (10 minutes before it starts, same rule as the database). */
export const canCompleteFrom = (s) => new Date(new Date(s.startsAt).getTime() - 10 * 60000)
export const canCompleteNow = (s, now = Date.now()) => now >= canCompleteFrom(s).getTime()
