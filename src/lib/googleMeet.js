// Creates a REAL Google Meet room with the Google Meet REST API.
//
// How it works: the person clicks "Create Google Meet link", Google asks them to allow SkillSwap to
// create Meet rooms (the only permission asked), and Google returns a genuine meet.google.com link.
// The room is created as OPEN, so the other student can join straight away without waiting to be
// admitted. Nothing is added to anyone's calendar, so nothing has to be cleaned up when a session is
// rescheduled or cancelled. Only a public Client ID is needed here: there is no client secret in the website.
//
// If Google refuses OPEN rooms (some school/company Google accounts forbid it) we create a normal room
// and say so, because the other person may then need to ask to join.

const env = import.meta.env || {}
const SCOPE = 'https://www.googleapis.com/auth/meetings.space.created'
const CLIENT_ID = env.VITE_GOOGLE_CLIENT_ID
const API = 'https://meet.googleapis.com/v2/spaces'

export const isMeetConfigured = Boolean(CLIENT_ID)
export const MEET_URL_RE = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/i
export const isValidMeetUrl = (u) => MEET_URL_RE.test(String(u || '').trim())

/** Accepts what people paste ("meet.google.com/abc-defg-hij?authuser=0") and returns the clean link, or '' if it is not a Meet link. */
export function normalizeMeetUrl(input) {
  let text = String(input || '').trim()
  if (!text) return ''
  if (!/^https?:\/\//i.test(text)) text = 'https://' + text
  try {
    const u = new URL(text)
    if (u.hostname.toLowerCase() !== 'meet.google.com') return ''
    const clean = `https://meet.google.com${u.pathname.replace(/\/+$/, '').toLowerCase()}`
    return isValidMeetUrl(clean) ? clean : ''
  } catch { return '' }
}

/** An Error with a short `code` so the screen can react to it. */
export class MeetError extends Error {
  constructor(code, message) { super(message); this.name = 'MeetError'; this.code = code }
}

/** Turns a failed Google response into a clear message that says what to do. Pure function (unit tested). */
export function explainMeetFailure(status, body) {
  const err = body?.error || {}
  const text = `${err.message || ''} ${JSON.stringify(err.details || '')}`.toLowerCase()
  if (text.includes('service_disabled') || text.includes('has not been used') || text.includes('is disabled')) {
    return new MeetError('api_disabled', 'The Google Meet REST API is switched off in your Google Cloud project. Enable it (GUIDE.md, Part N, step 2), wait a minute, and try again.')
  }
  if (status === 401) return new MeetError('auth', 'Google sign-in expired. Please try again.')
  if (status === 403) return new MeetError('forbidden', 'Google refused to create the room. Check that the Meet permission was allowed and that your account is listed as a test user (GUIDE.md, Part N).')
  if (status === 429) return new MeetError('rate_limit', 'Google says too many requests. Wait a minute and try again.')
  return new MeetError('google', err.message || `Google Meet error (${status}).`)
}

let gisPromise
/** Loads Google's sign-in script once. Call early so the popup is not blocked later. */
export function preloadGoogle() {
  if (typeof window === 'undefined') return Promise.resolve()
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = 'https://accounts.google.com/gsi/client'
      s.async = true
      s.onload = resolve
      s.onerror = () => { gisPromise = null; reject(new MeetError('network', 'Could not load Google sign-in. Check your internet connection.')) }
      document.head.appendChild(s)
    })
  }
  return gisPromise
}

let cached = null   // { token, expiresAt } so a second link within the hour needs no popup

async function getAccessToken() {
  if (cached && cached.expiresAt - 60000 > Date.now()) return cached.token
  await preloadGoogle()
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (resp) => {
        if (resp.error) {
          const denied = resp.error === 'access_denied'
          return reject(new MeetError(denied ? 'denied' : 'google',
            denied ? 'Google did not allow this. Either permission was declined, or your Google account is not on the test-user list yet (GUIDE.md, Part N, step 4).'
                   : resp.error_description || resp.error))
        }
        if (!window.google.accounts.oauth2.hasGrantedAllScopes(resp, SCOPE)) {
          return reject(new MeetError('denied', 'Please tick the Google Meet permission box when Google asks, then try again.'))
        }
        cached = { token: resp.access_token, expiresAt: Date.now() + Number(resp.expires_in || 3600) * 1000 }
        resolve(cached.token)
      },
      error_callback: (err) => reject(new MeetError(err?.type === 'popup_closed' ? 'closed' : 'google',
        err?.type === 'popup_closed' ? 'Google sign-in was closed before finishing.'
          : err?.type === 'popup_failed_to_open' ? 'Your browser blocked the Google popup. Allow popups for this site and try again.'
          : err?.message || 'Google sign-in failed.')),
    })
    client.requestAccessToken({ prompt: '' })
  })
}

/**
 * Asks Google for permission NOW (call this straight from a button click so the popup is not blocked).
 * The permission is remembered for about an hour, so createMeetLink() afterwards needs no second popup.
 */
export async function requestMeetAccess() {
  if (!isMeetConfigured) throw new MeetError('not_configured', 'Google Meet is not set up yet (VITE_GOOGLE_CLIENT_ID is missing). See GUIDE.md, Part N.')
  await getAccessToken()
}

async function postSpace(token, body) {
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, json }
  } catch {
    throw new MeetError('network', 'Could not reach Google. Check your internet connection and try again.')
  }
}

/**
 * Creates a Meet room. Returns { url, open }.
 *   open = true  -> anyone with the link can join without being admitted
 *   open = false -> Google only allowed a normal room (others may need to "ask to join")
 * Throws MeetError with a readable message on failure.
 */
export async function createMeetLink() {
  if (!isMeetConfigured) {
    throw new MeetError('not_configured', 'Google Meet is not set up yet (VITE_GOOGLE_CLIENT_ID is missing). See GUIDE.md, Part N.')
  }
  let token = await getAccessToken()
  let res = await postSpace(token, { config: { accessType: 'OPEN', entryPointAccess: 'ALL' } })
  if (res.status === 401) { cached = null; token = await getAccessToken(); res = await postSpace(token, { config: { accessType: 'OPEN', entryPointAccess: 'ALL' } }) }

  let open = true
  if (!res.ok) {
    const failure = explainMeetFailure(res.status, res.json)
    // Some accounts are not allowed to make OPEN rooms. Try a normal room before giving up.
    if (failure.code === 'forbidden' || res.status === 400) {
      const retry = await postSpace(token, {})
      if (retry.ok) { res = retry; open = false } else throw explainMeetFailure(retry.status, retry.json)
    } else throw failure
  }

  const url = String(res.json?.meetingUri || '').toLowerCase()
  if (!isValidMeetUrl(url)) throw new MeetError('google', 'Google did not return a Meet link. Please try again.')
  const accessType = res.json?.config?.accessType
  if (accessType && accessType !== 'OPEN') open = false
  return { url, open }
}
