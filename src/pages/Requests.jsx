import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useApp } from '../context/AppContext.jsx'
import RequestCard from '../components/RequestCard.jsx'
import { ProfileModal } from '../components/ProfileCard.jsx'

const tabs = [
  ['incoming', 'Incoming Requests', (r) => r.direction === 'incoming' && r.status === 'pending'],
  ['sent', 'Sent Requests', (r) => r.direction === 'sent' && r.status === 'pending'],
  ['accepted', 'Accepted Requests', (r) => r.status === 'accepted'],
  ['rejected', 'Rejected Requests', (r) => r.status === 'rejected'],
]

export default function Requests() {
  const { requests, setRequestStatus, hasSent, sendRequest } = useApp()
  const [tab, setTab] = useState('incoming')
  const [selected, setSelected] = useState(null)
  const current = tabs.find((t) => t[0] === tab)
  const list = requests.filter(current[2])
  return (
    <div className="space-y-5">
      <div><h1 className="text-2xl font-extrabold">Requests</h1><p className="text-sm text-muted">Manage exchanges</p></div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([key, label, fn]) => (
          <button key={key} onClick={() => setTab(key)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-royal text-white' : 'bg-white text-muted shadow-soft'}`}>
            {label} ({requests.filter(fn).length})
          </button>
        ))}
      </div>
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {list.map((r) => <RequestCard key={r.id} request={r} onAccept={(id) => setRequestStatus(id, 'accepted')} onReject={(id) => setRequestStatus(id, 'rejected')} onView={setSelected} />)}
        </AnimatePresence>
        {list.length === 0 && <p className="card p-8 text-center text-muted">Nothing here yet.</p>}
      </div>
      <ProfileModal user={selected} onClose={() => setSelected(null)} onRequest={sendRequest} requested={selected && hasSent(selected.id)} />
    </div>
  )
}
