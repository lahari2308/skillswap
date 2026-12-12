import { Star } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'

/** Shows stars. Pass onChange to make them clickable. */
export default function StarRating({ value = 0, onChange, size = 18 }) {
  return (
    <div className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= Math.round(value)
        const star = <Star size={size} className={filled ? 'text-royal' : 'text-slate-300'} fill={filled ? 'currentColor' : 'none'} />
        return onChange
          ? <button type="button" key={n} onClick={() => onChange(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}>{star}</button>
          : <span key={n}>{star}</span>
      })}
    </div>
  )
}

/** Average rating for one user, e.g. stars 4.5 (12). */
export function RatingSummary({ userId }) {
  const { getRating } = useApp()
  const { avg, count } = getRating(userId)
  if (!count) return <span className="text-xs text-muted">No ratings yet</span>
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold">
      <StarRating value={avg} size={14} /> {avg.toFixed(1)} <span className="font-normal text-muted">({count})</span>
    </span>
  )
}
