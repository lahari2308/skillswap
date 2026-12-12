import { motion } from 'framer-motion'
import { MapPin, Send, Check } from 'lucide-react'
import Avatar from './Avatar.jsx'
import Button from './Button.jsx'
import Modal from './Modal.jsx'
import { RatingSummary } from './StarRating.jsx'
import ReportButton from './ReportModal.jsx'

/** Student card used on Explore. */
export default function ProfileCard({ user, onView, onRequest, requested }) {
  return (
    <motion.div whileHover={{ y: -4 }} className="card flex flex-col gap-3 p-5">
      <div className="flex items-center gap-3">
        <Avatar name={user.name} src={user.photo} size="h-12 w-12" />
        <div className="min-w-0">
          <h3 className="truncate font-bold">{user.name}</h3>
          <p className="flex items-center gap-1 truncate text-xs text-muted"><MapPin size={12} />{user.college} · {user.dept}</p>
        </div>
      </div>
      <p className="text-sm text-muted">{user.bio}</p>
      <RatingSummary userId={user.id} />
      <div>
        <p className="mb-1 text-xs font-semibold">Can teach</p>
        <div className="flex flex-wrap gap-1.5">{user.teach.map((t) => <span key={t.skill} className="chip">{t.skill} · {t.level}</span>)}</div>
      </div>
      <div>
        <p className="mb-1 text-xs font-semibold">Wants to learn</p>
        <div className="flex flex-wrap gap-1.5">{user.learn.map((s) => <span key={s} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs font-medium">{s}</span>)}</div>
      </div>
      <div className="mt-auto flex gap-2 pt-2">
        <Button variant="secondary" className="flex-1" onClick={() => onView(user)}>View Profile</Button>
        <Button className="flex-1" disabled={requested} onClick={() => onRequest(user)}>
          {requested ? <><Check size={16} /> Sent</> : <><Send size={16} /> Send Request</>}
        </Button>
      </div>
    </motion.div>
  )
}

/** Full profile popup. Pass user=null to close. */
export function ProfileModal({ user, onClose, onRequest, requested }) {
  return (
    <Modal open={!!user} onClose={onClose} title="Student profile">
      {user && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} src={user.photo} size="h-16 w-16" text="text-lg" />
            <div><h3 className="text-lg font-bold">{user.name}</h3><p className="text-sm text-muted">{user.college} · {user.dept} · {user.year}</p></div>
          </div>
          <p className="text-sm">{user.bio}</p>
          <RatingSummary userId={user.id} />
          <p className="text-sm"><b>Prefers:</b> {user.mode} learning</p>
          <div className="flex flex-wrap gap-1.5">{user.teach.map((t) => <span key={t.skill} className="chip">Teaches {t.skill} ({t.level})</span>)}</div>
          <div className="flex flex-wrap gap-1.5">{user.learn.map((s) => <span key={s} className="rounded-full border px-2.5 py-1 text-xs">Learning {s}</span>)}</div>
          <Button disabled={requested} className="w-full" onClick={() => { onRequest(user); onClose() }}>
            {requested ? 'Request already sent' : 'Send Exchange Request'}
          </Button>
          <div className="text-center"><ReportButton user={user} /></div>
        </div>
      )}
    </Modal>
  )
}
