// "Add to calendar" helpers. No Google permission is needed: we only build a link (or a small .ics file)
// that opens the person's own calendar with the details filled in.

const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')   // 20261125T040000Z

/** A link that opens Google Calendar's "new event" screen, already filled in. */
export function googleCalendarUrl({ title, startsAt, minutes = 60, details = '', location = '' }) {
  const start = new Date(startsAt)
  const end = new Date(start.getTime() + minutes * 60000)
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(end)}`, details, location })
  return `https://calendar.google.com/calendar/render?${q.toString()}`
}

const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

// Lines in .ics files may not be longer than 75 characters: longer ones are continued on the next line.
const fold = (line) => {
  const out = []
  let rest = line
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ' ' + rest.slice(74) }
  out.push(rest)
  return out.join('\r\n')
}

/** Text of an .ics calendar file (works with Apple Calendar, Outlook, Google Calendar...). */
export function buildIcs({ uid, title, startsAt, minutes = 60, details = '', location = '' }) {
  const start = new Date(startsAt)
  const end = new Date(start.getTime() + minutes * 60000)
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SkillSwap//Sessions//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}@skillswap`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(details)}`,
    ...(location ? [`LOCATION:${esc(location)}`] : []),
    'END:VEVENT', 'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n'
}

/** Starts a download of an .ics file in the browser. */
export function downloadIcs(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
