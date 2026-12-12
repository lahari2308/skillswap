import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { DEMO_USERS } from '../data/demoUsers.js'
import { CATEGORIES, LEVELS, categoryOf } from '../data/demoSkills.js'
import { useApp } from '../context/AppContext.jsx'
import ProfileCard, { ProfileModal } from '../components/ProfileCard.jsx'
import Skeleton from '../components/Skeleton.jsx'
import Button from '../components/Button.jsx'
import { PAGE_SIZE } from '../config.js'


export default function Explore() {
  const { sendRequest, hasSent, markViewed, blockedIds, usersVersion } = useApp()
  // Hidden: people who switched off "Show me in Explore" and people you blocked
  const visible = useMemo(() => DEMO_USERS.filter((u) => u.discoverable !== false && !blockedIds.includes(u.id)), [blockedIds, usersVersion])
  const colleges = [...new Set(visible.map((u) => u.college))]
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [q, setQ] = useState('')
  const [f, setF] = useState({ category: 'All', college: 'All', level: 'All', mode: 'All' })
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { const t = setTimeout(() => setLoading(false), 450); return () => clearTimeout(t) }, [])

  const results = useMemo(() => visible.filter((u) => {
    const text = q.toLowerCase()
    const matchQ = !text || u.name.toLowerCase().includes(text) || u.teach.some((t) => t.skill.toLowerCase().includes(text)) || u.learn.some((s) => s.toLowerCase().includes(text))
    const matchCat = f.category === 'All' || u.teach.some((t) => categoryOf(t.skill) === f.category)
    const matchCol = f.college === 'All' || u.college === f.college
    const matchLvl = f.level === 'All' || u.teach.some((t) => t.level === f.level)
    const matchMode = f.mode === 'All' || u.mode === f.mode || u.mode === 'Both'
    return matchQ && matchCat && matchCol && matchLvl && matchMode
  }), [q, f, visible])
  useEffect(() => setLimit(PAGE_SIZE), [q, f])

  const Select = ({ label, k, options }) => (
    <select aria-label={label} className="input !w-auto" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
      <option value="All">{label}: All</option>{options.map((o) => <option key={o}>{o}</option>)}
    </select>
  )
  const view = (u) => { markViewed(u.id); setSelected(u) }

  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Explore</h1><p className="text-sm text-muted">Discover people and skills</p></div>
      <div className="relative"><Search size={18} className="absolute left-3 top-3 text-muted" />
        <input className="input pl-10" placeholder="Search by skill or student name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" /></div>
      <div className="flex flex-wrap gap-2">
        {Select({ label: "Category", k: "category", options: CATEGORIES })}
        {Select({ label: "College", k: "college", options: colleges })}
        {Select({ label: "Level", k: "level", options: LEVELS })}
        {Select({ label: "Mode", k: "mode", options: ['Online', 'Offline'] })}
        <Button variant="ghost" onClick={() => { setQ(''); setF({ category: 'All', college: 'All', level: 'All', mode: 'All' }) }}>Clear filters</Button>
      </div>
      {loading ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
        : results.length === 0 ? <p className="card p-8 text-center text-muted">No students match these filters. Try clearing some.</p>
        : <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{results.slice(0, limit).map((u) => <ProfileCard key={u.id} user={u} onView={view} onRequest={sendRequest} requested={hasSent(u.id)} />)}</div>}
      {results.length > limit && <div className="text-center"><p className="mb-2 text-xs text-muted">Showing {limit} of {results.length}</p><Button variant="secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>Show more</Button></div>}
      <ProfileModal user={selected} onClose={() => setSelected(null)} onRequest={sendRequest} requested={selected && hasSent(selected.id)} />
    </div>
  )
}
