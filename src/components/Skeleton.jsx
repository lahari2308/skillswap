/** Grey pulsing placeholder shown while data loads. */
export default function Skeleton({ className = 'h-24' }) {
  return <div className={`animate-pulse rounded-2xl bg-blue-100/60 ${className}`} />
}
