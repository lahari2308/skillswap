import { motion } from 'framer-motion'
import Avatar from './Avatar.jsx'
import Button from './Button.jsx'
import { getUser } from '../data/demoUsers.js'

const badge = { pending: 'bg-amber-50 text-amber-700', accepted: 'bg-emerald-50 text-emerald-700', rejected: 'bg-red-50 text-red-600' }

/** One exchange request. Accept/Reject only show for pending incoming requests. */
export default function RequestCard({ request, onAccept, onReject, onView }) {
  const user = getUser(request.userId)
  const isIncoming = request.direction === 'incoming'
  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
      <div className="flex flex-1 items-center gap-3">
        <Avatar name={user.name} size="h-12 w-12" />
        <div>
          <h3 className="font-bold">{user.name}</h3>
          <p className="text-xs text-muted">{user.college} · {user.dept}</p>
          <p className="mt-1 text-sm">{isIncoming ? 'Offers' : 'You offer'} <b>{request.offered}</b> · {isIncoming ? 'wants' : 'you want'} <b>{request.requested}</b></p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${badge[request.status]}`}>{request.status}</span>
        <Button variant="ghost" onClick={() => onView(user)}>View Profile</Button>
        {isIncoming && request.status === 'pending' && (<>
          <Button onClick={() => onAccept(request.id)}>Accept</Button>
          <Button variant="danger" onClick={() => onReject(request.id)}>Reject</Button>
        </>)}
      </div>
    </motion.div>
  )
}
