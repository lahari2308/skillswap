import { Video, MapPin } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext.jsx'
import { getUser } from '../data/demoUsers.js'
import useNow from '../hooks/useNow.js'
import { startingSoon } from '../lib/sessionModel.js'
import { minutesUntil, startsInLabel } from '../lib/dates.js'

/** Banner for confirmed sessions that start within 30 minutes (or are running): "Starts in 12 min  [Join Google Meet]". */
export default function StartingSoon() {
  const { sessions } = useApp()
  const navigate = useNavigate()
  const now = useNow(30000)
  const list = startingSoon(sessions, now)
  if (!list.length) return null
  return (
    <div className="space-y-2">
      {list.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-royal/30 bg-royal-light p-4">
          <div>
            <p className="text-sm font-bold text-royal-dark">{s.title} with {getUser(s.partnerId).name}</p>
            <p className="text-xs text-royal">{startsInLabel(minutesUntil(s.startsAt, now))}{s.type === 'offline' && s.locationName ? ` · ${s.locationName}` : ''}</p>
          </div>
          {s.type === 'online' && s.meetUrl
            ? <a href={s.meetUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-royal px-4 py-2 text-sm font-semibold text-white hover:bg-royal-dark"><Video size={16} />Join Google Meet</a>
            : <button onClick={() => navigate('/app/sessions')} className="inline-flex items-center gap-2 rounded-xl border border-royal/40 bg-white px-4 py-2 text-sm font-semibold text-royal">{s.type === 'offline' ? <MapPin size={16} /> : <Video size={16} />}{s.type === 'online' ? 'Add Meet link' : 'Open session'}</button>}
        </div>
      ))}
    </div>
  )
}
