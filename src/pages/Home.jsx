import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { animate, motion } from 'framer-motion'
import { Compass, Inbox, CalendarPlus, MessageSquare } from 'lucide-react'
import useAuth from '../hooks/useAuth.js'
import { useApp } from '../context/AppContext.jsx'
import { getMatches, profileCompletion } from '../lib/matching.js'
import { getUser } from '../data/demoUsers.js'
import Avatar from '../components/Avatar.jsx'
import Button from '../components/Button.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { ProfileModal } from '../components/ProfileCard.jsx'
import StartingSoon from '../components/StartingSoon.jsx'
import { formatWhen } from '../lib/dates.js'
import { Watermark } from '../components/Logo.jsx'

/** Number that counts up when the page opens. */
function Counter({ to }) {
  const [n, setN] = useState(0)
  useEffect(() => { const c = animate(0, to, { duration: 0.8, onUpdate: (v) => setN(Math.round(v)) }); return () => c.stop() }, [to])
  return <>{n}</>
}

export default function Home() {
  const { profile } = useAuth()
  const { requests, sessions, viewed, markViewed, sendRequest, hasSent, blockedIds } = useApp()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t) }, [])

  const completion = profileCompletion(profile)
  const suggested = getMatches(profile, undefined, blockedIds).slice(0, 3)
  const active = requests.filter((r) => r.status === 'accepted')
  const pending = requests.filter((r) => r.direction === 'incoming' && r.status === 'pending')
  const upcoming = sessions.filter((s) => s.status === 'upcoming').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const view = (u) => { markViewed(u.id); setSelected(u) }

  if (loading) return <div className="space-y-4"><Skeleton className="h-28" /><div className="grid gap-4 md:grid-cols-3"><Skeleton /><Skeleton /><Skeleton /></div><Skeleton className="h-48" /></div>

  const stats = [['Active exchanges', active.length], ['Pending requests', pending.length], ['Upcoming sessions', upcoming.length]]
  const actions = [[Compass, 'Find partners', '/app/explore'], [Inbox, 'View requests', '/app/requests'], [CalendarPlus, 'Schedule session', '/app/sessions'], [MessageSquare, 'Open messages', '/app/messages']]

  return (
    <div className="space-y-6">
      <div className="card relative isolate flex flex-col gap-4 overflow-hidden p-6 md:flex-row md:items-center md:justify-between">
        <Watermark className="absolute -right-8 -top-10 h-56 w-56 opacity-[0.07]" />
        <div>
          <h1 className="text-2xl font-extrabold">Welcome back, {profile.name.split(' ')[0]}!</h1>
          <p className="text-sm text-muted">Here's what's happening in your skill exchanges.</p>
        </div>
        <div className="w-full md:w-64">
          <div className="mb-1 flex justify-between text-xs font-semibold"><span>Profile completion</span><span>{completion}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-royal-light"><motion.div className="h-full bg-royal" initial={{ width: 0 }} animate={{ width: completion + '%' }} /></div>
          {completion < 100 && <button className="mt-1 text-xs font-semibold text-royal" onClick={() => navigate('/app/settings?tab=edit')}>Complete your profile</button>}
        </div>
      </div>

      <StartingSoon />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, n]) => (
          <motion.div key={label} whileHover={{ y: -3 }} className="card p-5"><p className="text-3xl font-extrabold text-royal"><Counter to={n} /></p><p className="text-sm text-muted">{label}</p></motion.div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {actions.map(([Icon, label, to]) => (
          <Button key={label} variant="secondary" className="flex-col py-4" onClick={() => navigate(to)}><Icon size={22} />{label}</Button>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-bold">Suggested skill partners</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {suggested.length === 0 && <p className="card p-5 text-sm text-muted md:col-span-3">No other students yet. Invite friends to join!</p>}
          {suggested.map(({ user, score }) => (
            <div key={user.id} className="card p-4">
              <div className="flex items-center gap-3"><Avatar name={user.name} /><div className="min-w-0 flex-1"><p className="truncate font-bold">{user.name}</p><p className="truncate text-xs text-muted">{user.teach[0].skill}</p></div><span className="chip">{score}%</span></div>
              <div className="mt-3 flex gap-2"><Button variant="secondary" className="flex-1" onClick={() => view(user)}>View</Button><Button className="flex-1" disabled={hasSent(user.id)} onClick={() => sendRequest(user)}>{hasSent(user.id) ? 'Sent' : 'Request'}</Button></div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Upcoming learning sessions</h2>
          {upcoming.length === 0 ? <p className="text-sm text-muted">No sessions yet. Schedule one from the Sessions tab.</p> : upcoming.slice(0, 3).map((s) => (
            <div key={s.id} className="flex items-center justify-between border-b py-2 text-sm last:border-0"><span><b>{s.title}</b> with {getUser(s.partnerId)?.name} <span className="chip ml-1">{s.type === 'offline' ? 'In person' : 'Online'}</span>{!s.confirmed && <span className="ml-1 text-xs text-muted">(awaiting confirmation)</span>}</span><span className="text-muted">{formatWhen(s.startsAt)}</span></div>
          ))}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Active exchanges</h2>
          {active.length === 0 ? <p className="text-sm text-muted">Accepted requests will show here.</p> : active.map((r) => (
            <div key={r.id} className="flex items-center gap-2 border-b py-2 text-sm last:border-0"><Avatar name={getUser(r.userId).name} size="h-8 w-8" text="text-xs" />{getUser(r.userId).name}: {r.offered} ↔ {r.requested}</div>
          ))}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Pending requests</h2>
          {pending.length === 0 ? <p className="text-sm text-muted">You're all caught up.</p> : pending.map((r) => (
            <div key={r.id} className="flex items-center justify-between border-b py-2 text-sm last:border-0"><span>{getUser(r.userId).name} wants {r.requested}</span><button className="font-semibold text-royal" onClick={() => navigate('/app/requests')}>Review</button></div>
          ))}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-bold">Recently viewed profiles</h2>
          {viewed.length === 0 ? <p className="text-sm text-muted">Profiles you view will appear here.</p> : (
            <div className="flex flex-wrap gap-3">{viewed.map((id) => <button key={id} onClick={() => view(getUser(id))} className="text-center"><Avatar name={getUser(id).name} size="h-12 w-12" /><span className="mt-1 block text-xs">{getUser(id).name.split(' ')[0]}</span></button>)}</div>
          )}
        </section>
      </div>
      <ProfileModal user={selected} onClose={() => setSelected(null)} onRequest={sendRequest} requested={selected && hasSent(selected.id)} />
    </div>
  )
}
