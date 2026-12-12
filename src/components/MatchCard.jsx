import { motion } from 'framer-motion'
import { ArrowLeftRight } from 'lucide-react'
import Avatar from './Avatar.jsx'
import Button from './Button.jsx'

/** Match recommendation with compatibility score (real score: shared skills, schedule and mode). */
export default function MatchCard({ match, onView, onRequest, requested }) {
  const { user, score, theyTeachMe, iTeachThem } = match
  return (
    <motion.div whileHover={{ y: -4 }} className="card p-5">
      <div className="flex items-center gap-3">
        <Avatar name={user.name} src={user.photo} size="h-12 w-12" />
        <div className="min-w-0 flex-1"><h3 className="truncate font-bold">{user.name}</h3><p className="truncate text-xs text-muted">{user.college}</p></div>
        <div className="text-right"><p className="text-xl font-extrabold text-royal">{score}%</p><p className="text-[10px] text-muted">match</p></div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-royal-light">
        <motion.div className="h-full rounded-full bg-royal" initial={{ width: 0 }} animate={{ width: score + '%' }} transition={{ duration: 0.8 }} />
      </div>
      <div className="mt-4 flex items-start gap-2 rounded-xl bg-canvas p-3 text-sm">
        <ArrowLeftRight size={18} className="mt-0.5 shrink-0 text-royal" />
        <div>
          {theyTeachMe.length > 0 && <p>They teach <b>{theyTeachMe.join(', ')}</b> (you want to learn)</p>}
          {iTeachThem.length > 0 && <p>You teach <b>{iTeachThem.join(', ')}</b> (they want to learn)</p>}
          {!theyTeachMe.length && !iTeachThem.length && <p className="text-muted">No skill swap yet, but you may share free time</p>}
          {(match.sharedDays?.length > 0) && <p className="mt-1 text-xs text-muted">Both free: {match.sharedDays.join(', ')}</p>}
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={() => onView(user)}>View Profile</Button>
        <Button className="flex-1" disabled={requested} onClick={() => onRequest(user)}>{requested ? 'Request Sent' : 'Send Exchange Request'}</Button>
      </div>
    </motion.div>
  )
}
