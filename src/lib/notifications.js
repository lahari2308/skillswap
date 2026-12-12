// Turns a notification row from the database into text, and shows desktop alerts.
// The database stores the TYPE and the facts (names, skills, the exact start moment). The words and the
// time are produced here, so each student reads times in their own time zone.
import { formatWhen } from './dates.js'

const who = (n) => n.data?.actor_name || 'Someone'
const when = (n) => (n.data?.starts_at ? formatWhen(n.data.starts_at) : '')
const quoted = (n) => (n.data?.title ? `"${n.data.title}"` : 'a session')

const TEXT = {
  request_received: (n) => ({ title: 'New exchange request', body: `${who(n)} offers ${n.data?.offered || 'a skill'} and wants to learn ${n.data?.requested || 'a skill'}.` }),
  request_accepted: (n) => ({ title: 'Request accepted', body: `${who(n)} accepted your request. You can now chat and schedule a session.` }),
  request_rejected: (n) => ({ title: 'Request declined', body: `${who(n)} declined your request.` }),
  session_proposed: (n) => ({ title: 'New session proposed', body: `${who(n)} proposed ${quoted(n)} on ${when(n)}. Please confirm or suggest changes.` }),
  session_changed: (n) => ({ title: 'Session change proposed', body: `${who(n)} suggested a new plan for ${quoted(n)}: ${when(n)}. Please confirm.` }),
  session_confirmed: (n) => ({ title: 'Session confirmed', body: `${who(n)} confirmed ${quoted(n)} on ${when(n)}.` }),
  session_cancelled: (n) => ({ title: 'Session cancelled', body: `${who(n)} cancelled ${quoted(n)}.` }),
  session_completed: (n) => ({ title: 'Session completed', body: `${who(n)} marked ${quoted(n)} as completed. Leave a rating!` }),
  meet_link_added: (n) => ({ title: 'Google Meet link ready', body: `The Meet link for ${quoted(n)} (${when(n)}) is ready to join.` }),
  session_reminder: (n) => ({ title: 'Session starting soon', body: `${quoted(n)} starts ${when(n)}.` }),
  message_received: (n) => {
    const count = Number(n.data?.count || 1)
    return { title: count > 1 ? `${count} new messages from ${who(n)}` : `New message from ${who(n)}`, body: n.body || '' }
  },
  review_received: (n) => ({ title: 'You got a new rating', body: `${who(n)} rated you ${n.data?.stars || '?'} out of 5.` }),
  system_test: (n) => ({ title: n.title || 'Test notification', body: n.body || '' }),
}

/** { title, body } for any notification. Unknown types fall back to the words stored in the database. */
export function describeNotification(n) {
  const make = TEXT[n.type]
  return make ? make(n) : { title: n.title || 'Notification', body: n.body || '' }
}

/** Which small group a notification belongs to (used for the icon and for filtering). */
export const notificationGroup = (type) =>
  type.startsWith('request') ? 'request' : type.startsWith('message') ? 'message' : type.startsWith('review') ? 'review' : type.startsWith('system') ? 'system' : 'session'

export const browserAlertsSupported = () => typeof window !== 'undefined' && 'Notification' in window
export const browserAlertsState = () => (browserAlertsSupported() ? Notification.permission : 'unsupported')

/** Must be called from a click. Returns 'granted' | 'denied' | 'default' | 'unsupported'. */
export async function askBrowserAlerts() {
  if (!browserAlertsSupported()) return 'unsupported'
  try { return await Notification.requestPermission() } catch { return Notification.permission }
}

/** Desktop pop-up, only when the tab is in the background (otherwise the in-page toast is enough). */
export function showBrowserAlert(n) {
  if (!browserAlertsSupported() || Notification.permission !== 'granted') return
  if (typeof document !== 'undefined' && document.visibilityState === 'visible') return
  const { title, body } = describeNotification(n)
  try {
    const popup = new Notification(title, { body, tag: n.id, icon: '/favicon.svg' })
    popup.onclick = () => { window.focus(); window.location.hash = '#' + (n.link || '/app/notifications'); popup.close() }
  } catch { /* some mobile browsers only allow notifications through a service worker */ }
}
