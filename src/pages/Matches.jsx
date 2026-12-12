import { useEffect, useMemo, useState } from 'react'
import useAuth from '../hooks/useAuth.js'
import { useApp } from '../context/AppContext.jsx'
import { getMatches } from '../lib/matching.js'
import { PAGE_SIZE } from '../config.js'
import MatchCard from '../components/MatchCard.jsx'
import Button from '../components/Button.jsx'
import { ProfileModal } from '../components/ProfileCard.jsx'

export default function Matches() {
  const { profile } = useAuth()
  const { sendRequest, hasSent, markViewed, blockedIds, usersVersion } = useApp()
  const [selected, setSelected] = useState(null)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const matches = useMemo(() => getMatches(profile, undefined, blockedIds), [profile, blockedIds, usersVersion])
  useEffect(() => setLimit(PAGE_SIZE), [profile])
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Matches</h1>
        <p className="text-sm text-muted">Ranked by what you can swap: skills they teach that you want, skills you teach that they want, shared free time and mode. The same two people always get the same score.</p></div>
      {matches.length === 0 && <p className="card p-8 text-center text-muted">No other students yet. Invite friends to join SkillSwap!</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {matches.slice(0, limit).map((m) => <MatchCard key={m.user.id} match={m} onView={(u) => { markViewed(u.id); setSelected(u) }} onRequest={sendRequest} requested={hasSent(m.user.id)} />)}
      </div>
      {matches.length > limit && <div className="text-center"><Button variant="secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>Show more</Button></div>}
      <ProfileModal user={selected} onClose={() => setSelected(null)} onRequest={sendRequest} requested={selected && hasSent(selected.id)} />
    </div>
  )
}
