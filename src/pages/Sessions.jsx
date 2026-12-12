import { useEffect, useMemo, useState } from 'react'
import { CalendarPlus, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, MapPin, Plus, Video } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import useAuth from '../hooks/useAuth.js'
import useNow from '../hooks/useNow.js'
import { DEMO_USERS, getUser } from '../data/demoUsers.js'
import { createMeetLink, isMeetConfigured, normalizeMeetUrl, preloadGoogle, requestMeetAccess } from '../lib/googleMeet.js'
import { buildIcs, downloadIcs, googleCalendarUrl } from '../lib/calendarLinks.js'
import { formatWhen, isFutureLocal, localDateStr, todayStr, userTimeZone } from '../lib/dates.js'
import { canCompleteFrom, canCompleteNow } from '../lib/sessionModel.js'
import Modal from '../components/Modal.jsx'
import Button from '../components/Button.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import StarRating from '../components/StarRating.jsx'
import StartingSoon from '../components/StartingSoon.jsx'

const badge = { upcoming: 'bg-blue-50 text-royal', completed: 'bg-emerald-50 text-emerald-700', cancelled: 'bg-red-50 text-red-600' }
const DURATIONS = [[30, '30 minutes'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours']]
const emptyForm = { title: '', partnerId: '', date: '', time: '', duration: 60, type: 'online', locationName: '', locationAddress: '' }

/** Clear visual difference between Online and Offline sessions. */
function TypeBadge({ type }) {
  return type === 'offline'
    ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700"><MapPin size={12} />In person</span>
    : <span className="inline-flex items-center gap-1 rounded-full bg-royal-light px-2.5 py-1 text-xs font-bold text-royal"><Video size={12} />Online</span>
}

const mapsUrl = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.locationName} ${s.locationAddress}`.trim())}`

/** One session: title, type, who/when, meeting details and the right buttons for its state. */
function SessionRow({ s, now, busyId, actions }) {
  const partner = getUser(s.partnerId)?.name
  const isUpcoming = s.status === 'upcoming'
  const busy = busyId === s.id
  const calendarDetails = s.type === 'online' && s.meetUrl ? `Google Meet: ${s.meetUrl}` : 'Skill exchange session booked on SkillSwap.'
  const calendarLocation = s.type === 'offline' ? `${s.locationName} ${s.locationAddress}`.trim() : s.meetUrl
  const completeOk = canCompleteNow(s, now)

  return (
    <div className="space-y-2 border-b py-4 last:border-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold">{s.title}</p>
          <p className="text-xs text-muted">with {partner} · {formatWhen(s.startsAt)} · {s.durationMinutes} min</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge type={s.type} />
          {isUpcoming && !s.confirmed && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">Awaiting confirmation</span>}
          {isUpcoming && s.confirmed && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">Confirmed</span>}
          {!isUpcoming && <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${badge[s.status]}`}>{s.status}</span>}
        </div>
      </div>

      {/* Offline: place */}
      {s.type === 'offline' && (
        <div className="rounded-xl bg-canvas p-3 text-sm">
          <p className="flex items-center gap-1 font-semibold"><MapPin size={14} />{s.locationName}</p>
          {s.locationAddress && <p className="text-xs text-muted">{s.locationAddress}</p>}
          <a href={mapsUrl(s)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-royal"><ExternalLink size={12} />Open in Google Maps</a>
          {isUpcoming && s.confirmed && <p className="mt-1 text-xs text-muted">Tip: meet in a public place and let a friend know.</p>}
        </div>
      )}

      {/* Online: Google Meet (only after both agreed) */}
      {s.type === 'online' && isUpcoming && s.confirmed && (
        s.meetUrl ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-royal-light p-3 text-sm">
            <a href={s.meetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-royal px-4 py-2 font-semibold text-white hover:bg-royal-dark"><Video size={16} />Join Google Meet</a>
            <button onClick={() => actions.copy(s.meetUrl)} className="inline-flex items-center gap-1 text-xs font-semibold text-royal"><Copy size={12} />Copy link</button>
            <span className="break-all text-xs text-muted">{s.meetUrl}</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-canvas p-3 text-sm">
            <span className="text-muted">No Meet link yet.</span>
            {isMeetConfigured && <Button className="!py-1.5" onClick={() => actions.makeMeet(s)} disabled={busy}><Video size={14} />{busy ? 'Creating...' : 'Create Google Meet link'}</Button>}
            <button className="text-xs font-semibold text-royal" onClick={() => actions.openLink(s)}>{isMeetConfigured ? 'I already have a Meet link' : 'Add a Meet link'}</button>
          </div>
        )
      )}
      {s.type === 'online' && isUpcoming && !s.confirmed && <p className="text-xs text-muted">The Google Meet link can be created once both of you agree.</p>}

      {/* Calendar (no Google permission needed) */}
      {isUpcoming && s.confirmed && (
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-royal">
          <a href={googleCalendarUrl({ title: `SkillSwap: ${s.title}`, startsAt: s.startsAt, minutes: s.durationMinutes, details: calendarDetails, location: calendarLocation })}
            target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1"><CalendarPlus size={13} />Add to Google Calendar</a>
          <button onClick={() => actions.ics(s, calendarDetails, calendarLocation)} className="inline-flex items-center gap-1"><Download size={13} />Download .ics</button>
        </div>
      )}

      {/* Actions */}
      {isUpcoming && (
        <div className="flex flex-wrap items-center gap-2">
          {!s.confirmed && s.proposedByMe && <span className="text-xs text-muted">Waiting for {partner} to confirm.</span>}
          {!s.confirmed && !s.proposedByMe && <>
            <span className="text-xs text-muted">{partner} proposed this.</span>
            <Button className="!px-3 !py-1.5" onClick={() => actions.confirm(s)} disabled={busy}>{busy ? 'Confirming...' : s.type === 'online' && isMeetConfigured ? 'Confirm and create Meet link' : 'Confirm'}</Button>
          </>}
          <Button variant="ghost" className="!px-2 !py-1" onClick={() => actions.edit(s)} disabled={busy}>{!s.confirmed && !s.proposedByMe ? 'Suggest changes' : 'Reschedule'}</Button>
          {s.confirmed && (
            <Button variant="ghost" className="!px-2 !py-1" disabled={!completeOk || busy} onClick={() => actions.complete(s)}
              title={completeOk ? '' : `Available from ${formatWhen(canCompleteFrom(s).toISOString())}`}>Complete</Button>
          )}
          <Button variant="danger" className="!px-2 !py-1" disabled={busy} onClick={() => actions.askCancel(s)}>{!s.confirmed && !s.proposedByMe ? 'Decline' : 'Cancel'}</Button>
          {s.confirmed && !completeOk && <span className="text-xs text-muted">You can mark it completed once it starts.</span>}
        </div>
      )}
      {s.status === 'completed' && (actions.hasRated(s.id)
        ? <span className="text-xs text-muted">Rated</span>
        : <Button variant="secondary" className="!px-2 !py-1" onClick={() => actions.rate(s)}>Rate</Button>)}
    </div>
  )
}

export default function Sessions() {
  const { sessions, requests, blockedIds, toast, proposeSession, rescheduleSession, confirmSession, cancelSession, completeSession,
    saveMeetLink, addRating, hasRated, usersVersion } = useApp()
  const { profile } = useAuth()
  const now = useNow(30000)
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)   // session being rescheduled
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [rateFor, setRateFor] = useState(null)
  const [stars, setStars] = useState(0)
  const [review, setReview] = useState('')
  const [cancelFor, setCancelFor] = useState(null)
  const [linkFor, setLinkFor] = useState(null)   // session that gets a pasted Meet link
  const [linkText, setLinkText] = useState('')
  const [linkError, setLinkError] = useState('')

  useEffect(() => { if (isMeetConfigured) preloadGoogle().catch(() => {}) }, [])   // so the Google popup is not blocked later

  // Sessions can only be booked with people whose exchange request is accepted (and who are not blocked)
  const partners = useMemo(() => {
    const accepted = new Set(requests.filter((r) => r.status === 'accepted').map((r) => r.userId))
    return DEMO_USERS.filter((u) => accepted.has(u.id) && !blockedIds.includes(u.id))
  }, [requests, blockedIds, usersVersion])

  const openForm = (s) => {
    setEditing(s || null); setErrors({})
    setForm(s ? { title: s.title, partnerId: s.partnerId, date: s.date, time: s.time, duration: s.durationMinutes, type: s.type,
      locationName: s.locationName, locationAddress: s.locationAddress } : { ...emptyForm, duration: parseInt(profile?.duration, 10) === 30 ? 30 : 60 })
    setModal(true)
  }

  const save = async () => {
    const e = {}
    if (form.title.trim().length < 3) e.title = 'Enter a topic (min 3 characters).'
    if (!form.partnerId) e.partnerId = 'Choose a skill partner.'
    if (!form.date) e.date = 'Pick a date.'
    else if (form.date < todayStr()) e.date = 'Date cannot be in the past.'
    if (!form.time) e.time = 'Pick a time.'
    else if (form.date && !isFutureLocal(form.date, form.time)) e.time = 'Pick a time in the future.'
    if (form.type === 'offline' && form.locationName.trim().length < 3) e.locationName = 'Enter the meeting place (min 3 characters).'
    setErrors(e)
    if (Object.keys(e).length) return

    if (editing) {
      const same = form.title.trim() === editing.title && form.date === editing.date && form.time === editing.time && Number(form.duration) === editing.durationMinutes
        && form.type === editing.type && (form.type === 'online' || (form.locationName.trim() === editing.locationName && (form.locationAddress || '').trim() === editing.locationAddress))
      if (same) { setModal(false); return toast('No changes to send.', 'info') }
    }
    setSaving(true)
    const ok = editing ? await rescheduleSession(editing.id, form) : await proposeSession(form)
    setSaving(false)
    if (ok) setModal(false)      // stays open with the message if the database said no
  }

  // ----- Google Meet -----
  const makeMeet = async (s) => {
    setBusyId(s.id)
    try {
      const { url, open } = await createMeetLink()
      if (await saveMeetLink(s.id, url) && !open) toast('Link created, but Google only allows a normal room for your account: your partner may need to ask to join and you admit them.', 'info', 8000)
    } catch (e) { toast(e.message || 'Could not create the Meet link.', 'error', 7000) }
    setBusyId(null)
  }
  // "Confirm" for an online session: ask Google first (the popup needs the click), confirm, then create the link.
  const confirm = async (s) => {
    setBusyId(s.id)
    let googleReady = false
    if (s.type === 'online' && isMeetConfigured) {
      try { await requestMeetAccess(); googleReady = true } catch (e) { toast(e.message + ' You can still confirm and add the link later.', 'info', 7000) }
    }
    const ok = await confirmSession(s.id)
    if (ok && googleReady) {
      try {
        const { url, open } = await createMeetLink()
        if (await saveMeetLink(s.id, url) && !open) toast('Link created, but your partner may need to ask to join.', 'info', 7000)
      } catch (e) { toast(e.message || 'Confirmed, but the Meet link could not be created. Use "Create Google Meet link".', 'error', 7000) }
    }
    setBusyId(null)
  }
  const submitPastedLink = async () => {
    const clean = normalizeMeetUrl(linkText)
    if (!clean) return setLinkError('Paste a real Google Meet link like https://meet.google.com/abc-defg-hij')
    if (await saveMeetLink(linkFor.id, clean)) setLinkFor(null)
  }
  const copy = (text) => navigator.clipboard?.writeText(text).then(() => toast('Link copied'), () => toast('Could not copy', 'error'))

  // ----- other actions -----
  const complete = async (s) => {
    setBusyId(s.id)
    const ok = await completeSession(s.id)       // the rating box opens ONLY after the database saved "completed"
    setBusyId(null)
    if (ok) openRate(s)
  }
  const doCancel = async () => { setBusyId(cancelFor.id); await cancelSession(cancelFor.id); setBusyId(null); setCancelFor(null) }
  const openRate = (s) => { setRateFor(s); setStars(0); setReview('') }
  const submitRating = async () => {
    if (!stars) return toast('Choose 1 to 5 stars.', 'error')
    if (await addRating({ sessionId: rateFor.id, toUserId: rateFor.partnerId, stars, review: review.trim() })) setRateFor(null)
  }
  const actions = {
    copy, makeMeet, confirm, complete, hasRated, rate: openRate, edit: openForm, askCancel: setCancelFor,
    openLink: (s) => { setLinkFor(s); setLinkText(''); setLinkError('') },
    ics: (s, details, location) => downloadIcs('skillswap-session.ics', buildIcs({ uid: s.id, title: `SkillSwap: ${s.title}`, startsAt: s.startsAt, minutes: s.durationMinutes, details, location })),
  }

  // Calendar grid (dates are the viewer's own local dates)
  const first = month.getDay()
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: daysIn }, (_, i) => i + 1)]
  const iso = (d) => localDateStr(new Date(month.getFullYear(), month.getMonth(), d))
  const today = todayStr()
  const upcoming = sessions.filter((s) => s.status === 'upcoming').sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const past = sessions.filter((s) => s.status !== 'upcoming').sort((a, b) => b.startsAt.localeCompare(a.startsAt))

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><div><h1 className="text-2xl font-extrabold">Sessions</h1><p className="text-sm text-muted">Schedule and track learning · times shown in {userTimeZone()}</p></div>
        <Button onClick={() => openForm()}><Plus size={16} />Schedule session</Button></div>
      <StartingSoon />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month"><ChevronLeft /></button>
            <h2 className="font-bold">{month.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
            <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><ChevronRight /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              const has = d && sessions.some((s) => s.date === iso(d) && s.status === 'upcoming')
              return <div key={i} className={`flex h-10 flex-col items-center justify-center rounded-lg text-sm ${d && iso(d) === today ? 'bg-royal text-white' : has ? 'bg-royal-light font-bold text-royal' : ''}`}>{d}{has && <span className="h-1 w-1 rounded-full bg-royal" />}</div>
            })}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="mb-1 font-bold">Upcoming sessions</h2>
          {upcoming.length === 0 && <p className="text-sm text-muted">No upcoming sessions. Schedule one to get started.</p>}
          {upcoming.map((s) => <SessionRow key={s.id} s={s} now={now} busyId={busyId} actions={actions} />)}
        </section>
      </div>
      <section className="card p-5"><h2 className="mb-1 font-bold">Completed and cancelled</h2>
        {past.length === 0 ? <p className="text-sm text-muted">Nothing here yet.</p> : past.map((s) => <SessionRow key={s.id} s={s} now={now} busyId={busyId} actions={actions} />)}</section>

      {/* Schedule / reschedule */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Reschedule session' : 'Schedule a session'}>
        <div className="space-y-4">
          {partners.length === 0 && !editing ? (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">You can book a session after a skill-exchange request is accepted. Send a request from Explore or Matches, or accept one in Requests.</p>
          ) : (<>
            <div>
              <p className="label">Session type</p>
              <div className="grid grid-cols-2 gap-3">
                {[['online', 'Online', 'Video call on Google Meet', Video], ['offline', 'Offline', 'Meet in person', MapPin]].map(([key, label, hint, Icon]) => (
                  <button type="button" key={key} onClick={() => setForm({ ...form, type: key })} aria-pressed={form.type === key}
                    className={`rounded-xl border-2 p-3 text-left ${form.type === key ? 'border-royal bg-royal-light' : 'border-slate-200'}`}>
                    <Icon size={18} className="text-royal" /><p className="mt-1 text-sm font-bold">{label}</p><p className="text-xs text-muted">{hint}</p>
                  </button>
                ))}
              </div>
            </div>
            <div><label className="label" htmlFor="t">Topic</label><input id="t" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />{errors.title && <p className="error-text">{errors.title}</p>}</div>
            <div><label className="label" htmlFor="p">Skill partner</label>
              <select id="p" className="input" disabled={!!editing} value={form.partnerId} onChange={(e) => setForm({ ...form, partnerId: e.target.value })}>
                <option value="">Choose a partner</option>{(editing ? [getUser(editing.partnerId)] : partners).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              {form.partnerId && <p className="mt-1 text-xs text-muted">{getUser(form.partnerId).name} prefers: {getUser(form.partnerId).mode} learning</p>}
              {errors.partnerId && <p className="error-text">{errors.partnerId}</p>}</div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label" htmlFor="d">Date</label><input id="d" type="date" min={todayStr()} className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />{errors.date && <p className="error-text">{errors.date}</p>}</div>
              <div><label className="label" htmlFor="tm">Time</label><input id="tm" type="time" className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />{errors.time && <p className="error-text">{errors.time}</p>}</div>
            </div>
            <div><label className="label" htmlFor="du">Length</label>
              <select id="du" className="input" value={form.duration} onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}>{DURATIONS.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select>
              <p className="mt-1 text-xs text-muted">Time zone: {userTimeZone()}. Your partner sees this moment in their own time zone.</p></div>
            {form.type === 'offline' && (
              <div className="space-y-3 rounded-xl bg-canvas p-3">
                <div><label className="label" htmlFor="ln">Meeting place</label><input id="ln" className="input" placeholder="e.g. Main library entrance" value={form.locationName} onChange={(e) => setForm({ ...form, locationName: e.target.value })} />{errors.locationName && <p className="error-text">{errors.locationName}</p>}</div>
                <div><label className="label" htmlFor="la">Address or landmark (optional)</label><input id="la" className="input" value={form.locationAddress} onChange={(e) => setForm({ ...form, locationAddress: e.target.value })} /></div>
                <p className="text-xs text-muted">Choose a public place that is convenient for both of you. The other person can confirm it or suggest another.</p>
              </div>
            )}
            {form.type === 'online' && <p className="text-xs text-muted">After you both agree, the Google Meet link is created and both of you see it here.</p>}
            <p className="text-xs text-muted">{editing ? 'Changing the type, date, time or place needs the other person to confirm again.' : 'The other person must confirm before the session is final. You cannot double-book the same time.'}</p>
            <Button className="w-full" onClick={save} disabled={saving}>{saving ? 'Saving...' : editing ? 'Send changes' : 'Propose session'}</Button>
          </>)}
        </div>
      </Modal>

      {/* Paste an existing Meet link */}
      <Modal open={!!linkFor} onClose={() => setLinkFor(null)} title="Add your Google Meet link">
        <div className="space-y-3">
          <p className="text-sm text-muted">Paste a Meet link. Only real meet.google.com links are accepted.</p>
          <a href="https://meet.new" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-royal"><ExternalLink size={14} />Create a new meeting at meet.new</a>
          <input className="input" placeholder="https://meet.google.com/abc-defg-hij" value={linkText} onChange={(e) => { setLinkText(e.target.value); setLinkError('') }} aria-label="Google Meet link" />
          {linkError && <p className="error-text">{linkError}</p>}
          <Button className="w-full" onClick={submitPastedLink}>Save link</Button>
        </div>
      </Modal>

      <ConfirmDialog open={!!cancelFor} onClose={() => setCancelFor(null)} danger busy={busyId === cancelFor?.id} onConfirm={doCancel}
        title={cancelFor && !cancelFor.confirmed && !cancelFor.proposedByMe ? 'Decline this session?' : 'Cancel this session?'}
        text={cancelFor ? `"${cancelFor.title}" with ${getUser(cancelFor.partnerId).name} will be cancelled and they will be notified. This cannot be undone.` : ''}
        confirmLabel="Yes, cancel it" />

      <Modal open={!!rateFor} onClose={() => setRateFor(null)} title="Rate this session">
        {rateFor && (
          <div className="space-y-4">
            <p className="text-sm">How was <b>{rateFor.title}</b> with <b>{getUser(rateFor.partnerId)?.name}</b>?</p>
            <StarRating value={stars} onChange={setStars} size={30} />
            <textarea className="input" rows={3} maxLength={200} placeholder="Add a short review (optional)" value={review} onChange={(e) => setReview(e.target.value)} />
            <Button className="w-full" onClick={submitRating}>Submit rating</Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
